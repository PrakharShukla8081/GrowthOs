import "server-only";
import type { NotificationType, Prisma } from "@/generated/prisma/client";
import { addDays, isoWeekday, minuteIn, toDbDate, todayIn } from "@/lib/dates";
import { compose, isDue, isQuiet, type NotificationData, type Tone } from "@/lib/notification-messages";
import { dailyStreak, occurrences, rate, tally } from "@/lib/schedule";
import type { SubscriptionInput } from "@/lib/validation/push";
import { db } from "@/server/db";
import { AppError, notFound } from "@/server/errors";
import { upsertSafely } from "@/server/prisma-errors";
import { pushEnabled, sendPush, type PushMessage, type PushResult, type PushTarget } from "@/server/push";
import { agendaFor, loadTrackables, weekRange, type Clock } from "./activity";

// ---- the list in the app

export async function listNotifications(userId: string) {
  const rows = await db.notification.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 50 });
  return rows.map((n) => ({ id: n.id, title: n.title, body: n.body, href: n.href, read: n.readAt !== null, createdAt: n.createdAt.toISOString() }));
}
export const unreadCount = (userId: string) => db.notification.count({ where: { userId, readAt: null } });
export async function markAllRead(userId: string) {
  await db.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
  return { read: true };
}

// ---- subscriptions

/** A browser belongs to whoever signed in on it last, so a shared phone never shows someone else's reminders. */
export async function subscribe(userId: string, { endpoint, keys }: SubscriptionInput) {
  if (!pushEnabled()) throw new AppError("UNAVAILABLE", "Push notifications aren't set up on this server yet.");
  await upsertSafely(() => db.pushSubscription.upsert({ where: { endpoint }, update: { userId, ...keys }, create: { userId, endpoint, ...keys } }));
  // Keep the ten most recent devices.
  const extra = await db.pushSubscription.findMany({ where: { userId }, orderBy: { updatedAt: "desc" }, skip: 10, select: { id: true } });
  if (extra.length > 0) await db.pushSubscription.deleteMany({ where: { id: { in: extra.map((x) => x.id) } } });
  return { subscribed: true };
}
export async function unsubscribe(userId: string, endpoint: string) {
  await db.pushSubscription.deleteMany({ where: { userId, endpoint } });
  return { subscribed: false };
}

type Sender = (target: PushTarget, message: PushMessage) => Promise<PushResult>;

async function sendToAll(userId: string, message: PushMessage, send: Sender): Promise<PushResult> {
  const targets = await db.pushSubscription.findMany({ where: { userId } });
  const results = await Promise.all(targets.map(async (t) => ({ t, result: await send(t, message) })));
  const gone = results.filter((r) => r.result === "gone").map((r) => r.t.id);
  if (gone.length > 0) await db.pushSubscription.deleteMany({ where: { id: { in: gone } } });
  if (results.some((r) => r.result === "sent")) return "sent";
  return results.length === gone.length ? "gone" : "failed";
}

export async function sendTest(userId: string, send: Sender = sendPush) {
  if (!pushEnabled()) throw new AppError("UNAVAILABLE", "Push notifications aren't set up on this server yet.");
  const result = await sendToAll(userId, { title: "GrowthOS", body: "Notifications are working on this device.", href: "/app", tag: "test" }, send);
  if (result === "gone") throw notFound("device");
  if (result === "failed") throw new AppError("UNAVAILABLE", "The browser's push service didn't accept the message. Please try again.");
  return { sent: true };
}

// ---- deciding what is due

const AT = { MISSED_TASK: 9 * 60, WEEKLY_SUMMARY: 9 * 60 + 30, CHALLENGE_REMINDER: 18 * 60 };
type Prefs = Prisma.NotificationPreferenceGetPayload<object>;
const DEFAULTS: Pick<Prefs, "enabled" | "tone" | "upcomingTask" | "missedTask" | "dailySummary" | "weeklySummary" | "challenge" | "quietStartMinute" | "quietEndMinute" | "summaryMinute"> = {
  enabled: true, tone: "FRIENDLY", upcomingTask: true, missedTask: true, dailySummary: true, weeklySummary: true, challenge: true, quietStartMinute: null, quietEndMinute: null, summaryMinute: 1260,
};
type Draft = { type: NotificationType; key: string; href: string; data: NotificationData };

