import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as auth from "@/app/api/auth/[...all]/route";
import * as challenge from "@/app/api/challenges/[id]/route";
import * as challengeStatus from "@/app/api/challenges/[id]/status/route";
import * as challenges from "@/app/api/challenges/route";
import * as water from "@/app/api/fitness/water/route";
import * as weight from "@/app/api/fitness/weight/[id]/route";
import * as weights from "@/app/api/fitness/weight/route";
import * as wellness from "@/app/api/fitness/wellness/route";
import * as workout from "@/app/api/fitness/workouts/[id]/route";
import * as workouts from "@/app/api/fitness/workouts/route";
import * as goals from "@/app/api/goals/route";
import * as log from "@/app/api/logs/[kind]/[taskId]/[date]/route";
import * as folder from "@/app/api/note-folders/[id]/route";
import * as folders from "@/app/api/note-folders/route";
import * as note from "@/app/api/notes/[id]/route";
import * as notes from "@/app/api/notes/route";
import * as profile from "@/app/api/profile/route";
import * as routine from "@/app/api/routines/[id]/route";
import * as routineStatus from "@/app/api/routines/[id]/status/route";
import * as routines from "@/app/api/routines/route";
import * as tasks from "@/app/api/tasks/route";
import { addDays, toDbDate } from "@/lib/dates";
import { isScheduled } from "@/lib/schedule";
import { db } from "@/server/db";
import { getClock, totalPoints } from "@/server/services/activity";
import { getChallenge } from "@/server/services/challenges";
import { fitnessSummary } from "@/server/services/fitness";
import { listNotes } from "@/server/services/notes";
import { getAnalytics, getCalendar, getDashboard } from "@/server/services/overview";
import { getRoutine } from "@/server/services/routines";
import { testUrl } from "./setup";

const ORIGIN = "http://localhost:3000";
const run = randomUUID().slice(0, 8);
type Who = { id: string; cookie: string };
type Handler = (req: Request, ctx: { params: Promise<never> }) => Promise<Response>;

