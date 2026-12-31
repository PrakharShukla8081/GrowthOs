import "server-only";
import { toDbDate } from "@/lib/dates";
import type { LogInput } from "@/lib/validation/routine";
import { db } from "@/server/db";
import { notFound } from "@/server/errors";
import { assertCompletable, challengePlan, getClock, routinePlan, type Kind } from "./activity";

/**
 * Marks a task done for one local date. Safe to repeat: the database allows one row per
 * task and date, and points are set only when that row is first created.
 */
export async function completeTask(userId: string, kind: Kind, taskId: string, date: string, details: LogInput) {
  const clock = await getClock(userId);
  const where = { taskId_date: { taskId, date: toDbDate(date) }, userId };

  if (kind === "routine") {
    const task = await db.routineTask.findUnique({ where: { id: taskId, userId }, include: { routine: { include: { schedules: true } } } });
    if (!task) throw notFound("task");
    if (!(await db.habitLog.findUnique({ where }))) {
      assertCompletable(routinePlan(task.routine, task), date, clock.today);
      await db.habitLog.createMany({
        data: [{ userId, taskId, date: toDbDate(date), pointsAwarded: task.points, durationMinutes: task.durationMinutes }],
        skipDuplicates: true,
      });
    }
    const log = Object.keys(details).length > 0 ? await db.habitLog.update({ where, data: details }) : await db.habitLog.findUnique({ where });
    return { done: true, points: log?.pointsAwarded ?? 0 };
  }

  const task = await db.challengeTask.findUnique({ where: { id: taskId, userId }, include: { challenge: true } });
  if (!task) throw notFound("task");
  if (!(await db.challengeLog.findUnique({ where }))) {
    assertCompletable(challengePlan(task.challenge, task, clock.today), date, clock.today);
    await db.challengeLog.createMany({ data: [{ userId, taskId, date: toDbDate(date), pointsAwarded: task.points }], skipDuplicates: true });
  }
  const log = await db.challengeLog.findUnique({ where });
  return { done: true, points: log?.pointsAwarded ?? 0 };
}

/** Removes the completion and its points. Undoing twice is fine. */
export async function undoTask(userId: string, kind: Kind, taskId: string, date: string) {
  const where = { userId, taskId, date: toDbDate(date) };
  const own = { where: { id: taskId, userId }, select: { id: true } };
  const task = kind === "routine" ? await db.routineTask.findUnique(own) : await db.challengeTask.findUnique(own);
  if (!task) throw notFound("task");
  await (kind === "routine" ? db.habitLog.deleteMany({ where }) : db.challengeLog.deleteMany({ where }));
  return { done: false };
}
