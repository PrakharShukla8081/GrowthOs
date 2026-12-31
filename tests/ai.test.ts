import { randomUUID } from "node:crypto";
import { createServer, type Server } from "node:http";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import * as chatRoute from "@/app/api/ai/chat/route";
import * as consent from "@/app/api/ai/consent/route";
import * as conversation from "@/app/api/ai/conversations/[id]/route";
import * as scanRoute from "@/app/api/ai/food-scan/route";
import * as proposals from "@/app/api/ai/proposals/[id]/route";
import * as goals from "@/app/api/goals/route";
import * as notes from "@/app/api/notes/route";
import type { ScanResult } from "@/lib/validation/ai";
import { db } from "@/server/db";
import { imageSize } from "@/server/image";
import { getClock } from "@/server/services/activity";
import { getConversation } from "@/server/services/assistant";
import { tidy } from "@/server/services/food-scan";
import { call, removeUsers, signUp, type Who } from "./helpers";
import { testUrl } from "./setup";

/** A valid PNG header of the given size. Enough for the checks that run before the AI. */
function png(width: number, height: number) {
  const b = new Uint8Array(64);
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  new DataView(b.buffer).setUint32(16, width);
  new DataView(b.buffer).setUint32(20, height);
  return b;
}
const item = { name: "Roti", portionText: "2 medium", grams: 80, calories: 240, proteinG: 6, carbsG: 37, fatG: 7, confidence: "medium" as const, assumptions: "No ghee" };

describe("food photo checks", () => {
  it("reads image sizes and rejects damaged files", () => {
    expect(imageSize(png(640, 480))).toEqual({ width: 640, height: 480 });
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc0, 0, 11, 8, 1, 0xe0, 2, 0x80, 1, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(imageSize(jpeg)).toEqual({ width: 640, height: 480 });
    expect(imageSize(png(1, 1).slice(0, 12))).toBeNull();
  });
  it("keeps impossible estimates out", () => {
    expect(tidy([{ ...item, grams: 10, calories: 5000, proteinG: 50 }, { ...item, name: " " }, { ...item, grams: 0 }])).toMatchObject([{ grams: 10, calories: 90, proteinG: 10 }]);
  });
});

