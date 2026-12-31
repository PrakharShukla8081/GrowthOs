import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { addDays, fromDbDate, toDbDate } from "@/lib/dates";
import { describeRule, occurrences, ruleOf, ruleOn, routineStreak, tally, type Rule } from "@/lib/schedule";
import type { Lifecycle, QuickTask, RoutineInput } from "@/lib/validation/routine";
import { db } from "@/server/db";
import { AppError, notFound } from "@/server/errors";
import { isMissingRow } from "@/server/prisma-errors";
import { closePause, getClock, openPause, readPauses, routinePlan, toRule, weekRange, type Clock } from "./activity";

const include = {
  schedules: { orderBy: { effectiveFrom: "asc" } },
  goal: { select: { id: true, title: true } },
  tasks: {
    orderBy: { position: "asc" },
    include: { logs: { where: { status: "COMPLETED" }, orderBy: { date: "desc" } } },
  },
} satisfies Prisma.RoutineInclude;
type Row = Prisma.RoutineGetPayload<{ include: typeof include }>;

const ruleRow = (rule: Rule) => ({ ...rule, customDates: rule.customDates.map(toDbDate) });
const sameRule = (a: Rule, b: Rule) =>
  a.type === b.type && a.timesPerWeek === b.timesPerWeek &&
  [a.weekdays, a.monthDays, a.customDates].join("|") === [b.weekdays, b.monthDays, b.customDates].join("|");

function toRoutine(r: Row, clock: Clock) {
  const plan = routinePlan(r);
  const rule = ruleOf(plan.versions.at(-1)!);
  const tracked = r.tasks.map((t) => ({ row: t, plan: routinePlan(r, t), done: new Set(t.logs.map((l) => fromDbDate(l.date))) }));
  const range = (from: string, to: string) =>
    tally(tracked.flatMap((t) => occurrences(t.plan, t.done, { from, to }, clock.today, clock.weekStartsOn)));
  const week = weekRange(clock);
  return {
    id: r.id,
    name: r.name,
    description: r.description,
    category: r.category,
    status: r.status,
    startDate: plan.start,
    endDate: plan.end,
    goal: r.goal,
    reminderMinute: r.reminderOn ? r.reminderMinute : null,
    rule,
    summary: describeRule(rule),
    oneTime: rule.type === "CUSTOM_DATES" && rule.customDates.length === 1 && plan.start === plan.end,
    runningToday: ruleOn(plan, clock.today) !== null,
    week: range(week.from, week.to),
    last30: range(addDays(clock.today, -29), clock.today),
    streak: routineStreak(tracked.filter((t) => !t.row.endsOn), clock.today, clock.weekStartsOn),
    tasks: tracked.map(({ row: t, plan: taskPlan, done }) => ({
      id: t.id,
      title: t.title,
      durationMinutes: t.durationMinutes,
      targetValue: t.targetValue?.toNumber() ?? null,
      unit: t.unit,
      retired: t.endsOn !== null,
      plan: taskPlan,
      done: [...done],
      logs: t.logs.slice(0, 60).map((l) => ({
        date: fromDbDate(l.date),
        durationMinutes: l.durationMinutes,
        value: l.value?.toNumber() ?? null,
        note: l.note,
        points: l.pointsAwarded,
      })),
    })),
  };
}
export type Routine = ReturnType<typeof toRoutine>;

export async function listRoutines(userId: string, clock: Clock): Promise<Routine[]> {
  const rows = await db.routine.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, include });
  return rows.map((r) => toRoutine(r, clock));
}

export async function getRoutine(userId: string, id: string, clock?: Clock): Promise<Routine> {
  const row = await db.routine.findUnique({ where: { id, userId }, include });
  if (!row) throw notFound("routine");
  return toRoutine(row, clock ?? (await getClock(userId)));
}

async function assertGoal(userId: string, goalId: string | null) {
  if (goalId && !(await db.goal.findUnique({ where: { id: goalId, userId }, select: { id: true } }))) throw notFound("goal");
}

const routineFields = (input: RoutineInput) => ({
  name: input.name,
  description: input.description,
  category: input.category,
  goalId: input.goalId,
  startDate: toDbDate(input.startDate),
  endDate: input.endDate ? toDbDate(input.endDate) : null,
  reminderOn: input.reminderMinute !== null,
  reminderMinute: input.reminderMinute,
});

export async function createRoutine(userId: string, input: RoutineInput) {
  await assertGoal(userId, input.goalId);
  return db.$transaction((tx) => insertRoutine(tx, userId, input));
}