async function call<T = { id: string }>(handler: unknown, who: Who | null, body?: unknown, params: object = {}, method = "POST") {
  const req = new Request(`${ORIGIN}/api`, {
    method, headers: { cookie: who?.cookie ?? "", origin: ORIGIN }, body: body === undefined ? undefined : JSON.stringify(body),
  });
  const res = await (handler as Handler)(req, { params: Promise.resolve(params) as Promise<never> });
  const json = (await res.json()) as { data: T; error?: { fields?: Record<string, string> } };
  return { status: res.status, data: json.data, fields: json.error?.fields };
}
async function signUp(name: string): Promise<Who> {
  const res = await auth.POST(new Request(`${ORIGIN}/api/auth/sign-up/email`, {
    method: "POST", headers: { origin: ORIGIN, "content-type": "application/json" },
    body: JSON.stringify({ name, email: `${name}-${run}@modules.test`, password: "correct horse battery" }),
  }));
  const { user } = (await res.json()) as { user: { id: string } };
  return { id: user.id, cookie: res.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ") };
}

describe.skipIf(!testUrl)("core modules (PostgreSQL)", () => {
  let a: Who, b: Who, today: string;
  const day = (n: number) => addDays(today, n);
  const routineBody = (over: object = {}) => ({ name: "Study AI", category: "LEARNING", startDate: day(-5), schedule: { type: "DAILY" }, tasks: [{ title: "Study AI", durationMinutes: 60 }], ...over });
  const complete = (who: Who, taskId: string, date: string, body: object = {}, kind = "routine") => call<{ points: number }>(log.PUT, who, body, { kind, taskId, date }, "PUT");
  const undo = (who: Who, taskId: string, date: string, kind = "routine") => call(log.DELETE, who, undefined, { kind, taskId, date }, "DELETE");
  const firstTask = async (who: Who, id: string) => (await getRoutine(who.id, id)).tasks[0]!;

  beforeAll(async () => {
    a = await signUp("moda");
    b = await signUp("modb");
    today = (await getClock(a.id)).today;
  });
  afterAll(async () => {
    await db.user.deleteMany({ where: { email: { endsWith: `-${run}@modules.test` } } });
    await db.$disconnect();
  });

  it("completes once, even when tapped many times at once, and undoes cleanly", async () => {
    const before = await totalPoints(a.id);
    const { data } = await call(routines.POST, a, routineBody());
    const task = await firstTask(a, data.id);
    const taps = await Promise.all(Array.from({ length: 6 }, () => complete(a, task.id, today)));
    expect(taps.map((t) => t.status)).toEqual(Array(6).fill(200));
    expect(await db.habitLog.count({ where: { taskId: task.id } })).toBe(1);
    expect(await totalPoints(a.id)).toBe(before + 10);
    expect((await undo(a, task.id, today)).status).toBe(200);
    expect((await undo(a, task.id, today)).status).toBe(200);
    expect(await totalPoints(a.id)).toBe(before);
  });

  it("refuses days that are in the future, before the start or not planned", async () => {
    const { data } = await call(routines.POST, a, routineBody({ name: "Once", startDate: day(-3), schedule: { type: "CUSTOM_DATES", customDates: [day(-2), day(3)] } }));
    const task = await firstTask(a, data.id);
    expect((await complete(a, task.id, day(3))).status).toBe(422);
    expect((await complete(a, task.id, day(-1))).status).toBe(422);
    expect((await complete(a, task.id, day(-9))).status).toBe(422);
    expect((await complete(a, task.id, "2027-02-31")).status).toBe(404);
    expect((await complete(a, task.id, day(-2), { durationMinutes: 45, note: "Good" })).status).toBe(200);
    const saved = await firstTask(a, data.id);
    expect(saved.logs[0]).toMatchObject({ durationMinutes: 45, note: "Good" });
  });

  it("validates schedules", async () => {
    const bad = (over: object) => call(routines.POST, a, routineBody(over)).then((r) => r.status);
    expect(await bad({ schedule: { type: "WEEKDAYS", weekdays: [] } })).toBe(422);
    expect(await bad({ schedule: { type: "FLEXIBLE_WEEKLY", timesPerWeek: 8 } })).toBe(422);
    expect(await bad({ schedule: { type: "CUSTOM_DATES", customDates: [day(-20)] } })).toBe(422);
    expect(await bad({ endDate: day(-6) })).toBe(422);
    expect(await bad({ tasks: [] })).toBe(422);
  });

  it("changes a schedule from today without rewriting the past", async () => {
    const { data } = await call(routines.POST, a, routineBody({ name: "Change me" }));
    const task = await firstTask(a, data.id);
    await complete(a, task.id, day(-5));
    const before = await getRoutine(a.id, data.id);
    expect(before.last30).toMatchObject({ done: 1, missed: 4, open: 1 });
    const put = await call(routine.PUT, a, routineBody({ name: "Changed", schedule: { type: "CUSTOM_DATES", customDates: [day(2)] }, tasks: [{ id: task.id, title: "Same" }, { title: "New" }] }), { id: data.id }, "PUT");
    expect(put.status).toBe(200);
    const after = await getRoutine(a.id, data.id);
    expect(after.last30).toMatchObject({ done: 1, missed: 4, open: 0 });
    expect(after.tasks).toHaveLength(2);
    // Removing a task that has history keeps that history.
    await call(routine.PUT, a, routineBody({ name: "Changed", tasks: [{ id: after.tasks[1]!.id, title: "New" }] }), { id: data.id }, "PUT");
    const last = await getRoutine(a.id, data.id);
    expect(last.tasks.find((t) => t.id === task.id)).toMatchObject({ retired: true, done: [day(-5)] });
  });

  it("does not count paused days, and allows a repeated pause", async () => {
    const { data } = await call(routines.POST, a, routineBody({ name: "Pause me", startDate: today }));
    const task = await firstTask(a, data.id);
    const act = (action: string) => call(routineStatus.POST, a, { action }, { id: data.id }).then((r) => r.status);
    expect([await act("pause"), await act("pause")]).toEqual([200, 200]);
    expect((await complete(a, task.id, today)).status).toBe(422);
    expect(await act("resume")).toBe(200);
    expect((await complete(a, task.id, today)).status).toBe(200);
    expect(await act("restore")).toBe(200); // already active
    expect(await act("archive")).toBe(200);
    expect(isScheduled((await getRoutine(a.id, data.id)).tasks[0]!.plan, day(1))).toBe(false);
  });

  it("runs a challenge with its own points, pauses and an automatic finish", async () => {
    const body = { title: "Sprint", startDate: day(-2), durationDays: 3, tasks: [{ title: "Do it", schedule: { type: "DAILY" }, points: 25 }] };
    const { data } = await call(challenges.POST, a, body);
    const c = await getChallenge(a.id, data.id);
    expect(c).toMatchObject({ day: 3, endDate: today, status: "ACTIVE", total: { done: 0, missed: 2, open: 1 } });
    const taskId = c.tasks[0]!.id;
    await Promise.all([day(-2), day(-1), today, today].map((d) => complete(a, taskId, d, {}, "challenge")));
    expect(await getChallenge(a.id, data.id)).toMatchObject({ percent: 100, points: 75 });
    expect((await call(challenge.PUT, a, { ...body, durationDays: 1, tasks: [{ id: taskId, ...body.tasks[0] }] }, { id: data.id }, "PUT")).fields).toHaveProperty("durationDays");
    // Pausing moves the last day back.
    await call(challengeStatus.POST, a, { action: "pause" }, { id: data.id });
    expect((await getChallenge(a.id, data.id)).endDate).toBe(day(1));
    await call(challengeStatus.POST, a, { action: "resume" }, { id: data.id });
    expect((await getChallenge(a.id, data.id)).endDate).toBe(today);

    const old = await call(challenges.POST, a, { ...body, startDate: day(-10) });
    expect(await getChallenge(a.id, old.data.id)).toMatchObject({ status: "COMPLETED", finished: true });
    expect((await call(challenge.PUT, a, body, { id: old.data.id }, "PUT")).status).toBe(422);
    expect((await call(challenges.POST, a, { ...body, tasks: [{ title: "x", schedule: { type: "MONTHLY", monthDays: [1] }, points: 1 }] })).status).toBe(422);
  });

  it("keeps one weight per day and refuses future dates", async () => {
    await call(weights.POST, a, { date: day(-3), weightKg: 80 });
    await call(weights.POST, a, { date: today, weightKg: 79 });
    const again = await call(weights.POST, a, { date: today, weightKg: "78.45" });
    expect(await db.weightLog.count({ where: { userId: a.id } })).toBe(2);
    expect((await call(weight.PUT, a, { date: day(-3), weightKg: 70 }, { id: again.data.id }, "PUT")).status).toBe(409);
    expect((await call(weights.POST, a, { date: day(1), weightKg: 70 })).status).toBe(422);
    expect((await fitnessSummary(a.id, { from: day(-3), to: today })).weightChange).toBeCloseTo(-1.55);
  });

  it("adds water taps together and averages only logged days", async () => {
    await Promise.all(Array.from({ length: 5 }, () => call(water.POST, a, { addMl: 250 })));
    await call(wellness.PUT, a, { date: day(-1), waterMl: "", sleepHours: "7.5", proteinG: "" }, {}, "PUT");
    const s = await fitnessSummary(a.id, { from: day(-6), to: today });
    expect(s).toMatchObject({ waterMl: 1250, sleepHours: 7.5, proteinG: null });
    await call(wellness.PUT, a, { date: day(-1), waterMl: "", sleepHours: "", proteinG: "" }, {}, "PUT");
    expect(await db.wellnessLog.count({ where: { userId: a.id } })).toBe(1);
  });

  it("searches, filters and files notes, and keeps notes when a folder goes", async () => {
    const f = await call(folders.POST, a, { name: "Ideas" });
    expect((await call(folders.POST, a, { name: "Ideas" })).status).toBe(409);
    const n = await call(notes.POST, a, { title: "Plan", content: "Launch the 100% app_v2", folderId: f.data.id, tags: ["Work", "work"] });
    await call(note.PATCH, a, { pinned: true }, { id: n.data.id }, "PATCH");
    const find = async (filter: object) => (await listNotes(a.id, filter)).map((x) => x.title);
    expect(await find({ q: "LAUNCH" })).toEqual(["Plan"]);
    expect(await find({ q: "100%" })).toEqual(["Plan"]);
    expect(await find({ q: "appXv2" })).toEqual([]);
    expect(await find({ tag: "work", folderId: f.data.id })).toEqual(["Plan"]);
    expect(await find({ folderId: "none" })).toEqual([]);
    await call(folder.DELETE, a, undefined, { id: f.data.id }, "DELETE");
    expect((await listNotes(a.id, { folderId: "none" }))[0]).toMatchObject({ title: "Plan", pinned: true, folder: null });
  });

  it("saves current weight from the profile into the weight history", async () => {
    const body = { name: "B", username: "", dateOfBirth: "", heightCm: "", currentWeightKg: "66.5", targetWeightKg: "", dailyCalorieTarget: "", interests: [], fitnessPreferences: ["Gym"] };
    for (let i = 0; i < 2; i++) expect((await call(profile.PUT, b, body, {}, "PUT")).status).toBe(200);
    expect(await db.weightLog.count({ where: { userId: b.id } })).toBe(1);
  });

  it("stops user B from touching anything that belongs to user A", async () => {
    const r = await call(routines.POST, a, routineBody({ name: "Private" }));
    const c = await call(challenges.POST, a, { title: "Private", startDate: today, durationDays: 7, tasks: [{ title: "t", schedule: { type: "DAILY" }, points: 5 }] });
    const w = await call(weights.POST, a, { date: day(-4), weightKg: 80 });
    const wo = await call(workouts.POST, a, { date: today, type: "RUNNING", durationMinutes: 30, distanceKm: 5 });
    const f = await call(folders.POST, a, { name: "Private" });
    const n = await call(notes.POST, a, { title: "Private" });
    const g = await call(goals.POST, a, { title: "Private", startDate: today });
    const routineTask = await firstTask(a, r.data.id);
    const challengeTask = (await getChallenge(a.id, c.data.id)).tasks[0]!;
    const by = (x: { data: { id: string } }) => ({ id: x.data.id });

    const attempts = await Promise.all([
      call(routine.PUT, b, routineBody(), by(r), "PUT"),
      call(routine.DELETE, b, undefined, by(r), "DELETE"),
      call(routineStatus.POST, b, { action: "pause" }, by(r)),
      call(challenge.PUT, b, { title: "x", startDate: today, durationDays: 7, tasks: [{ title: "t", schedule: { type: "DAILY" }, points: 5 }] }, by(c), "PUT"),
      call(challenge.DELETE, b, undefined, by(c), "DELETE"),
      call(challengeStatus.POST, b, { action: "cancel" }, by(c)),
      complete(b, routineTask.id, today),
      undo(b, routineTask.id, today),
      complete(b, challengeTask.id, today, {}, "challenge"),
      undo(b, challengeTask.id, today, "challenge"),
      call(weight.PUT, b, { date: today, weightKg: 50 }, by(w), "PUT"),
      call(weight.DELETE, b, undefined, by(w), "DELETE"),
      call(workout.PUT, b, { date: today, type: "GYM", durationMinutes: 1 }, by(wo), "PUT"),
      call(workout.DELETE, b, undefined, by(wo), "DELETE"),
      call(folder.PUT, b, { name: "x" }, by(f), "PUT"),
      call(folder.DELETE, b, undefined, by(f), "DELETE"),
      call(note.PUT, b, { title: "x" }, by(n), "PUT"),
      call(note.PATCH, b, { pinned: true }, by(n), "PATCH"),
      call(note.DELETE, b, undefined, by(n), "DELETE"),
      // Linking your own record to someone else's
      call(notes.POST, b, { title: "x", folderId: f.data.id }),
      call(routines.POST, b, routineBody({ goalId: g.data.id })),
    ]);
    expect(attempts.map((x) => x.status)).toEqual(attempts.map(() => 404));

    // B's own routine can't adopt A's task.
    const own = await call(routines.POST, b, routineBody());
    expect((await call(routine.PUT, b, routineBody({ tasks: [{ id: routineTask.id, title: "x" }] }), by(own), "PUT")).status).toBe(404);
    expect(await db.note.count({ where: { id: n.data.id, title: "Private", pinned: false } })).toBe(1);
  });

  it("refuses every new route without a session", async () => {
    const id = { id: "x" };
    const all = await Promise.all([
      call(routines.POST, null, {}), call(routine.PUT, null, {}, id, "PUT"), call(routine.DELETE, null, undefined, id, "DELETE"), call(routineStatus.POST, null, {}, id),
      call(challenges.POST, null, {}), call(challenge.PUT, null, {}, id, "PUT"), call(challenge.DELETE, null, undefined, id, "DELETE"), call(challengeStatus.POST, null, {}, id),
      call(weights.POST, null, {}), call(weight.PUT, null, {}, id, "PUT"), call(weight.DELETE, null, undefined, id, "DELETE"),
      call(workouts.POST, null, {}), call(workout.PUT, null, {}, id, "PUT"), call(workout.DELETE, null, undefined, id, "DELETE"),
      call(wellness.PUT, null, {}, {}, "PUT"), call(water.POST, null, {}), call(tasks.POST, null, {}),
      call(notes.POST, null, {}), call(note.PUT, null, {}, id, "PUT"), call(note.PATCH, null, {}, id, "PATCH"), call(note.DELETE, null, undefined, id, "DELETE"),
      call(folders.POST, null, {}), call(folder.PUT, null, {}, id, "PUT"), call(folder.DELETE, null, undefined, id, "DELETE"),
      call(log.PUT, null, {}, { kind: "routine", taskId: "x", date: "2027-01-01" }, "PUT"), call(log.DELETE, null, undefined, { kind: "routine", taskId: "x", date: "2027-01-01" }, "DELETE"),
    ]);
    expect(all.map((r) => r.status)).toEqual(all.map(() => 401));
  });

  it("builds the dashboard, calendar and analytics from real records only", async () => {
    const c = await signUp("modc");
    const empty = await getDashboard(c.id);
    expect(empty).toMatchObject({ today: { percent: null }, points: 0, weight: null, calories: null, learningMinutes: null, streak: { current: 0 } });
    const none = await getAnalytics(c.id);
    expect([...none.daily, ...none.weekly, ...none.monthly].every((x) => x.percent === null)).toBe(true);
    expect(none.workouts.every((x) => x.count === null) && none.learning.every((x) => x.hours === null)).toBe(true);

    const r = await call(routines.POST, c, routineBody({ startDate: today }));
    const flexible = await call(routines.POST, c, routineBody({ name: "Gym", category: "FITNESS", startDate: day(-14), schedule: { type: "FLEXIBLE_WEEKLY", timesPerWeek: 3 }, tasks: [{ title: "Gym" }] }));
    expect((await call(tasks.POST, c, { title: "Call bank" })).status).toBe(200);
    await complete(c, (await firstTask(c, r.data.id)).id, today);
    await db.foodLog.create({ data: { userId: c.id, date: toDbDate(today), meal: "LUNCH", foodName: "Dal", source: "USER_ENTERED", quantity: 1, amount: 1, unit: "SERVING", calories: 180 } });

    const d = await getDashboard(c.id);
    expect(d.learningMinutes).toBe(60);
    expect(d.calories).toBe(180);
    expect(d.points).toBe(10);
    expect(d.streak.current).toBe(1);
    const strip = d.week.days.find((x) => x.date === today)!;
    expect([strip.done, strip.done + strip.open]).toEqual([d.today.done, d.today.due]);
    expect(d.agenda.map((x) => x.title).sort()).toEqual(["Call bank", "Gym", "Study AI"]);
    expect(d.agenda.find((x) => x.title === "Gym")).toMatchObject({ canToggle: true, done: false });

    const cal = await getCalendar(c.id, { from: day(-1), to: day(1) }, today, d.clock);
    expect(cal.map((x) => x.agenda.length)).toEqual([0, 3, 1]);
    const stats = await getAnalytics(c.id);
    expect(stats.week.now.learning).toBe(60);
    expect(stats.badges[0]).toMatchObject({ title: "First step", value: 1 });
    expect((await getRoutine(c.id, flexible.data.id)).streak.unit).toBe("week");
  });
});
