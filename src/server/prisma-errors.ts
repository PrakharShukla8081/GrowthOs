import "server-only";
import { Prisma } from "@/generated/prisma/client";

const hasCode = (e: unknown, code: string) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === code;

export const isUniqueViolation = (e: unknown) => hasCode(e, "P2002");
/** update/delete matched no row: wrong id, or a row owned by someone else. */
export const isMissingRow = (e: unknown) => hasCode(e, "P2025");

/**
 * Two requests can both try to create the same missing row. The second one fails with a
 * unique violation, and by then the row exists, so running the upsert again updates it.
 */
export async function upsertSafely<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (e) {
    if (isUniqueViolation(e)) return run();
    throw e;
  }
}
