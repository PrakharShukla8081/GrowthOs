import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { GET as authGET, POST as authPOST } from "@/app/api/auth/[...all]/route";
import { DELETE as goalDELETE, GET as goalGET, PATCH as goalPATCH } from "@/app/api/goals/[id]/route";
import { GET as goalsGET, POST as goalsPOST } from "@/app/api/goals/route";
import { POST as avatarPOST } from "@/app/api/profile/avatar/route";
import { GET as profileGET, PUT as profilePUT } from "@/app/api/profile/route";
import { PATCH as regionPATCH } from "@/app/api/settings/region/route";
import { PUT as themePUT } from "@/app/api/settings/theme/route";
import { db } from "@/server/db";
import { rateLimit } from "@/server/rate-limit";
import { getTheme } from "@/server/services/profile";
import { testUrl } from "./setup";

const ORIGIN = "http://localhost:3000";
const PASSWORD = "correct horse battery";
const run = randomUUID().slice(0, 8);
const emailOf = (n: string) => `${n}-${run}@example.test`;
const date = new Date("2027-01-04T00:00:00Z");

type Init = { method?: string; body?: unknown; cookie?: string; origin?: string };
function request(path: string, { method = "GET", body, cookie = "", origin = ORIGIN }: Init = {}) {
  return new Request(ORIGIN + path, {
    method,
    headers: { cookie, origin, "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
const none = { params: Promise.resolve({}) };
const withId = (id: string) => ({ params: Promise.resolve({ id }) });
const authCall = (path: string, body: unknown, cookie = "") => authPOST(request(`/api/auth${path}`, { method: "POST", body, cookie }));
const cookieFrom = (res: Response) => res.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");

async function signUp(name: string) {
  const res = await authCall("/sign-up/email", { name, email: emailOf(name), password: PASSWORD });
  expect(res.status).toBe(200);
  const { user } = (await res.json()) as { user: { id: string } };
  return { id: user.id, cookie: cookieFrom(res), setCookie: res.headers.getSetCookie().join("\n") };
}
async function createGoal(cookie: string, title = "Read 12 books") {
  const res = await goalsPOST(request("/api/goals", { method: "POST", cookie, body: { title, startDate: "2027-01-01", targetValue: 12, unit: "books" } }), none);
  expect(res.status).toBe(200);
  return ((await res.json()) as { data: { id: string; title: string } }).data;
}

describe.skipIf(!testUrl)("accounts and data isolation (PostgreSQL)", () => {
  let a: Awaited<ReturnType<typeof signUp>>;
  let b: Awaited<ReturnType<typeof signUp>>;

  beforeAll(async () => {
    a = await signUp("usera");
    b = await signUp("userb");
  });
  afterAll(async () => {
    await db.user.deleteMany({ where: { email: { endsWith: `-${run}@example.test` } } });
    await db.$disconnect();
  });

  it("sets a safe cookie and stores only a password hash", async () => {
    expect(a.setCookie).toMatch(/HttpOnly/i);
    expect(a.setCookie).toMatch(/SameSite=Lax/i);
    const account = await db.account.findFirstOrThrow({ where: { userId: a.id } });
    expect(account.password).toBeTruthy();
    expect(account.password).not.toContain(PASSWORD);
  });

  it("rejects bad signups, duplicate emails and wrong passwords", async () => {
    expect((await authCall("/sign-up/email", { name: " ", email: emailOf("x"), password: PASSWORD })).status).toBe(400);
    expect((await authCall("/sign-up/email", { name: "X", email: emailOf("x"), password: "short" })).status).toBe(400);
    expect((await authCall("/sign-up/email", { name: "X", email: emailOf("USERA").toUpperCase(), password: PASSWORD })).ok).toBe(false);
    const wrong = await authCall("/sign-in/email", { email: emailOf("usera"), password: "wrong password" });
    const unknown = await authCall("/sign-in/email", { email: emailOf("nobody"), password: "wrong password" });
    expect([wrong.status, unknown.status]).toEqual([401, 401]);
    expect(await wrong.text()).toBe(await unknown.text());
  });

  it("refuses every private route without a session", async () => {
    const calls = [
      goalsGET(request("/api/goals"), none),
      goalsPOST(request("/api/goals", { method: "POST", body: {} }), none),
      goalGET(request("/api/goals/x"), withId("x")),
      goalPATCH(request("/api/goals/x", { method: "PATCH", body: {} }), withId("x")),
      goalDELETE(request("/api/goals/x", { method: "DELETE" }), withId("x")),
      profileGET(request("/api/profile"), none),
      profilePUT(request("/api/profile", { method: "PUT", body: {} }), none),
      themePUT(request("/api/settings/theme", { method: "PUT", body: {} }), none),
      avatarPOST(request("/api/profile/avatar", { method: "POST" }), none),
      goalsGET(request("/api/goals", { cookie: "better-auth.session_token=forged.value" }), none),
    ];
    for (const res of await Promise.all(calls)) expect(res.status).toBe(401);
  });

  it("stops user B from reading, changing or deleting user A's goal", async () => {
    const goal = await createGoal(a.cookie);
    const read = await goalGET(request("/", { cookie: b.cookie }), withId(goal.id));
    const patch = await goalPATCH(request("/", { method: "PATCH", cookie: b.cookie, body: { title: "Hacked" } }), withId(goal.id));
    const del = await goalDELETE(request("/", { method: "DELETE", cookie: b.cookie }), withId(goal.id));
    expect([read.status, patch.status, del.status]).toEqual([404, 404, 404]);

    const listB = (await (await goalsGET(request("/", { cookie: b.cookie }), none)).json()) as { data: unknown[] };
    expect(listB.data).toEqual([]);
    const own = (await (await goalGET(request("/", { cookie: a.cookie }), withId(goal.id))).json()) as { data: { title: string } };
    expect(own.data.title).toBe("Read 12 books");
  });

  it("ignores a user id sent by the browser", async () => {
    const res = await goalsPOST(request("/", { method: "POST", cookie: b.cookie, body: { title: "x", startDate: "2027-01-01", userId: a.id } }), none);
    expect(res.status).toBe(422);
  });

  it("lets the owner update and delete, with date checks", async () => {
    const goal = await createGoal(a.cookie, "Mine");
    const patch = (body: unknown) => goalPATCH(request("/", { method: "PATCH", cookie: a.cookie, body }), withId(goal.id));
    expect((await patch({ endDate: "2026-01-01" })).status).toBe(422);
    expect((await patch({ status: "COMPLETED", currentValue: 12 })).status).toBe(200);
    const row = await db.goal.findUniqueOrThrow({ where: { id: goal.id } });
    expect(row.completedAt).not.toBeNull();
    expect(row.unit).toBe("books"); // untouched fields stay

    const routine = await db.routine.create({ data: { userId: a.id, goalId: goal.id, name: "Read", startDate: date } });
    expect((await goalDELETE(request("/", { method: "DELETE", cookie: a.cookie }), withId(goal.id))).status).toBe(200);
    expect((await db.routine.findUniqueOrThrow({ where: { id: routine.id } })).goalId).toBeNull();
  });

  it("blocks requests from other sites", async () => {
    const res = await goalsPOST(request("/", { method: "POST", cookie: a.cookie, origin: "https://evil.example", body: {} }), none);
    expect(res.status).toBe(403);
  });

  it("keeps profile and theme separate for each user", async () => {
    const profile = { name: "User A", username: `a_${run}`, dateOfBirth: "", heightCm: "170.5", targetWeightKg: "", dailyCalorieTarget: "", interests: ["running"] };
    expect((await profilePUT(request("/", { method: "PUT", cookie: a.cookie, body: profile }), none)).status).toBe(200);
    expect((await profilePUT(request("/", { method: "PUT", cookie: b.cookie, body: profile }), none)).status).toBe(409);
    await themePUT(request("/", { method: "PUT", cookie: a.cookie, body: { mode: "dark", accent: "rose" } }), none);
    expect(await getTheme(a.id)).toEqual({ mode: "dark", accent: "rose" });
    expect(await getTheme(b.id)).toBeNull();
    expect((await regionPATCH(request("/", { method: "PATCH", cookie: a.cookie, body: { timezone: "Nope" } }), none)).status).toBe(422);
  });

  it("enforces ownership and schedule rules inside PostgreSQL too", async () => {
    const goalA = await createGoal(a.cookie);
    await expect(db.routine.create({ data: { userId: b.id, goalId: goalA.id, name: "Steal", startDate: date } })).rejects.toThrow();
    const folderA = await db.noteFolder.create({ data: { userId: a.id, name: "Private" } });
    await expect(db.note.create({ data: { userId: b.id, folderId: folderA.id, title: "x" } })).rejects.toThrow();

    const routine = await db.routine.create({ data: { userId: a.id, name: "Gym", startDate: date } });
    const schedule = (data: object) => db.routineSchedule.create({ data: { routineId: routine.id, effectiveFrom: date, type: "WEEKDAYS" as const, ...data } });
    await expect(schedule({ weekdays: [] })).rejects.toThrow();
    await expect(schedule({ weekdays: [8] })).rejects.toThrow();
    await expect(schedule({ weekdays: [1], timesPerWeek: 3 })).rejects.toThrow();
    await expect(schedule({ type: "FLEXIBLE_WEEKLY" })).rejects.toThrow();
    await schedule({ weekdays: [1, 3, 5] });

    const task = await db.routineTask.create({ data: { userId: a.id, routineId: routine.id, title: "Lift" } });
    await expect(db.habitLog.create({ data: { userId: b.id, taskId: task.id, date } })).rejects.toThrow();
    await db.habitLog.create({ data: { userId: a.id, taskId: task.id, date, pointsAwarded: 10 } });
    await expect(db.habitLog.create({ data: { userId: a.id, taskId: task.id, date, pointsAwarded: 10 } })).rejects.toThrow();
  });

  it("limits repeated attempts, even when they arrive together", async () => {
    const results = await Promise.allSettled(Array.from({ length: 8 }, () => rateLimit("test", run, 5, 60)));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(5);
  });

  it("resets a password once, then ends old sessions", async () => {
    const c = await signUp("userc");
    const log = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const known = await authCall("/request-password-reset", { email: emailOf("userc"), redirectTo: "/reset-password" });
    const unknown = await authCall("/request-password-reset", { email: emailOf("nobody"), redirectTo: "/reset-password" });
    expect(await known.text()).toBe(await unknown.text());
    await vi.waitFor(() => expect(log).toHaveBeenCalled());
    expect(log).toHaveBeenCalledTimes(1);
    const token = /reset-password\/([^?]+)/.exec(String(log.mock.calls[0]?.[0]))?.[1];
    log.mockRestore();

    const reset = () => authCall("/reset-password", { newPassword: "a brand new password", token });
    expect((await reset()).status).toBe(200);
    expect((await reset()).ok).toBe(false);
    expect((await goalsGET(request("/", { cookie: c.cookie }), none)).status).toBe(401);
    expect((await authCall("/sign-in/email", { email: emailOf("userc"), password: PASSWORD })).status).toBe(401);
    expect((await authCall("/sign-in/email", { email: emailOf("userc"), password: "a brand new password" })).status).toBe(200);
  });

  it("logs out on the server, not just in the browser", async () => {
    const d = await signUp("userd");
    expect((await authCall("/sign-out", {}, d.cookie)).status).toBe(200);
    const res = await authGET(request("/api/auth/get-session", { cookie: d.cookie }));
    expect(await res.json()).toBeNull();
  });

  it("deletes an account with all its records, and only with the right password", async () => {
    const e = await signUp("usere");
    const goal = await createGoal(e.cookie);
    const routine = await db.routine.create({ data: { userId: e.id, goalId: goal.id, name: "R", startDate: date } });
    const folder = await db.noteFolder.create({ data: { userId: e.id, name: "F" } });
    await db.note.create({ data: { userId: e.id, folderId: folder.id, title: "N" } });
    expect((await authCall("/delete-user", { password: "wrong password" }, e.cookie)).ok).toBe(false);
    expect((await authCall("/delete-user", { password: PASSWORD }, e.cookie)).status).toBe(200);
    expect(await db.user.count({ where: { id: e.id } })).toBe(0);
    expect(await db.routine.count({ where: { id: routine.id } })).toBe(0);
    expect(await db.note.count({ where: { userId: e.id } })).toBe(0);
  });

  it("does not allow the profile checks to be skipped through the auth API", async () => {
    expect((await authCall("/update-user", { image: "https://evil.example/x.png" }, a.cookie)).status).toBe(404);
  });
});
