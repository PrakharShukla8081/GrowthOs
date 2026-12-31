import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { addDays, fromDbDate, toDbDate } from "@/lib/dates";
import { MEALS, UNITS, scale, totals, type Meal, type Nutrition } from "@/lib/nutrition";
import type { AddFoodInput, CustomFoodInput, EditLogInput, EntryInput, FoodSearch } from "@/lib/validation/food";
import { db } from "@/server/db";
import { AppError, notFound } from "@/server/errors";
import { isMissingRow } from "@/server/prisma-errors";
import { getClock } from "./activity";

const PAGE = 20;
type Values = { calories: Prisma.Decimal; proteinG: Prisma.Decimal | null; carbsG: Prisma.Decimal | null; fatG: Prisma.Decimal | null };
const nutrition = (v: Values): Nutrition => ({
  calories: v.calories.toNumber(), proteinG: v.proteinG?.toNumber() ?? null, carbsG: v.carbsG?.toNumber() ?? null, fatG: v.fatG?.toNumber() ?? null,
});

// ---- search

/** What the picker needs to show a food and preview any quantity of it. */
export type Food = Nutrition & {
  kind: "food" | "custom";
  id: string;
  name: string;
  category: string;
  baseQuantity: number;
  baseUnit: keyof typeof UNITS;
  portions: { id: string; label: string; grams: number }[];
  gramsPerMl: number | null;
  quality: "reference" | "recipe" | "own";
  source: string;
};

const toCustomFood = (f: Prisma.CustomFoodGetPayload<object>): Food => ({
  kind: "custom", id: f.id, name: f.name, category: "My foods", baseQuantity: f.baseQuantity.toNumber(), baseUnit: f.baseUnit,
  portions: [], gramsPerMl: null, quality: "own", source: "Entered by you", ...nutrition(f),
});
const toFood = (f: Prisma.FoodItemGetPayload<{ include: { portions: true } }>): Food => ({
  kind: "food", id: f.id, name: f.name, category: f.category, baseQuantity: f.baseQuantity.toNumber(), baseUnit: f.baseUnit,
  portions: f.portions.map((p) => ({ id: p.id, label: p.label, grams: p.grams.toNumber() })), gramsPerMl: f.gramsPerMl?.toNumber() ?? null,
  quality: f.isEstimate ? "recipe" : "reference", source: f.sourceName, ...nutrition(f),
});

const escapeLike = (s: string) => s.replace(/[\\%_]/g, "\\$&");

export async function searchFoods(userId: string, { q, category, page }: FoodSearch): Promise<{ foods: Food[]; more: boolean }> {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 6);
  const own =
    page === 1 && !category && words.length > 0
      ? await db.customFood.findMany({ where: { userId, AND: words.map((w) => ({ name: { contains: w, mode: "insensitive" as const } })) }, orderBy: { name: "asc" }, take: 10 })
      : [];
  const inCategory = category ? Prisma.sql`AND "category" = ${category}` : Prisma.empty;
  const text = words.join(" ");
  const ids = async (match: Prisma.Sql, order: Prisma.Sql) =>
    (
      await db.$queryRaw<{ id: string }[]>`
        SELECT "id" FROM "FoodItem" WHERE ${match} ${inCategory}
        ORDER BY ${order}, length("name"), "name" LIMIT ${PAGE + 1} OFFSET ${(page - 1) * PAGE}`
    ).map((r) => r.id);

  let found: string[];
  if (words.length === 0) {
    found = await ids(Prisma.sql`true`, Prisma.sql`"rank" DESC`);
  } else {
    const all = Prisma.join(words.map((w) => Prisma.sql`"searchText" LIKE ${`%${escapeLike(w)}%`}`), " AND ");
    const start = `${escapeLike(text)}%`;
    // Exact name, then words that begin with the text, then the rest. Everyday foods lead each group.
    found = await ids(all, Prisma.sql`CASE WHEN lower("name") = ${text} THEN 0 WHEN (' ' || "searchText") LIKE ${`% ${start}`} THEN 1 ELSE 2 END, "rank" DESC, (lower("name") LIKE ${start}) DESC`);
    // Nothing matched exactly, so look for near spellings: "samosaa", "panir".
    if (found.length === 0 && page === 1 && text.length >= 4) {
      found = await ids(Prisma.sql`word_similarity(${text}, "searchText") > 0.45`, Prisma.sql`word_similarity(${text}, "searchText") DESC`);
    }
  }
  const rows = await db.foodItem.findMany({ where: { id: { in: found.slice(0, PAGE) } }, include: { portions: { orderBy: { position: "asc" } } } });
  const byId = new Map(rows.map((r) => [r.id, r]));
  return { foods: [...own.map(toCustomFood), ...found.slice(0, PAGE).flatMap((id) => (byId.has(id) ? [toFood(byId.get(id)!)] : []))], more: found.length > PAGE };
}