const domain = `${randomUUID().slice(0, 8)}.ai.test`;
describe.skipIf(!testUrl)("AI (stand-in Gemini, PostgreSQL)", () => {
  let a: Who, b: Who, today: string, server: Server;
  let reply: { status?: number; body?: unknown; json?: unknown };
  let requests: { url: string; key: unknown; body: string }[] = [];

  const plan = (goalId: string | null) => ({
    reply: "Here is a plan for you.",
    proposal: {
      title: "After work", routines: [
        { name: "Study AI", category: "LEARNING", scheduleType: "WEEKDAYS", weekdays: [1, 3, 5], timesPerWeek: null, durationMinutes: 60, startTime: "19:00", goalId, reason: "Supports your goal" },
        { name: "Gym", category: "FITNESS", scheduleType: "FLEXIBLE_WEEKLY", weekdays: [], timesPerWeek: 3, durationMinutes: 45, startTime: null, goalId: "someone-elses-goal", reason: "Keeps you active" },
        { name: "Broken", category: "OTHER", scheduleType: "FLEXIBLE_WEEKLY", weekdays: [], timesPerWeek: 99, durationMinutes: null, startTime: null, goalId: null, reason: "" },
      ],
    },
  });
  const ask = (who: Who, message: string, conversationId: string | null = null) => call<{ conversationId: string }>(chatRoute.POST, who, { body: { message, conversationId } });
  const scan = (who: Who, bytes: Uint8Array, details = "") => {
    const form = new FormData();
    form.set("file", new Blob([bytes as Uint8Array<ArrayBuffer>]), "photo.png");
    form.set("details", details);
    return call<ScanResult>(scanRoute.POST, who, { body: form });
  };

  beforeAll(async () => {
    server = createServer((req, res) => {
      let body = "";
      req.on("data", (c) => (body += c));
      req.on("end", () => {
        requests.push({ url: req.url!, key: req.headers["x-goog-api-key"], body });
        res.writeHead(reply.status ?? 200, { "content-type": "application/json" });
        res.end(JSON.stringify(reply.body ?? { candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify(reply.json) }] } }], usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 20, thoughtsTokenCount: 5 } }));
      });
    });
    await new Promise<void>((r) => server.listen(45871, "127.0.0.1", r));
    a = await signUp("a", domain);
    b = await signUp("b", domain);
    today = (await getClock(a.id)).today;
  });
  beforeEach(async () => {
    requests = [];
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await db.aIUsage.deleteMany({ where: { userId: { in: [a.id, b.id] } } });
    await db.rateLimit.deleteMany({ where: { key: { startsWith: "app:ai:" } } });
  });
  afterAll(async () => {
    server.close();
    await removeUsers(domain);
    await db.$disconnect();
  });

  it("sends nothing until the user agrees", async () => {
    reply = { json: { reply: "Hi", proposal: null } };
    expect((await ask(a, "Hello")).status).toBe(403);
    expect(requests).toHaveLength(0);
    for (const who of [a, b]) await call(consent.PUT, who, { method: "PUT", body: { allowed: true } });
    expect((await ask(a, "Hello")).status).toBe(200);
  });

  it("proposes a plan, creates nothing, then creates it exactly once after confirmation", async () => {
    const goal = await call(goals.POST, a, { body: { title: "Become an AI engineer", startDate: today } });
    await call(notes.POST, a, { body: { title: "Secret diary", content: "private words" } });
    await call(goals.POST, b, { body: { title: "Goal of user B", startDate: today } });
    reply = { json: plan(goal.data.id) };
    const { data } = await ask(a, "I have two hours after work");
    expect(requests[0]).toMatchObject({ url: "/models/gemini-3.8-flash:generateContent", key: "test-key" });
    expect(requests[0]!.body).toContain("Become an AI engineer");
    expect(requests[0]!.body).not.toMatch(/Secret diary|private words|Goal of user B|@/);

    const message = (await getConversation(a.id, data.conversationId)).messages.at(-1)!;
    expect(message.proposal!.routines.map((r) => [r.name, r.goalId, r.reminderMinute])).toEqual([["Study AI", goal.data.id, 1140], ["Gym", null, null]]);
    expect(await db.routine.count({ where: { userId: a.id } })).toBe(0);

    const routines = message.proposal!.routines.map(({ name, category, schedule, reminderMinute, goalId }) => ({ name, category, schedule, reminderMinute, goalId, durationMinutes: 30 }));
    const confirm = (who: Who) => call<{ created: number }>(proposals.POST, who, { params: { id: message.id }, body: { routines } });
    expect((await confirm(b)).status).toBe(404);
    const taps = await Promise.all([confirm(a), confirm(a), confirm(a)]);
    expect(taps.map((t) => t.status).sort()).toEqual([200, 409, 409]);
    const saved = await db.routine.findMany({ where: { userId: a.id }, include: { tasks: true, schedules: true }, orderBy: { name: "asc" } });
    expect((await getConversation(a.id, data.conversationId)).messages.at(-1)).toMatchObject({ proposalStatus: "ACCEPTED", proposal: { routines: [{ name: "Study AI", durationMinutes: 30, reason: "Supports your goal" }, { name: "Gym" }] } });
    expect(saved.map((r) => [r.name, r.tasks[0]!.durationMinutes, r.schedules[0]!.type])).toEqual([["Gym", 30, "FLEXIBLE_WEEKLY"], ["Study AI", 30, "WEEKDAYS"]]);
  });

  it("creates nothing from a rejected plan", async () => {
    reply = { json: plan(null) };
    const { data } = await ask(b, "Plan my week");
    const { id } = (await getConversation(b.id, data.conversationId)).messages.at(-1)!;
    expect((await call(proposals.DELETE, b, { method: "DELETE", params: { id } })).status).toBe(200);
    expect((await call(proposals.POST, b, { params: { id }, body: { routines: [{ name: "x", category: "OTHER", schedule: { type: "DAILY" }, durationMinutes: null, reminderMinute: null, goalId: null }] } })).status).toBe(409);
    expect(await db.routine.count({ where: { userId: b.id } })).toBe(0);
  });

  it("keeps conversations private and continues them", async () => {
    reply = { json: { reply: "First answer", proposal: null } };
    const { data } = await ask(a, "First question");
    await ask(a, "Second question", data.conversationId);
    expect(requests[1]!.body).toContain("First answer");
    expect((await getConversation(a.id, data.conversationId)).messages).toHaveLength(4);
    expect((await ask(b, "Let me in", data.conversationId)).status).toBe(404);
    expect((await call(conversation.DELETE, b, { method: "DELETE", params: { id: data.conversationId } })).status).toBe(404);
    expect((await call(conversation.DELETE, a, { method: "DELETE", params: { id: data.conversationId } })).status).toBe(200);
  });

  it("limits use per day, and gives failed requests back", async () => {
    const before = await db.aIMessage.count({ where: { userId: a.id } });
    for (const bad of [{ status: 429, body: {} }, { status: 400, body: { error: "x" } }, { json: { nonsense: true } }, { body: { candidates: [] } }]) {
      reply = bad;
      const r = await ask(a, "Hi");
      expect(r.status).toBe(503);
      expect(r.error!.message).not.toMatch(/undefined|test-key|HTTP/);
      await db.rateLimit.deleteMany({ where: { key: { startsWith: "app:ai:" } } });
    }
    expect(await db.aIMessage.count({ where: { userId: a.id } })).toBe(before);
    reply = { json: { reply: "ok", proposal: null } };
    const all = await Promise.all(Array.from({ length: 6 }, () => ask(a, "Hi")));
    expect(all.filter((r) => r.status === 200)).toHaveLength(4);
    expect(all.filter((r) => r.status === 429)).toHaveLength(2);
    expect(await db.aIUsage.findFirst({ where: { userId: a.id } })).toMatchObject({ requests: 4, inputTokens: 400, outputTokens: 100 });
  });

  it("estimates a photo without saving anything, and checks the file first", async () => {
    reply = { json: { foodVisible: true, items: [item], questions: ["Was ghee added?"] } };
    const logs = await db.foodLog.count();
    const r = await scan(a, png(640, 480), "with ghee");
    expect(r.data).toEqual({ items: [item], questions: ["Was ghee added?"] });
    expect(requests[0]!.body).toContain("with ghee");
    expect(await db.foodLog.count()).toBe(logs);
    expect((await scan(a, new TextEncoder().encode("<svg/>"))).status).toBe(422);
    expect((await scan(a, png(50, 50))).status).toBe(422);
    expect((await scan(a, png(20_000, 500))).status).toBe(422);
    expect(requests).toHaveLength(1);
    reply = { json: { foodVisible: false, items: [], questions: [] } };
    expect((await scan(a, png(640, 480))).error!.message).toContain("No food was found");
  });
});