/** Runs inside a transaction. The caller has already checked who owns the goal. */
export async function insertRoutine(tx: Prisma.TransactionClient, userId: string, input: RoutineInput) {
    const routine = await tx.routine.create({ data: { userId, ...routineFields(input) } });
    await tx.routineSchedule.create({
      data: { routineId: routine.id, ...ruleRow(toRule(input.schedule)), effectiveFrom: toDbDate(input.startDate) },
    });
    await tx.routineTask.createMany({
      data: input.tasks.map(({ title, durationMinutes, targetValue, unit }, position) => ({
        title, durationMinutes, targetValue, unit, position, userId, routineId: routine.id,
      })),
    });
    return { id: routine.id };
}

/** A single task for one day is stored as a routine with one date. */
export async function createQuickTask(userId: string, input: QuickTask) {
  const date = input.date ?? (await getClock(userId)).today;
  return createRoutine(userId, {
    name: input.title, description: null, category: input.category, startDate: date, endDate: date, goalId: null, reminderMinute: null,
    schedule: { type: "CUSTOM_DATES", customDates: [date] },
    tasks: [{ title: input.title, durationMinutes: input.durationMinutes, targetValue: null, unit: null }],
  });
}

/**
 * Changes apply from today. Days that have passed keep the schedule and tasks they had,
 * so editing a routine can't create missed days in the past.
 */
export async function updateRoutine(userId: string, id: string, input: RoutineInput) {
  const clock = await getClock(userId);
  await assertGoal(userId, input.goalId);
  await db.$transaction(async (tx) => {
    const row = await tx.routine.findUnique({
      where: { id, userId },
      include: { schedules: { orderBy: { effectiveFrom: "asc" } }, tasks: { include: { _count: { select: { logs: true } } } } },
    });
    if (!row) throw notFound("routine");
    const today = toDbDate(clock.today);
    const plan = routinePlan(row);
    const started = plan.start <= clock.today;

    await tx.routine.update({ where: { id, userId }, data: routineFields(input) });

    const rule = toRule(input.schedule);
    if (!sameRule(rule, plan.versions.at(-1)!)) {
      await tx.routineSchedule.deleteMany({ where: { routineId: id, effectiveFrom: started ? { gte: today } : undefined } });
      await tx.routineSchedule.create({ data: { routineId: id, ...ruleRow(rule), effectiveFrom: today } });
    }

    const kept = new Set(input.tasks.flatMap((t) => t.id ?? []));
    const known = new Set(row.tasks.map((t) => t.id));
    if ([...kept].some((k) => !known.has(k))) throw notFound("task");
    for (const t of row.tasks) {
      if (kept.has(t.id) || t.endsOn) continue;
      if (t._count.logs === 0) await tx.routineTask.delete({ where: { id: t.id, userId } });
      else await tx.routineTask.update({ where: { id: t.id, userId }, data: { endsOn: toDbDate(addDays(clock.today, -1)) } });
    }
    for (const [position, { id: taskId, ...task }] of input.tasks.entries()) {
      if (taskId) await tx.routineTask.update({ where: { id: taskId, userId }, data: { ...task, position } });
      else await tx.routineTask.create({ data: { ...task, position, routineId: id, userId, startsOn: started ? today : null } });
    }
  });
  return { id };
}

export async function changeRoutineStatus(userId: string, id: string, action: Lifecycle) {
  const { today } = await getClock(userId);
  const row = await db.routine.findUnique({ where: { id, userId } });
  if (!row) throw notFound("routine");
  const next = action === "pause" ? "PAUSED" : action === "archive" ? "ARCHIVED" : "ACTIVE";
  const allowed = action === "pause" ? row.status === "ACTIVE" : action === "resume" ? row.status === "PAUSED" : action === "archive" ? row.status !== "ARCHIVED" : action === "restore" ? row.status === "ARCHIVED" : false;
  if (row.status === next) return { id, status: next }; // a repeated click
  if (!allowed) throw new AppError("INVALID", "That isn't possible for this routine right now. Refresh the page.");
  const pauses = readPauses(row.pauses);
  await db.routine.update({
    where: { id, userId, status: row.status },
    data: { status: next, pauses: next === "ACTIVE" ? closePause(pauses, today) : openPause(pauses, today) },
  }).catch((e: unknown) => {
    if (isMissingRow(e)) throw new AppError("CONFLICT", "This routine was just changed somewhere else. Refresh the page.");
    throw e;
  });
  return { id, status: next };
}

export async function deleteRoutine(userId: string, id: string) {
  try {
    await db.routine.delete({ where: { id, userId } });
  } catch (e) {
    if (isMissingRow(e)) throw notFound("routine");
    throw e;
  }
  return { id };
}
