import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as customFood from "@/app/api/custom-foods/[id]/route";
import * as customFoods from "@/app/api/custom-foods/route";
import * as exportRoute from "@/app/api/export/[kind]/route";
import * as foodLog from "@/app/api/food-logs/[id]/route";
import * as foodLogs from "@/app/api/food-logs/route";
import * as foods from "@/app/api/foods/route";
import { addDays } from "@/lib/dates";
import { scale, totals } from "@/lib/nutrition";
import { db } from "@/server/db";
import { getClock } from "@/server/services/activity";
import { toCsv } from "@/server/services/export";
import { getDiary, type Food } from "@/server/services/food";
import { call, removeUsers, send, signUp, type Who } from "./helpers";
import { testUrl } from "./setup";

describe("nutrition maths", () => {
  it("scales from the base serving and keeps unknown macros unknown", () => {
    expect(scale({ calories: 299, proteinG: 7.85, carbsG: 46.1, fatG: null }, 80, 100)).toEqual({ calories: 239.2, proteinG: 6.28, carbsG: 36.88, fatG: null });
    expect(totals([{ calories: 100, proteinG: null, carbsG: 1, fatG: 1 }, { calories: 50.5, proteinG: 2, carbsG: 0, fatG: 0 }])).toMatchObject({ calories: 150.5, proteinG: 2, missingMacros: true });
  });
  it("writes safe CSV", () => expect(toCsv([['=HYPERLINK("x")', 'a "b", c', -5, null]])).toBe(`\uFEFF"'=HYPERLINK(""x"")","a ""b"", c",-5,\r\n`));
});

