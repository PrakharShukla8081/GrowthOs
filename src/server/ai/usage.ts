import "server-only";
import { randomUUID } from "node:crypto";
import type { AIUsageKind } from "@/generated/prisma/client";
import { toDbDate } from "@/lib/dates";
import { db } from "@/server/db";
import { env } from "@/server/env";
import { AppError } from "@/server/errors";
import { rateLimit } from "@/server/rate-limit";
import { getProfile } from "@/server/services/profile";

const limitFor = (kind: AIUsageKind) => (kind === "CHAT" ? env().AI_CHAT_PER_DAY : env().AI_SCANS_PER_DAY);

export async function remainingToday(userId: string, kind: AIUsageKind, today: string) {
  const row = await db.aIUsage.findUnique({ where: { userId_date_kind: { userId, date: toDbDate(today), kind } } });
  return { limit: limitFor(kind), left: Math.max(0, limitFor(kind) - (row?.requests ?? 0)) };
}

/**
 * Checks consent and limits, counts the request, runs it, then records the tokens.
 * A request that fails is given back, so an outage doesn't use up someone's day.
 */
export async function withAiLimits<T extends { usage: { inputTokens: number; outputTokens: number } }>(userId: string, kind: AIUsageKind, today: string, run: () => Promise<T>): Promise<T> {
  if (!(await getProfile(userId)).aiAllowed) throw new AppError("FORBIDDEN", "Turn on AI features first. You can do that on the AI assistant page.");
  await rateLimit("ai", userId, 6, 60);
  const date = toDbDate(today);
  const everyone = await db.aIUsage.aggregate({ where: { date }, _sum: { requests: true } });
  if ((everyone._sum.requests ?? 0) >= env().AI_TOTAL_PER_DAY) throw new AppError("RATE_LIMITED", "The AI features have reached today's limit for everyone. Please try again tomorrow.");

  // One statement, so requests sent together can't slip past the limit.
  const limit = limitFor(kind);
  const counted = limit === 0 ? 0 : await db.$executeRaw`
    INSERT INTO "AIUsage" ("id", "userId", "date", "kind", "requests", "updatedAt")
    VALUES (${randomUUID()}, ${userId}, ${today}::date, ${kind}::"AIUsageKind", 1, now())
    ON CONFLICT ("userId", "date", "kind") DO UPDATE SET "requests" = "AIUsage"."requests" + 1, "updatedAt" = now()
      WHERE "AIUsage"."requests" < ${limit}`;
  if (counted === 0) throw new AppError("RATE_LIMITED", `You've used today's ${limit} ${kind === "CHAT" ? "messages" : "photo estimates"}. They reset at midnight.`);

  const where = { userId_date_kind: { userId, date, kind } };
  try {
    const result = await run();
    await db.aIUsage.update({ where, data: { inputTokens: { increment: result.usage.inputTokens }, outputTokens: { increment: result.usage.outputTokens } } });
    return result;
  } catch (e) {
    await db.aIUsage.update({ where, data: { requests: { decrement: 1 } } }).catch(() => undefined);
    throw e;
  }
}
