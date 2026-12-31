import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GUIDES } from "@/lib/guides";
import { PLATE, plateTotal } from "@/lib/plate";

/** Calories per 100 g and portion weights for one food in the shipped food list. */
const lookUp = (name: string) => {
  const line = readFileSync("prisma/data/foods.csv", "utf8").split("\n").find((l) => l.includes(`,"${name}",`) || l.split(",")[1] === name);
  const cells = line?.match(/("([^"]|"")*"|[^,]*)(,|$)/g)?.map((c) => c.replace(/,$/, "").replace(/^"|"$/g, "")) ?? [];
  return { kcal: Number(cells[6]), grams: [...(cells[11] ?? "").matchAll(/=([\d.]+)/g)].map((m) => Number(m[1])) };
};

describe("numbers on the public pages", () => {
  it.each(PLATE)("$food matches the food list", ({ food, grams, per100 }) => {
    const found = lookUp(food);
    expect(found.kcal).toBe(per100);
    expect(found.grams).toContain(grams);
  });
  it("adds up a plate", () => expect(plateTotal([2, 1, 0, 1, 0, 0])).toBe(691));
  it("the calorie guide matches the food list", () => {
    const names: Record<string, string> = { "Plain paratha": "Paratha, plain", "Plain dosa": "Dosa, plain", "White rice, cooked": "Rice, white, cooked" };
    const rows = GUIDES.flatMap((g) => g.sections.flatMap((s) => s.table?.rows ?? []));
    expect(rows).toHaveLength(7);
    for (const [food = "", portion = "", calories] of rows) {
      const found = lookUp(names[food] ?? food);
      const grams = Number(portion.match(/(\d+) g/)?.[1]);
      expect(found.grams).toContain(grams);
      expect(Math.round((found.kcal * grams) / 100)).toBe(Number(calories));
    }
  });
});