/** Everything one user should hear about at this moment. The key makes each event unique. */
async function draftsFor(userId: string, clock: Clock, minute: number, prefs: typeof DEFAULTS, reminders: { id: string; name: string; reminderMinute: number | null }[]): Promise<Draft[]> {
  const due = {
    tasks: prefs.upcomingTask ? reminders.filter((r) => r.reminderMinute !== null && isDue(minute, r.reminderMinute)) : [],
    missed: prefs.missedTask && isDue(minute, AT.MISSED_TASK),
    daily: prefs.dailySummary && isDue(minute, prefs.summaryMinute),
    weekly: prefs.weeklySummary && isDue(minute, AT.WEEKLY_SUMMARY) && isoWeekday(clock.today) === clock.weekStartsOn,
    challenge: prefs.challenge && isDue(minute, AT.CHALLENGE_REMINDER),
  };
  if (due.tasks.length === 0 && !due.missed && !due.daily && !due.weekly && !due.challenge) return [];

  const items = await loadTrackables(userId, clock);
  const today = agendaFor(items, clock.today, clock);
  const out: Draft[] = [];

  for (const r of due.tasks) {
    const open = today.filter((a) => a.kind === "routine" && a.href === `/app/routines/${r.id}` && !a.done && (a.required || (a.week !== null && a.week.done < a.week.target)));
    if (open.length === 0) continue;
    const minutes = open.reduce((n, a) => n + (a.durationMinutes ?? 0), 0) || null;
    out.push({ type: "UPCOMING_TASK", key: `task:${r.id}:${clock.today}`, href: `/app/routines/${r.id}`, data: { type: "UPCOMING_TASK", name: r.name, minutes } });
  }
  if (due.missed) {
    const yesterday = addDays(clock.today, -1);
    const missed = items.filter((t) => occurrences(t.plan, t.done, { from: yesterday, to: yesterday }, clock.today, clock.weekStartsOn).some((o) => o.state === "missed" && !o.flexible));
    // One message for the whole day, so the same missed activity is never repeated.
    if (missed.length > 0) out.push({ type: "MISSED_TASK", key: `missed:${yesterday}`, href: `/app/calendar?view=day&date=${yesterday}`, data: { type: "MISSED_TASK", count: missed.length, first: missed[0]!.title } });
  }
  if (due.challenge) {
    const open = today.filter((a) => a.kind === "challenge" && a.required && !a.done);
    if (open.length > 0) out.push({ type: "CHALLENGE_REMINDER", key: `challenge:${clock.today}`, href: open[0]!.href, data: { type: "CHALLENGE_REMINDER", name: open.every((a) => a.href === open[0]!.href) ? open[0]!.parentTitle : "your challenges", left: open.length } });
  }
  if (due.daily) {
    const planned = today.filter((a) => a.required);
    if (planned.length > 0) {
      out.push({ type: "DAILY_SUMMARY", key: `daily:${clock.today}`, href: "/app", data: { type: "DAILY_SUMMARY", done: planned.filter((a) => a.done).length, due: planned.length, streak: dailyStreak(items, clock.today, clock.weekStartsOn).current } });
    }
  }
  if (due.weekly) {
    const range = weekRange(clock, 1);
    const t = tally(items.flatMap((i) => occurrences(i.plan, i.done, range, clock.today, clock.weekStartsOn)));
    if (t.done + t.missed > 0) out.push({ type: "WEEKLY_SUMMARY", key: `weekly:${range.from}`, href: "/app/analytics", data: { type: "WEEKLY_SUMMARY", done: t.done, missed: t.missed, rate: rate(t) } });
  }
  return out;
}

// ---- the scheduled job

const BACKOFF_MINUTES = [1, 5, 20];
const minutesFrom = (now: Date, m: number) => new Date(now.getTime() + m * 60_000);

