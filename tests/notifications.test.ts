import { createECDH, randomBytes, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { generateRequestDetails } from "web-push";
import * as cron from "@/app/api/cron/notifications/route";
import * as challenges from "@/app/api/challenges/route";
import * as subscription from "@/app/api/push/subscription/route";
import * as routines from "@/app/api/routines/route";
import * as notificationSettings from "@/app/api/settings/notifications/route";
import { compose, isDue, isQuiet, type Tone } from "@/lib/notification-messages";
import { isPushEndpoint } from "@/lib/validation/push";
import { db } from "@/server/db";
import type { PushMessage, PushResult } from "@/server/push";
import { completeTask } from "@/server/services/logs";
import { listNotifications, runNotifications } from "@/server/services/notifications";
import { getRoutine } from "@/server/services/routines";
import { call, removeUsers, signUp, type Who } from "./helpers";
import { testUrl } from "./setup";

describe("reminder rules", () => {
  it("handles quiet hours across midnight", () => {
    const quiet = (t: number) => isQuiet(t, 1320, 420);
    expect([quiet(1319), quiet(1320), quiet(0), quiet(419), quiet(420)]).toEqual([false, true, true, true, false]);
    expect(isQuiet(600, null, null)).toBe(false);
  });
  it("is due for an hour and no longer", () => expect([isDue(599, 600), isDue(600, 600), isDue(659, 600), isDue(660, 600)]).toEqual([false, true, true, false]));
  it("writes a complete message in every tone", () => {
    for (const tone of ["FRIENDLY", "FUNNY", "MOTIVATIONAL", "STRICT"] as Tone[]) {
      for (let i = 0; i < 6; i++) {
        for (const d of [
          { type: "UPCOMING_TASK", name: "English", minutes: 5 }, { type: "MISSED_TASK", count: 2, first: "Gym" }, { type: "DAILY_SUMMARY", done: 1, due: 3, streak: 4 },
          { type: "WEEKLY_SUMMARY", done: 1, missed: 0, rate: null }, { type: "CHALLENGE_REMINDER", name: "30 days", left: 1 },
        ] as const) {
          const m = compose(d, tone, String(i));
          expect(m.title && m.body).toBeTruthy();
          expect(`${m.title}${m.body}`).not.toMatch(/undefined|null|NaN|1 tasks/);
        }
      }
    }
  });
  it("only accepts real browser push services", () => {
    expect(isPushEndpoint("https://fcm.googleapis.com/fcm/send/abc")).toBe(true);
    expect(isPushEndpoint("https://web.push.apple.com/abc")).toBe(true);
    for (const bad of ["http://fcm.googleapis.com/x", "https://169.254.169.254/latest", "https://localhost/x", "https://fcm.googleapis.com.evil.com/x", "https://evil.com/fcm.googleapis.com", "x"]) expect(isPushEndpoint(bad)).toBe(false);
  });
  it("encrypts a message for a browser key", () => {
    const ecdh = createECDH("prime256v1");
    const details = generateRequestDetails(
      { endpoint: "https://fcm.googleapis.com/fcm/send/x", keys: { p256dh: ecdh.generateKeys("base64url"), auth: randomBytes(16).toString("base64url") } }, "Private text",
      { vapidDetails: { subject: process.env.VAPID_SUBJECT!, publicKey: process.env.VAPID_PUBLIC_KEY!, privateKey: process.env.VAPID_PRIVATE_KEY! } },
    );
    expect(details.headers.Authorization).toMatch(/^vapid t=/);
    expect(details.body.toString("latin1")).not.toContain("Private text");
  });
});

const domain = `${randomUUID().slice(0, 8)}.push.test`;
describe.skipIf(!testUrl)("scheduled notifications (PostgreSQL)", () => {
  let a: Who, b: Who;
  const sent: PushMessage[] = [];
  let answer: PushResult = "sent";
  // Kolkata is UTC+5:30. Monday 4 January 2027.
  const at = (time: string, day = "2027-01-04") => new Date(`${day}T${time}:00+05:30`);
  const run = (now: Date) => runNotifications({ now, onlyUsers: [a.id, b.id], send: async (_t, m) => { sent.push(m); return answer; } });
  const prefs = (over: object = {}) => ({ enabled: true, tone: "FRIENDLY", upcomingTask: true, missedTask: true, dailySummary: true, weeklySummary: true, challenge: true, quietStartMinute: null, quietEndMinute: null, summaryMinute: 1260, ...over });
  const setPrefs = (over: object = {}) => call(notificationSettings.PUT, a, { method: "PUT", body: prefs(over) });
  const endpoint = `https://fcm.googleapis.com/fcm/send/${randomUUID()}`;
  const keys = { p256dh: "BPUB", auth: "AUTH" };

  beforeAll(async () => {
    a = await signUp("a", domain);
    b = await signUp("b", domain);
    await call(routines.POST, a, { body: { name: "English practice", startDate: "2027-01-01", reminderMinute: 19 * 60, schedule: { type: "DAILY" }, tasks: [{ title: "English practice", durationMinutes: 5 }] } });
    expect((await call(subscription.PUT, a, { method: "PUT", body: { endpoint, keys } })).status).toBe(200);
  });
  afterAll(async () => {
    await removeUsers(domain);
    await db.$disconnect();
  });

  it("sends a reminder at the configured local time, once", async () => {
    await run(at("18:59"));
    expect(sent).toHaveLength(0);
    await run(at("19:00"));
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ title: "English practice", tag: expect.stringContaining("task:") });
    await Promise.all([run(at("19:05")), run(at("19:05")), run(at("19:10"))]);
    expect(sent).toHaveLength(1);
    expect(await listNotifications(b.id)).toEqual([]);
  });

  it("stays silent when the task is already done", async () => {
    const id = (await db.routine.findFirstOrThrow({ where: { userId: a.id } })).id;
    const task = (await getRoutine(a.id, id)).tasks[0]!;
    // The app's own clock is the real one, so the completion is written directly.
    await db.habitLog.create({ data: { userId: a.id, taskId: task.id, date: new Date("2027-01-05T00:00:00Z") } });
    const before = sent.length;
    await run(at("19:00", "2027-01-05"));
    expect(sent.length).toBe(before);
    await expect(completeTask(a.id, "routine", task.id, "2099-01-01", {})).rejects.toThrow();
  });

  it("mentions a missed day once, the next morning", async () => {
    sent.length = 0;
    for (const t of ["09:00", "09:05", "09:30", "10:30"]) await run(at(t, "2027-01-07")); // 6 January was missed
    expect(sent.map((m) => m.title)).toEqual(["About yesterday"]);
  });

  it("sends daily and weekly summaries and challenge reminders at their own times", async () => {
    sent.length = 0;
    await run(at("21:00", "2027-01-07"));
    await call(challenges.POST, a, { body: { title: "Sprint", startDate: "2027-01-08", durationDays: 7, tasks: [{ title: "Do it", schedule: { type: "DAILY" }, points: 5 }] } });
    await run(at("18:00", "2027-01-08"));
    await run(at("09:30", "2027-01-11")); // Monday, the user's first day of the week
    expect(sent.map((m) => m.title)).toEqual(["Your day", "Sprint", "About yesterday", "Your week"].sort((x, y) => sent.findIndex((m) => m.title === x) - sent.findIndex((m) => m.title === y)));
    expect(sent.filter((m) => m.title === "Your week")).toHaveLength(1);
  });

  it("respects quiet hours, switches and the user's time zone", async () => {
    sent.length = 0;
    await setPrefs({ quietStartMinute: 18 * 60, quietEndMinute: 8 * 60 });
    await run(at("19:00", "2027-01-12"));
    await setPrefs({ upcomingTask: false });
    await run(at("19:20", "2027-01-12"));
    await setPrefs({ enabled: false });
    await run(at("19:30", "2027-01-12"));
    expect(sent).toHaveLength(0);
    await setPrefs();
    await db.userProfile.update({ where: { userId: a.id }, data: { timezone: "Europe/London" } });
    await run(at("19:00", "2027-01-13"));
    expect(sent.filter((m) => m.title === "English practice")).toHaveLength(0);
    await run(new Date("2027-01-13T19:00:00Z"));
    expect(sent.filter((m) => m.title === "English practice")).toHaveLength(1);
    await db.userProfile.update({ where: { userId: a.id }, data: { timezone: "Asia/Kolkata" } });
  });

  it("retries later when a push service fails, then forgets browsers that are gone", async () => {
    await setPrefs({ missedTask: false, dailySummary: false, weeklySummary: false, challenge: false });
    sent.length = 0;
    answer = "failed";
    await run(at("19:00", "2027-01-14"));
    await run(at("19:00", "2027-01-14")); // too early to retry
    expect(sent).toHaveLength(1);
    answer = "sent";
    await run(at("19:02", "2027-01-14"));
    expect(sent).toHaveLength(2);
    await run(at("19:30", "2027-01-14"));
    expect(sent).toHaveLength(2);
    answer = "gone";
    await run(at("19:00", "2027-01-15"));
    expect(await db.pushSubscription.count({ where: { userId: a.id } })).toBe(0);
    // Still shown inside the app.
    expect((await listNotifications(a.id))[0]!.title).toBe("English practice");
  });

  it("moves a shared browser to the last person who signed in, and protects the scheduler", async () => {
    await call(subscription.PUT, a, { method: "PUT", body: { endpoint, keys } });
    await call(subscription.PUT, b, { method: "PUT", body: { endpoint, keys } });
    expect(await db.pushSubscription.count({ where: { userId: a.id } })).toBe(0);
    await call(subscription.DELETE, a, { method: "DELETE", body: { endpoint } });
    expect(await db.pushSubscription.count({ where: { userId: b.id } })).toBe(1);
    expect((await call(subscription.PUT, a, { method: "PUT", body: { endpoint: "https://169.254.169.254/x", keys } })).status).toBe(422);
    const hit = (authorization: string) => cron.GET(new Request("http://localhost:3000/api/cron/notifications", { headers: { authorization } }));
    expect((await hit("")).status).toBe(401);
    expect((await hit("Bearer wrong")).status).toBe(401);
  });
});