/** Foods logged most often in the last 60 days, for one-tap reuse. */
export async function recentFoods(userId: string, today: string): Promise<Food[]> {
  const since = { gte: toDbDate(addDays(today, -60)) };
  const [items, customs] = await Promise.all([
    db.foodLog.groupBy({ by: ["foodItemId"], where: { userId, date: since, foodItemId: { not: null } }, _count: { id: true }, orderBy: { _count: { id: "desc" } }, take: 6 }),
    db.foodLog.groupBy({ by: ["customFoodId"], where: { userId, date: since, customFoodId: { not: null } }, _count: { id: true }, orderBy: { _count: { id: "desc" } }, take: 4 }),
  ]);
  const [foods, own] = await Promise.all([
    db.foodItem.findMany({ where: { id: { in: items.map((i) => i.foodItemId!) } }, include: { portions: { orderBy: { position: "asc" } } } }),
    db.customFood.findMany({ where: { userId, id: { in: customs.map((c) => c.customFoodId!) } } }),
  ]);
  return [...foods.map(toFood), ...own.map(toCustomFood)];
}

// ---- custom foods

export const listCustomFoods = async (userId: string) =>
  (await db.customFood.findMany({ where: { userId }, orderBy: { name: "asc" }, take: 500 })).map(toCustomFood);
export const createCustomFood = async (userId: string, input: CustomFoodInput) => toCustomFood(await db.customFood.create({ data: { userId, ...input } }));

async function owned<T>(what: string, run: () => Promise<T>) {
  try {
    return await run();
  } catch (e) {
    if (isMissingRow(e)) throw notFound(what);
    throw e;
  }
}
/** Days already logged keep the values they were logged with. */
export const updateCustomFood = (userId: string, id: string, input: CustomFoodInput) =>
  owned("food", async () => toCustomFood(await db.customFood.update({ where: { id, userId }, data: input })));
export const deleteCustomFood = (userId: string, id: string) =>
  owned("food", async () => {
    await db.$transaction([db.foodLog.updateMany({ where: { customFoodId: id, userId }, data: { customFoodId: null } }), db.customFood.delete({ where: { id, userId } })]);
    return { id };
  });

// ---- diary

const toLog = (l: Prisma.FoodLogGetPayload<object>) => ({
  id: l.id, meal: l.meal, customMealName: l.customMealName, name: l.foodName, source: l.source,
  quantity: l.quantity.toNumber(), unit: l.unit, portionLabel: l.portionLabel, amount: l.amount.toNumber(), ...nutrition(l),
});
export type FoodLogEntry = ReturnType<typeof toLog>;

export async function getDiary(userId: string, date: string) {
  const rows = await db.foodLog.findMany({ where: { userId, date: toDbDate(date) }, orderBy: { createdAt: "asc" } });
  const entries = rows.map(toLog);
  const names = [...new Set(entries.filter((e) => e.meal === "CUSTOM").map((e) => e.customMealName!))];
  const group = (key: Meal, name: string | null) => {
    const list = entries.filter((e) => e.meal === key && (name === null || e.customMealName === name));
    return { key, name: name ?? MEALS[key], entries: list, totals: totals(list) };
  };
  return {
    date,
    meals: [...(["BREAKFAST", "LUNCH", "SNACKS", "DINNER"] as const).map((k) => group(k, null)), ...names.map((n) => group("CUSTOM", n))],
    totals: totals(entries),
    count: entries.length,
  };
}
export type Diary = Awaited<ReturnType<typeof getDiary>>;

