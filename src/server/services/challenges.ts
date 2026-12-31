import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { addDays, fromDbDate, toDbDate } from "@/lib/dates";
import { describeRule, isPaused, occurrences, ruleOf, share, tally } from "@/lib/schedule";
import type { ChallengeInput } from "@/lib/validation/challenge";
import type { Lifecycle } from "@/lib/validation/routine";
import { db } from "@/server/db";
import { AppError, notFound } from "@/server/errors";
import { isMissingRow } from "@/server/prisma-errors";
import { challengeEnd, challengePlan, closePause, getClock, openPause, readPauses, toRule, type Clock } from "./activity";

const include = {
  tasks: { orderBy: { position: "asc" }, include: { logs: { select: { date: true, pointsAwarded: true } } } },
} satisfies Prisma.ChallengeInclude;
type Row = Prisma.ChallengeGetPayload<{ include: typeof include }>;

function toChallenge(c: Row, clock: Clock) {
  const start = fromDbDate(c.startDate);
  const end = challengeEnd(c, clock.today);
  const pauses = readPauses(c.pauses);
  const tasks = c.tasks.map((t) => {
    const plan = challengePlan(c, t, clock.today);
    const done = new Set(t.logs.map((l) => fromDbDate(l.date)));
    const all = tally(occurrences(plan, done, { from: start, to: end }, clock.today, clock.weekStartsOn));
    const rule = ruleOf(plan.versions[0]!);
    return { id: t.id, title: t.title, points: t.points, rule, summary: describeRule(rule), retired: t.endsOn !== null, plan, done: [...done], tally: all, earned: t.logs.reduce((n, l) => n + l.pointsAwarded, 0) };
  });
  const total = tasks.reduce((s, t) => ({ done: s.done + t.tally.done, missed: s.missed + t.tally.missed, open: s.open + t.tally.open }), { done: 0, missed: 0, open: 0 });
  let day = 0;
  for (let d = start; d <= end && d <= clock.today; d = addDays(d, 1)) if (!isPaused(pauses, d)) day++;
  return {
    id: c.id, title: c.title, description: c.description, templateKey: c.templateKey, status: c.status,
    startDate: start, endDate: end, durationDays: c.durationDays, day, finished: c.completedAt !== null,
    total, percent: share(total) ?? 0, points: tasks.reduce((n, t) => n + t.earned, 0), tasks,
  };
}
export type Challenge = ReturnType<typeof toChallenge>;

/** Closes challenges whose last day has passed. Safe to run on every visit. */
async function finishEnded(rows: Row[], clock: Clock) {
  const ended = rows.filter((c) => c.status === "ACTIVE" && challengeEnd(c, clock.today) < clock.today);
  if (ended.length === 0) return;
  const completedAt = new Date();
  await db.challenge.updateMany({ where: { id: { in: ended.map((c) => c.id) }, userId: ended[0]!.userId, status: "ACTIVE" }, data: { status: "COMPLETED", completedAt } });
  for (const c of ended) Object.assign(c, { status: "COMPLETED", completedAt });
}

export async function listChallenges(userId: string, clock: Clock): Promise<Challenge[]> {
  const rows = await db.challenge.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, include });
  await finishEnded(rows, clock);
  return rows.map((c) => toChallenge(c, clock));
}

export async function getChallenge(userId: string, id: string, clock?: Clock): Promise<Challenge> {
  const at = clock ?? (await getClock(userId));
  const row = await db.challenge.findUnique({ where: { id, userId }, include });
  if (!row) throw notFound("challenge");
  await finishEnded([row], at);
  return toChallenge(row, at);
}

const taskFields = (t: ChallengeInput["tasks"][number]) => {
  const { type, weekdays, timesPerWeek } = toRule(t.schedule);
  return { title: t.title, points: t.points, frequency: type, weekdays, timesPerWeek };
};

export async function createChallenge(userId: string, input: ChallengeInput) {
  const { id } = await db.$transaction(async (tx) => {
    const challenge = await tx.challenge.create({
      data: {
        userId, title: input.title, description: input.description, templateKey: input.templateKey,
        durationDays: input.durationDays, startDate: toDbDate(input.startDate),
      },
    });
    await tx.challengeTask.createMany({ data: input.tasks.map((t, position) => ({ ...taskFields(t), position, userId, challengeId: challenge.id })) });
    return challenge;
  });
  return { id };
}

