export const MEALS = { BREAKFAST: "Breakfast", LUNCH: "Lunch", SNACKS: "Evening snacks", DINNER: "Dinner", CUSTOM: "Other meal" } as const;
export type Meal = keyof typeof MEALS;
export const UNITS = { G: "g", ML: "ml", PIECE: "piece", SERVING: "serving" } as const;
export type Unit = keyof typeof UNITS;
/** "medium roti" rather than "1 medium roti", because a quantity is shown in front of it. */
export const unitName = (e: { portionLabel: string | null; unit: Unit }) => e.portionLabel?.replace(/^1 /, "") ?? UNITS[e.unit];

/** Macros are null when the source doesn't say, which is different from zero. */
export type Nutrition = { calories: number; proteinG: number | null; carbsG: number | null; fatG: number | null };

const round4 = (n: number) => Math.round((n + Number.EPSILON) * 10_000) / 10_000;

/** Nutrition for an amount, scaled in proportion from the food's base quantity. */
export function scale(base: Nutrition, amount: number, baseQuantity: number): Nutrition {
  const by = (n: number | null) => (n === null ? null : round4((n * amount) / baseQuantity));
  return { calories: by(base.calories)!, proteinG: by(base.proteinG), carbsG: by(base.carbsG), fatG: by(base.fatG) };
}

export type Totals = { calories: number; proteinG: number; carbsG: number; fatG: number; missingMacros: boolean };
export function totals(list: Nutrition[]): Totals {
  const sum = (key: keyof Nutrition) => list.reduce((n, x) => n + (x[key] ?? 0), 0);
  return {
    calories: sum("calories"), proteinG: sum("proteinG"), carbsG: sum("carbsG"), fatG: sum("fatG"),
    missingMacros: list.some((x) => x.proteinG === null || x.carbsG === null || x.fatG === null),
  };
}

export const FOOD_CATEGORIES = [
  "Roti and chapati", "Rice", "Dal and beans", "Rajma", "Chole", "Paneer", "Sabzi and vegetables", "Paratha", "Breakfast and tiffin", "Snacks", "Sandwiches", "Bread", "Milk", "Curd", "Cheese",
  "Eggs", "Chicken", "Fish", "Meat", "Fruits", "Nuts", "Sweets", "Drinks", "Packaged foods", "Oils, ghee and sauces", "International",
] as const;