/** Turns a choice into the stored values. Nutrition always comes from our own record of the food. */
async function resolve(userId: string, e: EntryInput) {
  if (e.kind === "estimate") {
    const { name, grams, calories, proteinG, carbsG, fatG } = e;
    return { foodName: name, source: "AI_ESTIMATE" as const, quantity: grams, unit: "G" as const, portionLabel: null, amount: grams, calories, proteinG, carbsG, fatG };
  }
  if (e.kind === "custom") {
    const f = await db.customFood.findUnique({ where: { id: e.id, userId } });
    if (!f) throw notFound("food");
    const base = f.baseQuantity.toNumber();
    const amount = e.measure === "SERVING" ? e.quantity * base : e.quantity;
    return {
      customFoodId: f.id, foodName: f.name, source: f.source, quantity: e.quantity, amount,
      unit: e.measure === "SERVING" ? ("SERVING" as const) : f.baseUnit,
      portionLabel: e.measure === "SERVING" ? `serving of ${base} ${UNITS[f.baseUnit]}` : null,
      ...scale(nutrition(f), amount, base),
    };
  }
  const f = await db.foodItem.findUnique({ where: { id: e.id }, include: { portions: true } });
  if (!f) throw notFound("food");
  let grams = e.quantity;
  let portionLabel: string | null = null;
  if (e.measure === "ML") {
    if (!f.gramsPerMl) throw new AppError("INVALID", "This food can't be measured in ml. Use grams or a portion.");
    grams = e.quantity * f.gramsPerMl.toNumber();
  } else if (e.measure !== "G") {
    const { portionId } = e.measure;
    const portion = f.portions.find((p) => p.id === portionId);
    if (!portion) throw new AppError("INVALID", "That portion isn't available for this food. Choose it again.");
    grams = e.quantity * portion.grams.toNumber();
    portionLabel = portion.label;
  }
  return {
    foodItemId: f.id, foodName: f.name, source: f.source, quantity: e.quantity, amount: grams, portionLabel,
    unit: typeof e.measure === "string" ? e.measure : ("SERVING" as const),
    ...scale(nutrition(f), grams, f.baseQuantity.toNumber()),
  };
}

/** Repeating a request with the same clientKey adds nothing. */
export async function addFood(userId: string, input: AddFoodInput) {
  const { today } = await getClock(userId);
  // Tomorrow is allowed, for people who plan meals ahead.
  if (input.date > addDays(today, 1)) throw new AppError("INVALID", "You can plan meals up to tomorrow.");
  const resolved = await Promise.all(input.entries.map((e) => resolve(userId, e)));
  if (resolved.some((r) => r.amount < 0.01 || r.amount > 1_000_000)) throw new AppError("INVALID", "That amount is too large or too small.");
  const { count } = await db.foodLog.createMany({
    data: resolved.map((r, i) => ({
      userId, date: toDbDate(input.date), meal: input.meal, customMealName: input.meal === "CUSTOM" ? input.customMealName : null, clientKey: `${input.clientKey}:${i}`, ...r,
    })),
    skipDuplicates: true,
  });
  return { added: count };
}

/** A new quantity scales the values that were saved, so later changes to the food don't leak in. */
export async function updateLog(userId: string, id: string, input: EditLogInput) {
  const row = await db.foodLog.findUnique({ where: { id, userId } });
  if (!row) throw notFound("entry");
  const before = row.quantity.toNumber();
  return owned("entry", async () => {
    await db.foodLog.update({
      where: { id, userId },
      data: {
        quantity: input.quantity, amount: (row.amount.toNumber() * input.quantity) / before,
        meal: input.meal, customMealName: input.meal === "CUSTOM" ? input.customMealName : null, ...scale(nutrition(row), input.quantity, before),
      },
    });
    return { id };
  });
}
export const deleteLog = (userId: string, id: string) => owned("entry", async () => ({ id: (await db.foodLog.delete({ where: { id, userId } })).id }));

/** Total calories per day. Days without an entry are missing, not zero. */
export async function caloriesByDay(userId: string, from: string, to: string) {
  const rows = await db.foodLog.groupBy({ by: ["date"], where: { userId, date: { gte: toDbDate(from), lte: toDbDate(to) } }, _sum: { calories: true } });
  return new Map(rows.map((r) => [fromDbDate(r.date), Math.round(r._sum.calories?.toNumber() ?? 0)]));
}