/** As with routines, changes to a running challenge apply from today. */
export async function updateChallenge(userId: string, id: string, input: ChallengeInput) {
  const clock = await getClock(userId);
  await db.$transaction(async (tx) => {
    const row = await tx.challenge.findUnique({ where: { id, userId }, include });
    if (!row) throw notFound("challenge");
    if (row.status !== "ACTIVE" && row.status !== "PAUSED") throw new AppError("INVALID", "This challenge has ended, so it can't be edited. You can start it again.");
    const now = toChallenge(row, clock);
    const started = now.startDate <= clock.today;
    if (started && input.startDate !== now.startDate) throw new AppError("INVALID", "Check the highlighted fields.", { startDate: "The start date can't change once the challenge has begun" });
    if (started && input.durationDays < now.day) throw new AppError("INVALID", "Check the highlighted fields.", { durationDays: `You're already on day ${now.day}` });

    await tx.challenge.update({
      where: { id, userId },
      data: { title: input.title, description: input.description, startDate: toDbDate(input.startDate), durationDays: input.durationDays },
    });
    const today = toDbDate(clock.today);
    const yesterday = toDbDate(addDays(clock.today, -1));
    const known = new Map(row.tasks.map((t) => [t.id, t]));
    const kept = new Set<string>();
    for (const [position, t] of input.tasks.entries()) {
      const fields = taskFields(t);
      const old = t.id ? known.get(t.id) : undefined;
      if (t.id && !old) throw notFound("task");
      const sameFrequency = old && old.frequency === fields.frequency && old.timesPerWeek === fields.timesPerWeek && String(old.weekdays) === String(fields.weekdays);
      if (old && (sameFrequency || !started)) {
        kept.add(old.id);
        await tx.challengeTask.update({ where: { id: old.id, userId }, data: { ...fields, position } });
      } else {
        // A new frequency starts a new task today, and the old one keeps its history.
        await tx.challengeTask.create({ data: { ...fields, position, userId, challengeId: id, startsOn: started ? today : null } });
      }
    }
    for (const t of row.tasks) {
      if (kept.has(t.id) || t.endsOn) continue;
      if (t.logs.length === 0) await tx.challengeTask.delete({ where: { id: t.id, userId } });
      else await tx.challengeTask.update({ where: { id: t.id, userId }, data: { endsOn: yesterday } });
    }
  });
  return { id };
}

export async function changeChallengeStatus(userId: string, id: string, action: Lifecycle) {
  const clock = await getClock(userId);
  const { status, finished } = await getChallenge(userId, id, clock); // also closes it if it has ended
  const row = await db.challenge.findUniqueOrThrow({ where: { id, userId } });
  const pauses = readPauses(row.pauses);
  const running = status === "ACTIVE" || status === "PAUSED";
  const change: Record<Lifecycle, Prisma.ChallengeUpdateInput | null> = {
    pause: status === "ACTIVE" ? { status: "PAUSED", pauses: openPause(pauses, clock.today) } : null,
    resume: status === "PAUSED" ? { status: "ACTIVE", pauses: closePause(pauses, clock.today) } : null,
    cancel: running ? { status: "CANCELLED", endedOn: toDbDate(clock.today), pauses: closePause(pauses, clock.today) } : null,
    archive: status === "COMPLETED" || status === "CANCELLED" ? { status: "ARCHIVED" } : null,
    restore: status === "ARCHIVED" ? { status: finished ? "COMPLETED" : "CANCELLED" } : null,
  };
  const data = change[action];
  if (!data) throw new AppError("INVALID", "That isn't possible for this challenge right now. Refresh the page.");
  try {
    await db.challenge.update({ where: { id, userId, status }, data });
  } catch (e) {
    if (isMissingRow(e)) throw new AppError("CONFLICT", "This challenge was just changed somewhere else. Refresh the page.");
    throw e;
  }
  return { id };
}

export async function deleteChallenge(userId: string, id: string) {
  try {
    await db.challenge.delete({ where: { id, userId } });
  } catch (e) {
    if (isMissingRow(e)) throw notFound("challenge");
    throw e;
  }
  return { id };
}
