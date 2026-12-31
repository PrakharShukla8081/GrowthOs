import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { db } from "@/server/db";
import { AppError } from "@/server/errors";

/**
 * Fixed-window limiter kept in PostgreSQL, so it holds across serverless instances.
 * The upsert is one statement, so parallel requests cannot slip past the count.
 */
export async function rateLimit(name: string, subject: string, limit: number, windowSeconds: number) {
  // Hashed so that email addresses are not stored in the limiter table.
  const key = `app:${name}:${createHash("sha256").update(subject).digest("hex").slice(0, 32)}`;
  const now = Date.now();
  const cutoff = now - windowSeconds * 1000;
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("id", "key", "count", "lastRequest")
    VALUES (${randomUUID()}, ${key}, 1, ${now})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."lastRequest" < ${cutoff} THEN 1 ELSE "RateLimit"."count" + 1 END,
      "lastRequest" = CASE WHEN "RateLimit"."lastRequest" < ${cutoff} THEN ${now} ELSE "RateLimit"."lastRequest" END
    RETURNING "count"`;

  // Clear out old rows now and then instead of running a separate job.
  if (Math.random() < 0.01) {
    await db.rateLimit.deleteMany({ where: { lastRequest: { lt: now - 86_400_000 } } });
  }
  if ((rows[0]?.count ?? 0) > limit) {
    throw new AppError("RATE_LIMITED", "Too many attempts. Please wait a while and try again.");
  }
}