/** Sends what is waiting. Raising nextAttemptAt first works as a lock between overlapping runs. */
async function deliver(now: Date, send: Sender, stopAt: number) {
  await db.notification.updateMany({ where: { pushStatus: "PENDING", createdAt: { lt: minutesFrom(now, -120) } }, data: { pushStatus: "EXPIRED" } });
  const waiting = await db.notification.findMany({ where: { pushStatus: "PENDING", nextAttemptAt: { lte: now } }, orderBy: { createdAt: "asc" }, take: 500 });
  let sent = 0;
  for (let i = 0; i < waiting.length && Date.now() < stopAt; i += 10) {
    await Promise.all(
      waiting.slice(i, i + 10).map(async (n) => {
        const attempts = n.pushAttempts + 1;
        const { count } = await db.notification.updateMany({
          where: { id: n.id, pushStatus: "PENDING", pushAttempts: n.pushAttempts },
          data: { pushAttempts: attempts, nextAttemptAt: minutesFrom(now, BACKOFF_MINUTES[attempts - 1] ?? 20) },
        });
        if (count === 0) return; // another run took it
        const result = await sendToAll(n.userId, { title: n.title, body: n.body, href: n.href ?? "/app", tag: n.dedupeKey }, send);
        if (result === "sent") sent++;
        const status = result === "sent" ? "SENT" : result === "gone" ? "NONE" : attempts >= BACKOFF_MINUTES.length ? "FAILED" : "PENDING";
        await db.notification.update({ where: { id: n.id }, data: { pushStatus: status, sentAt: result === "sent" ? now : null } });
      }),
    );
  }
  return sent;
}

/**
 * Called every few minutes by a scheduler (see /api/cron/notifications). Safe to run twice
 * or late: each event has one key per user, and the database refuses a second row.
 */
export async function runNotifications({ now = new Date(), send = sendPush, budgetMs = 50_000, onlyUsers }: { now?: Date; send?: Sender; budgetMs?: number; onlyUsers?: string[] } = {}) {
  const stopAt = Date.now() + budgetMs;
  let created = 0, checked = 0, cursor: string | undefined;
  while (Date.now() < stopAt - budgetMs / 3) {
    const users = await db.user.findMany({
      where: { id: onlyUsers ? { in: onlyUsers } : undefined, OR: [{ notificationPreference: null }, { notificationPreference: { enabled: true } }] },
      orderBy: { id: "asc" }, take: 100, ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      select: {
        id: true, profile: { select: { timezone: true, weekStartsOn: true } }, notificationPreference: true, _count: { select: { pushSubscriptions: true } },
        routines: { where: { status: "ACTIVE", reminderOn: true }, select: { id: true, name: true, reminderMinute: true } },
      },
    });
    if (users.length === 0) break;
    cursor = users.at(-1)!.id;
    for (const u of users) {
      if (Date.now() >= stopAt) break;
      checked++;
      const prefs = u.notificationPreference ?? DEFAULTS;
      const timezone = u.profile?.timezone ?? "Asia/Kolkata";
      const minute = minuteIn(timezone, now);
      if (isQuiet(minute, prefs.quietStartMinute, prefs.quietEndMinute)) continue;
      const clock: Clock = { today: todayIn(timezone, now), weekStartsOn: u.profile?.weekStartsOn ?? 1, timezone };
      try {
        const drafts = await draftsFor(u.id, clock, minute, prefs, u.routines);
        if (drafts.length === 0) continue;
        const push = u._count.pushSubscriptions > 0 && (send !== sendPush || pushEnabled());
        const result = await db.notification.createMany({
          data: drafts.map((d) => ({ userId: u.id, type: d.type, dedupeKey: d.key, href: d.href, createdAt: now, pushStatus: push ? ("PENDING" as const) : ("NONE" as const), nextAttemptAt: push ? now : null, ...compose(d.data, prefs.tone as Tone, d.key) })),
          skipDuplicates: true,
        });
        created += result.count;
      } catch (e) {
        // One user's problem must not stop everyone else's reminders.
        console.error("[notifications] could not prepare reminders for a user", e instanceof Error ? e.name : "unknown error");
      }
    }
  }
  const sent = await deliver(now, send, stopAt);
  await db.notification.deleteMany({ where: { createdAt: { lt: toDbDate(addDays(now.toISOString().slice(0, 10), -90)) } } });
  return { checked, created, sent };
}
