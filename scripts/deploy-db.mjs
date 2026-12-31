/**
 * Creates or updates the tables without Prisma's own migration engine. Use it when
 * "npm run db:deploy" says P1001 although the database is running.
 * It applies the same files and keeps the same records, so both commands can be mixed.
 */
import "dotenv/config";
import { createHash, randomUUID } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import net from "node:net";
import pg from "pg";

// Far-away databases need longer than Node's default quarter of a second per address.
net.setDefaultAutoSelectFamilyAttemptTimeout(10_000);

const DIR = "prisma/migrations";
const urls = [["DIRECT_URL", process.env.DIRECT_URL], ["DATABASE_URL", process.env.DATABASE_URL]].filter(([, u]) => u);
if (urls.length === 0) {
  console.error("DIRECT_URL and DATABASE_URL are both empty in .env.");
  process.exit(1);
}

async function connect() {
  for (const [name, connectionString] of urls) {
    for (let attempt = 1; attempt <= 3; attempt++) {
      let db;
      try {
        db = new pg.Client({ connectionString, connectionTimeoutMillis: 30_000 });
        db.on("error", () => undefined);
        await db.connect();
        console.info(`Connected with ${name}.`);
        return db;
      } catch (e) {
        // Only the code and a short message are shown, never the address with its password.
        const reasons = (e.errors ?? [e]).map((x) => x.code ?? x.message);
        console.info(`${name}, attempt ${attempt}: ${reasons.join(", ")}`);
        await db?.end().catch(() => undefined);
        if (e.code === "28P01") break; // wrong password: trying again won't help
        await new Promise((r) => setTimeout(r, 2000));
      }
    }
  }
  console.error("\nCould not connect. Copy the lines above when you ask for help. They contain no password.");
  process.exit(1);
}

const db = await connect();
try {
  await db.query(`CREATE TABLE IF NOT EXISTS "_prisma_migrations" (
    "id" VARCHAR(36) PRIMARY KEY NOT NULL, "checksum" VARCHAR(64) NOT NULL, "finished_at" TIMESTAMPTZ, "migration_name" VARCHAR(255) NOT NULL,
    "logs" TEXT, "rolled_back_at" TIMESTAMPTZ, "started_at" TIMESTAMPTZ NOT NULL DEFAULT now(), "applied_steps_count" INTEGER NOT NULL DEFAULT 0)`);
  const names = readdirSync(DIR, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
  let applied = 0;
  for (const name of names) {
    const sql = readFileSync(`${DIR}/${name}/migration.sql`);
    // Each migration is all or nothing.
    await db.query("BEGIN");
    try {
      await db.query("SELECT pg_advisory_xact_lock(72707369)");
      const { rows } = await db.query('SELECT "finished_at" FROM "_prisma_migrations" WHERE "migration_name" = $1 AND "rolled_back_at" IS NULL', [name]);
      if (rows.some((r) => r.finished_at === null)) throw new Error(`${name} was started earlier and never finished. Ask for help before trying again.`);
      if (rows.length === 0) {
        await db.query(sql.toString("utf8"));
        await db.query('INSERT INTO "_prisma_migrations" ("id","checksum","finished_at","migration_name","applied_steps_count") VALUES ($1,$2,now(),$3,1)', [randomUUID(), createHash("sha256").update(sql).digest("hex"), name]);
        applied++;
        console.info(`Applied ${name}`);
      }
      await db.query("COMMIT");
    } catch (e) {
      await db.query("ROLLBACK").catch(() => undefined);
      throw e;
    }
  }
  console.info(applied === 0 ? "The tables are already up to date." : `Done. ${applied} migrations applied.`);
} catch (e) {
  console.error(`Stopped: ${e.message}`);
  process.exitCode = 1;
} finally {
  await db.end();
}
