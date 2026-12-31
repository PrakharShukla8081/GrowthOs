import "server-only";
import { fromDbDate, toDbDate } from "@/lib/dates";
import type { CreateGoal, UpdateGoal } from "@/lib/validation/goal";
import type { GoalStatus, Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import { AppError, notFound } from "@/server/errors";
import { isMissingRow } from "@/server/prisma-errors";

// The pattern for every module: `userId` is the first argument, always comes from
// the session, and is part of the WHERE clause of every query.

const include = { _count: { select: { routines: { where: { status: { not: "ARCHIVED" } } } } } } satisfies Prisma.GoalInclude;
type GoalRow = Prisma.GoalGetPayload<{ include: typeof include }>;

function toGoal(g: GoalRow) {
  return {
    id: g.id,
    title: g.title,
    description: g.description,
    category: g.category,
    priority: g.priority,
    status: g.status,
    startDate: fromDbDate(g.startDate),
    endDate: g.endDate ? fromDbDate(g.endDate) : null,
    targetValue: g.targetValue?.toNumber() ?? null,
    currentValue: g.currentValue.toNumber(),
    unit: g.unit,
    routines: g._count.routines,
  };
}
export type Goal = ReturnType<typeof toGoal>;

export async function listGoals(userId: string, status?: GoalStatus, take = 100): Promise<Goal[]> {
  const rows = await db.goal.findMany({ where: { userId, status }, orderBy: { createdAt: "desc" }, take, include });
  return rows.map(toGoal);
}

export async function getGoal(userId: string, id: string): Promise<Goal> {
  const row = await db.goal.findUnique({ where: { id, userId }, include });
  if (!row) throw notFound("goal");
  return toGoal(row);
}

export async function createGoal(userId: string, input: CreateGoal): Promise<Goal> {
  const row = await db.goal.create({
    include,
    data: {
      ...input,
      userId,
      startDate: toDbDate(input.startDate),
      endDate: input.endDate ? toDbDate(input.endDate) : null,
    },
  });
  return toGoal(row);
}

export async function updateGoal(userId: string, id: string, input: UpdateGoal): Promise<Goal> {
  const existing = await getGoal(userId, id);
  const startDate = input.startDate ?? existing.startDate;
  const endDate = input.endDate === undefined ? existing.endDate : input.endDate;
  if (endDate && endDate < startDate) {
    throw new AppError("INVALID", "Check the highlighted fields.", {
      endDate: "The end date can't be before the start date",
    });
  }
  const completedAt =
    input.status === undefined || input.status === existing.status
      ? undefined
      : input.status === "COMPLETED"
        ? new Date()
        : input.status === "ARCHIVED"
          ? undefined // archiving keeps the completion date
          : null;
  try {
    const row = await db.goal.update({
      include,
      where: { id, userId },
      data: { ...input, startDate: toDbDate(startDate), endDate: endDate ? toDbDate(endDate) : null, completedAt },
    });
    return toGoal(row);
  } catch (e) {
    if (isMissingRow(e)) throw notFound("goal");
    throw e;
  }
}

/** Linked routines are kept and simply lose the link. */
export async function deleteGoal(userId: string, id: string) {
  try {
    await db.$transaction([
      db.routine.updateMany({ where: { goalId: id, userId }, data: { goalId: null } }),
      db.goal.delete({ where: { id, userId } }),
    ]);
  } catch (e) {
    if (isMissingRow(e)) throw notFound("goal");
    throw e;
  }
  return { id };
}
