/** Foods in the counter on the home page. tests/plate.test.ts checks them against the food list in prisma/data. */
export const PLATE = [
  { food: "Roti or chapati", label: "Roti", portion: "medium, 40 g", grams: 40, per100: 299, start: 2 },
  { food: "Dal, cooked", label: "Dal", portion: "1 cup, 240 g", grams: 240, per100: 145, start: 1 },
  { food: "Rice, white, cooked", label: "Rice", portion: "1 cup, 158 g", grams: 158, per100: 129, start: 0 },
  { food: "Curd (yogurt), whole milk, plain", label: "Curd", portion: "typical serving, 170 g", grams: 170, per100: 61, start: 1 },
  { food: "Samosa", label: "Samosa", portion: "large, 100 g", grams: 100, per100: 309, start: 0 },
  { food: "Banana, raw", label: "Banana", portion: "1, 126 g", grams: 126, per100: 97, start: 0 },
] as const;

export const plateTotal = (counts: readonly number[]) =>
  Math.round(PLATE.reduce((sum, f, i) => sum + ((counts[i] ?? 0) * f.grams * f.per100) / 100, 0));