const domain = `${randomUUID().slice(0, 8)}.food.test`;
describe.skipIf(!testUrl)("food (PostgreSQL)", () => {
  let a: Who, b: Who, today: string;
  const search = (q: string, more = "") => call<{ foods: Food[]; more: boolean }>(foods.GET, a, { method: "GET", url: `/api/foods?q=${encodeURIComponent(q)}${more}` });
  const add = (who: Who, entries: object[], over: object = {}) => call<{ added: number }>(foodLogs.POST, who, { body: { date: today, meal: "LUNCH", clientKey: randomUUID(), entries, ...over } });
  const lunch = async (who: Who) => (await getDiary(who.id, today)).meals.find((m) => m.key === "LUNCH")!;

  beforeAll(async () => {
    if ((await db.foodItem.count()) === 0) throw new Error("Seed the test database first. See the README.");
    a = await signUp("a", domain);
    b = await signUp("b", domain);
    today = (await getClock(a.id)).today;
  });
  afterAll(async () => {
    await removeUsers(domain);
    await db.$disconnect();
  });

  it("covers every requested kind of food, with a source for each", async () => {
    for (const q of ["roti", "rice", "dal", "rajma", "chole", "paneer", "paratha", "poha", "upma", "idli", "dosa", "samosa", "pakora", "sandwich", "bread", "milk", "curd", "egg", "chicken", "fish", "banana", "almond", "potato chips", "pizza"]) {
      const { data } = await search(q);
      expect(data.foods.length, q).toBeGreaterThan(0);
      expect(data.foods.every((f) => f.source.length > 5), q).toBe(true);
    }
    expect(await db.foodItem.count({ where: { sourceName: "" } })).toBe(0);
    const poha = (await search("poha")).data.foods[0]!;
    expect(poha).toMatchObject({ quality: "recipe" });
    expect(poha.source).toContain("Calculated from USDA ingredients");
  });

  it("finds Hindi names, forgives spelling, treats symbols as text, and pages", async () => {
    expect((await search("anda")).data.foods[0]!.name).toBe("Egg, boiled");
    expect((await search("panir")).data.foods[0]!.name).toBe("Paneer");
    expect((await search("%")).data.foods.every((f) => f.name.includes("%"))).toBe(true);
    expect((await search("x' OR 1=1 --")).status).toBe(200);
    const [one, two] = [await search("", "&category=Fruits"), await search("", "&category=Fruits&page=2")];
    expect(one.data.more).toBe(true);
    expect(new Set([...one.data.foods, ...two.data.foods].map((f) => f.id)).size).toBe(one.data.foods.length + two.data.foods.length);
  });

  it("works out nutrition on the server from grams, portions and ml", async () => {
    const roti = (await search("roti")).data.foods[0]!;
    const medium = roti.portions.find((p) => p.label.includes("medium"))!;
    const milk = (await search("milk, whole")).data.foods[0]!;
    expect((await add(a, [{ kind: "food", id: roti.id, quantity: 2, measure: { portionId: medium.id } }, { kind: "food", id: roti.id, quantity: 50, measure: "G" }, { kind: "food", id: milk.id, quantity: 200, measure: "ML" }])).data.added).toBe(3);
    const meal = await lunch(a);
    expect(meal.entries.map((e) => e.calories)).toEqual([239.2, 149.5, Math.round(milk.calories * 2 * milk.gramsPerMl! * 1e4) / 1e4]);
    expect(meal.entries[0]).toMatchObject({ quantity: 2, amount: 80, portionLabel: medium.label, source: "REFERENCE" });
    // A solid has no ml, and another food's portion is refused.
    expect((await add(a, [{ kind: "food", id: roti.id, quantity: 100, measure: "ML" }])).status).toBe(422);
    expect((await add(a, [{ kind: "food", id: milk.id, quantity: 1, measure: { portionId: medium.id } }])).status).toBe(422);
    // Numbers sent by the browser for a known food are not accepted.
    expect((await add(a, [{ kind: "food", id: roti.id, quantity: 1, measure: "G", calories: 0 }])).status).toBe(422);
  });

  it("adds a repeated request only once", async () => {
    const roti = (await search("roti")).data.foods[0]!;
    const body = { date: today, meal: "DINNER", clientKey: randomUUID(), entries: [{ kind: "food", id: roti.id, quantity: 40, measure: "G" }] };
    await Promise.all(Array.from({ length: 4 }, () => call(foodLogs.POST, a, { body })));
    expect((await getDiary(a.id, today)).meals.find((m) => m.key === "DINNER")!.entries).toHaveLength(1);
  });

  it("edits a quantity in proportion, moves a meal and deletes", async () => {
    const entry = (await lunch(a)).entries[0]!;
    await call(foodLog.PUT, a, { method: "PUT", params: { id: entry.id }, body: { quantity: 3, meal: "CUSTOM", customMealName: "Pre-workout" } });
    const diary = await getDiary(a.id, today);
    expect(diary.meals.at(-1)).toMatchObject({ name: "Pre-workout", totals: { calories: 358.8 } });
    expect((await call(foodLog.PUT, a, { method: "PUT", params: { id: entry.id }, body: { quantity: 3, meal: "CUSTOM", customMealName: "" } })).status).toBe(422);
    await call(foodLog.DELETE, a, { method: "DELETE", params: { id: entry.id } });
    expect((await getDiary(a.id, today)).count).toBe(diary.count - 1);
  });

  it("keeps custom foods private, reusable and separate from past days", async () => {
    const body = { name: "Mummy ki kheer", baseQuantity: 150, baseUnit: "G", calories: 220, proteinG: 6, carbsG: 32, fatG: "" };
    const kheer = (await call<Food>(customFoods.POST, a, { body })).data;
    expect((await search("kheer")).data.foods[0]).toMatchObject({ name: "Mummy ki kheer", quality: "own" });
    const seenByB = await call<{ foods: Food[] }>(foods.GET, b, { method: "GET", url: "/api/foods?q=mummy" });
    expect(seenByB.data.foods.filter((f) => f.kind === "custom")).toEqual([]);
    expect((await add(b, [{ kind: "custom", id: kheer.id, quantity: 1, measure: "SERVING" }])).status).toBe(404);

    await add(a, [{ kind: "custom", id: kheer.id, quantity: 2, measure: "SERVING" }, { kind: "custom", id: kheer.id, quantity: 75, measure: "BASE" }], { meal: "BREAKFAST" });
    const breakfast = async () => (await getDiary(a.id, today)).meals[0]!;
    expect((await breakfast()).entries.map((e) => [e.calories, e.fatG])).toEqual([[440, null], [110, null]]);
    await call(customFood.PUT, a, { method: "PUT", params: { id: kheer.id }, body: { ...body, calories: 999 } });
    await call(customFood.DELETE, a, { method: "DELETE", params: { id: kheer.id } });
    expect((await breakfast()).totals.calories).toBe(550);
  });

  it("stops user B from touching user A's food", async () => {
    const mine = (await getDiary(a.id, today)).meals.flatMap((m) => m.entries)[0]!;
    const custom = (await call<Food>(customFoods.POST, a, { body: { name: "Private", baseQuantity: 1, baseUnit: "SERVING", calories: 1 } })).data;
    const results = await Promise.all([
      call(foodLog.PUT, b, { method: "PUT", params: { id: mine.id }, body: { quantity: 1, meal: "LUNCH" } }),
      call(foodLog.DELETE, b, { method: "DELETE", params: { id: mine.id } }),
      call(customFood.PUT, b, { method: "PUT", params: { id: custom.id }, body: { name: "x", baseQuantity: 1, baseUnit: "G", calories: 1 } }),
      call(customFood.DELETE, b, { method: "DELETE", params: { id: custom.id } }),
    ]);
    expect(results.map((r) => r.status)).toEqual([404, 404, 404, 404]);
    expect((await getDiary(b.id, today)).count).toBe(0);
    for (const h of [foods.GET, exportRoute.GET]) expect((await send(h, null, { method: "GET", params: { kind: "all" } })).status).toBe(401);
    expect((await add(a, [{ kind: "estimate", name: "x", grams: 1, calories: 1, proteinG: 0, carbsG: 0, fatG: 0 }], { date: addDays(today, 5) })).status).toBe(422);
  });

  it("exports only the user's own data, without secrets", async () => {
    const text = async (who: Who, kind: string) => (await send(exportRoute.GET, who, { method: "GET", params: { kind } })).text();
    expect(await text(a, "food")).toContain("Mummy ki kheer");
    expect(await text(b, "food")).not.toContain("Mummy");
    for (const kind of ["week", "month", "habits", "weight", "workouts"]) expect((await send(exportRoute.GET, a, { method: "GET", params: { kind } })).status, kind).toBe(200);
    const all = await text(a, "all");
    expect(JSON.parse(all)).toMatchObject({ name: "a", foodLogs: expect.any(Array) });
    expect(all).not.toMatch(/password|token|p256dh/i);
    expect((await send(exportRoute.GET, a, { method: "GET", params: { kind: "users" } })).status).toBe(404);
  });
});
