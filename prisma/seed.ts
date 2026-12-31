/**
 * Loads the shared food catalogue from prisma/data/foods.csv. Safe to run again: existing
 * foods are updated in place, so diary entries that point at them stay linked.
 * Never add user accounts or personal records here.
 */
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import net from "node:net";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

// Far-away databases need longer than Node's default quarter of a second per address.
net.setDefaultAutoSelectFamilyAttemptTimeout(10_000);

/** Small CSV reader that understands quoted cells. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (c !== "\r") cell += c;
  }
  return rows;
}

async function main() {
  const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Set DATABASE_URL first. See .env.example.");
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString, connectionTimeoutMillis: 30_000 }), transactionOptions: { maxWait: 60_000, timeout: 120_000 } });
  const [header, ...rows] = parseCsv(readFileSync("prisma/data/foods.csv", "utf8"));
  const foods = rows.map((r) => {
    const f = Object.fromEntries(header!.map((h, i) => [h, r[i] ?? ""])) as Record<string, string>;
    return {
      id: randomUUID(), ref: f.ref!, name: f.name!, source: f.source!, category: f.category!, cuisine: f.cuisine || null, keywords: f.keywords!,
      search: `${f.name} ${f.keywords}`.toLowerCase(), kcal: f.kcal!, protein: f.protein_g!, carbs: f.carbs_g!, fat: f.fat_g!,
      perml: f.grams_per_ml || null, estimate: f.is_estimate === "yes", rank: Number(f.rank),
      portions: f.portions!.split("|").filter(Boolean).map((p, position) => {
        const at = p.lastIndexOf("=");
        return { id: randomUUID(), label: p.slice(0, at), grams: p.slice(at + 1), position };
      }),
    };
  });

  for (let i = 0; i < foods.length; i += 500) {
    const batch = JSON.stringify(foods.slice(i, i + 500));
    await db.$transaction([
      db.$executeRaw`
        INSERT INTO "FoodItem" ("id","name","category","cuisine","source","sourceRef","sourceName","isEstimate","keywords","searchText","baseQuantity","baseUnit","calories","proteinG","carbsG","fatG","gramsPerMl","rank","updatedAt")
        SELECT x.id, x.name, x.category, x.cuisine, 'REFERENCE', x.ref, x.source, x.estimate, x.keywords, x.search, 100, 'G', x.kcal, x.protein, x.carbs, x.fat, x.perml, x.rank, now()
        FROM jsonb_to_recordset(${batch}::jsonb) AS x(id text, ref text, name text, source text, category text, cuisine text, keywords text, search text, kcal numeric, protein numeric, carbs numeric, fat numeric, perml numeric, estimate boolean, rank int)
        ON CONFLICT ("source","sourceRef") DO UPDATE SET
          "name" = EXCLUDED."name", "category" = EXCLUDED."category", "cuisine" = EXCLUDED."cuisine", "sourceName" = EXCLUDED."sourceName", "isEstimate" = EXCLUDED."isEstimate",
          "keywords" = EXCLUDED."keywords", "searchText" = EXCLUDED."searchText", "calories" = EXCLUDED."calories", "proteinG" = EXCLUDED."proteinG", "carbsG" = EXCLUDED."carbsG",
          "fatG" = EXCLUDED."fatG", "gramsPerMl" = EXCLUDED."gramsPerMl", "rank" = EXCLUDED."rank", "updatedAt" = now()`,
      db.$executeRaw`
        DELETE FROM "FoodPortion" WHERE "foodItemId" IN (
          SELECT f."id" FROM "FoodItem" f JOIN jsonb_to_recordset(${batch}::jsonb) AS x(ref text) ON f."sourceRef" = x.ref AND f."source" = 'REFERENCE')`,
      db.$executeRaw`
        INSERT INTO "FoodPortion" ("id","foodItemId","label","grams","position")
        SELECT p.id, f."id", p.label, p.grams, p.position
        FROM jsonb_to_recordset(${batch}::jsonb) AS x(ref text, portions jsonb)
        JOIN "FoodItem" f ON f."sourceRef" = x.ref AND f."source" = 'REFERENCE'
        CROSS JOIN LATERAL jsonb_to_recordset(x.portions) AS p(id text, label text, grams numeric, position int)
        ON CONFLICT ("foodItemId","label") DO NOTHING`,
    ]);
    console.info(`Foods: ${Math.min(i + 500, foods.length)} of ${foods.length}`);
  }
  await db.$disconnect();
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
