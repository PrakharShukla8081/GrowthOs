import { z } from "zod";
import { MEALS, UNITS, type Meal, type Unit } from "@/lib/nutrition";
import { dateString, emptyToNull, optionalNumber } from "./common";

const keys = <T extends string>(o: Record<T, string>) => Object.keys(o) as [T, ...T[]];
const id = z.string().min(1).max(64);
export const quantity = z.coerce.number({ error: "Enter an amount above 0" }).min(0.01, "Enter an amount above 0").max(100_000, "That amount is too large");
const kcal = z.coerce.number({ error: "Enter calories" }).min(0, "Enter 0 or more").max(100_000, "That number is too large");
const macro = optionalNumber(0, 10_000, "Enter 0 or more");
const customMealName = z.preprocess(emptyToNull, z.string().trim().max(40, "Use 40 characters or fewer").nullable()).default(null);
const meal = z.enum(keys<Meal>(MEALS));

export const customFoodSchema = z.strictObject({
  name: z.string().trim().min(1, "Name the food").max(120, "Use 120 characters or fewer"),
  baseQuantity: quantity,
  baseUnit: z.enum(keys<Unit>(UNITS)),
  calories: kcal,
  proteinG: macro.default(null),
  carbsG: macro.default(null),
  fatG: macro.default(null),
});
export type CustomFoodInput = z.output<typeof customFoodSchema>;

/** The browser says which food and how much. The server works out the nutrition. */
const entrySchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("food"), id, quantity, measure: z.union([z.enum(["G", "ML"]), z.strictObject({ portionId: id })]) }),
  z.strictObject({ kind: z.literal("custom"), id, quantity, measure: z.enum(["BASE", "SERVING"]) }),
  /** From a photo, after the user has checked it. */
  z.strictObject({
    kind: z.literal("estimate"), name: z.string().trim().min(1, "Name the food").max(120), grams: quantity,
    calories: kcal, proteinG: macro, carbsG: macro, fatG: macro,
  }),
]);
export type EntryInput = z.output<typeof entrySchema>;

const namedMeal = <T extends { meal: Meal; customMealName: string | null }>(v: T) => v.meal !== "CUSTOM" || v.customMealName !== null;
const nameIt = { path: ["customMealName"], message: "Name the meal" };

export const addFoodSchema = z
  .strictObject({ date: dateString, meal, customMealName, clientKey: z.uuid(), entries: z.array(entrySchema).min(1, "Choose at least one food").max(20) })
  .refine(namedMeal, nameIt);
export type AddFoodInput = z.output<typeof addFoodSchema>;

export const editLogSchema = z.strictObject({ quantity, meal, customMealName }).refine(namedMeal, nameIt);
export type EditLogInput = z.output<typeof editLogSchema>;

export const foodSearchSchema = z.object({
  q: z.string().trim().max(80).default(""),
  category: z.string().max(60).default(""),
  page: z.coerce.number().int().min(1).max(200).default(1),
});
export type FoodSearch = z.output<typeof foodSearchSchema>;
