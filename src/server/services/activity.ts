import "server-only";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { addDays, fromDbDate, toDbDate, todayIn, weekOf } from "@/lib/dates";
import { canComplete, flexibleWeek, isScheduled, ruleOn, type Pause, type Plan, type Rule } from "@/lib/schedule";
import type { ScheduleInput } from "@/lib/validation/routine";
import { db } from "@/server/db";
import { AppError } from "@/server/errors";
import { getProfile } from "./profile";

// Routine tasks and challenge tasks behave the same way once they have a plan and a
// set of completed dates. The dashboard, calendar and analytics all read this shape.

export type Clock = { today: string; weekStartsOn: number; timezone: string };
export async function getClock(userId: string): Promise<Clock> {
  const { timezone, weekStartsOn } = await getProfile(userId);
  return { today: todayIn(timezone), weekStartsOn, timezone };
}

const pausesSchema = z.array(z.object({ from: z.iso.date(), to: z.iso.date().nullable() }));
export const readPauses = (json: Prisma.JsonValue): Pause[] => pausesSchema.parse(json);

/** Pausing takes effect today. */
export const openPause = (pauses: Pause[], today: string): Pause[] =>
  pauses.some((p) => p.to === null) ? pauses : [...pauses, { from: today, to: null }];
/** Resuming makes today count again. A pause opened and closed on the same day vanishes. */
export const closePause = (pauses: Pause[], today: string): Pause[] =>
  pauses.map((p) => (p.to === null ? { ...p, to: addDays(today, -1) } : p)).filter((p) => p.to! >= p.from);

/** Schedule as stored: fields of the other types are always empty. */
export const toRule = (s: ScheduleInput): Rule => ({
  type: s.type,
  weekdays: s.type === "WEEKDAYS" ? s.weekdays : [],
  timesPerWeek: s.type === "FLEXIBLE_WEEKLY" ? s.timesPerWeek : null,
  monthDays: s.type === "MONTHLY" ? s.monthDays : [],
  customDates: s.type === "CUSTOM_DATES" ? s.customDates : [],
});

type TaskDates = { startsOn: Date | null; endsOn: Date | null };
/** Narrows a plan to the days on which one task was part of it. */
function forTask(plan: Plan, task: TaskDates): Plan {
  const starts = task.startsOn ? fromDbDate(task.startsOn) : plan.start;
  const ends = task.endsOn ? fromDbDate(task.endsOn) : null;
  return {
    ...plan,
    start: starts > plan.start ? starts : plan.start,
    end: ends === null ? plan.end : plan.end === null || ends < plan.end ? ends : plan.end,
  };
}

type RoutineRow = Prisma.RoutineGetPayload<{ include: { schedules: true } }>;
export const routinePlan = (r: RoutineRow, task?: TaskDates): Plan => {
  const plan: Plan = {
    start: fromDbDate(r.startDate),
    end: r.endDate ? fromDbDate(r.endDate) : null,
    pauses: readPauses(r.pauses),
    versions: r.schedules.map((s) => ({
      type: s.type,
      weekdays: s.weekdays,
      timesPerWeek: s.timesPerWeek,
      monthDays: s.monthDays,
      customDates: s.customDates.map(fromDbDate),
      from: fromDbDate(s.effectiveFrom),
    })),
  };
  return task ? forTask(plan, task) : plan;
};

type ChallengeRow = Prisma.ChallengeGetPayload<object>;
type ChallengeTaskRow = Prisma.ChallengeTaskGetPayload<object>;
/** Paused days don't use up the challenge, so they move its last day back. */
export function challengeEnd(c: ChallengeRow, today: string): string {
  const start = fromDbDate(c.startDate);
  const planned = readPauses(c.pauses).reduce((end, p) => {
    const from = p.from < start ? start : p.from; // days before the start were never part of it
    const to = p.to ?? today;
    const days = Math.round((toDbDate(to).getTime() - toDbDate(from).getTime()) / 86_400_000) + 1;
    return addDays(end, Math.max(0, days));
  }, addDays(start, c.durationDays - 1));
  const ended = c.endedOn && fromDbDate(c.endedOn);
  return ended && ended < planned ? ended : planned;
}
export const challengePlan = (c: ChallengeRow, t: ChallengeTaskRow, today: string): Plan => {
  const start = fromDbDate(c.startDate);
  const rule: Rule = { type: t.frequency, weekdays: t.weekdays, timesPerWeek: t.timesPerWeek, monthDays: [], customDates: [] };
  return forTask({ start, end: challengeEnd(c, today), pauses: readPauses(c.pauses), versions: [{ ...rule, from: start }] }, t);
};

export type Kind = "routine" | "challenge";
export type Trackable = {
  kind: Kind;
  taskId: string;
  parentId: string;
  title: string;
  /** Empty when a routine's only task has the routine's own name. */
  parentTitle: string;
  category: string | null;
  durationMinutes: number | null;
  points: number;
  plan: Plan;
  done: Set<string>;
};

export async function loadTrackables(userId: string, clock: Clock): Promise<Trackable[]> {
  const logs = { select: { date: true }, where: { userId } } as const;
  const [routines, challenges] = await Promise.all([
    db.routine.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      include: { schedules: true, tasks: { orderBy: { position: "asc" }, include: { logs: { ...logs, where: { userId, status: "COMPLETED" } } } } },
    }),
    db.challenge.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      include: { tasks: { orderBy: { position: "asc" }, include: { logs } } },
    }),
  ]);
  const dates = (list: { date: Date }[]) => new Set(list.map((l) => fromDbDate(l.date)));
  return [
    ...routines.flatMap((r) =>
      r.tasks.map((t): Trackable => ({
        kind: "routine", taskId: t.id, parentId: r.id, title: t.title, parentTitle: t.title === r.name ? "" : r.name,
        category: r.category, durationMinutes: t.durationMinutes, points: t.points, plan: routinePlan(r, t), done: dates(t.logs),
      })),
    ),
    ...challenges.flatMap((c) =>
      c.tasks.map((t): Trackable => ({
        kind: "challenge", taskId: t.id, parentId: c.id, title: t.title, parentTitle: c.title,
        category: null, durationMinutes: null, points: t.points, plan: challengePlan(c, t, clock.today), done: dates(t.logs),
      })),
    ),
  ];
}

export type AgendaItem = {
  kind: Kind;
  taskId: string;
  title: string;
  parentTitle: string;
  href: string;
  durationMinutes: number | null;
  points: number;
  done: boolean;
  /** Counts toward the day: planned, finished, or the last chance for a weekly target. */
  required: boolean;
  week: { done: number; target: number } | null;
  canToggle: boolean;
};

/** What a single day holds. */
export function agendaFor(items: Trackable[], date: string, clock: Clock): AgendaItem[] {
  return items.flatMap((t) => {
    const done = t.done.has(date);
    const flexible = ruleOn(t.plan, date)?.type === "FLEXIBLE_WEEKLY";
    if (!done && !flexible && !isScheduled(t.plan, date)) return [];
    const week = flexible ? flexibleWeek(t.plan, t.done, date, clock.today, clock.weekStartsOn) : null;
    const owed = week ? week.target - week.done : 0;
    return [{
      kind: t.kind, taskId: t.taskId, title: t.title, parentTitle: t.parentTitle,
      href: `/app/${t.kind}s/${t.parentId}`, durationMinutes: t.durationMinutes, points: t.points, done,
      required: done || !week || (date === clock.today && owed > 0 && owed >= week.openDays),
      week: week && { done: week.done, target: week.target },
      canToggle: date <= clock.today && (done || canComplete(t.plan, date)),
    }];
  });
}

export const weekRange = (clock: Clock, weeksAgo = 0) => {
  const { start, end } = weekOf(clock.today, clock.weekStartsOn);
  return { from: addDays(start, -7 * weeksAgo), to: addDays(end, -7 * weeksAgo) };
};
export const monthRange = (clock: Clock, monthsAgo = 0) => {
  const [y, m] = clock.today.split("-").map(Number) as [number, number];
  const at = (month: number, day: number) => fromDbDate(new Date(Date.UTC(y, month, day)));
  return { from: at(m - 1 - monthsAgo, 1), to: at(m - monthsAgo, 0) };
};

export async function totalPoints(userId: string) {
  const [habits, challenges] = await Promise.all([
    db.habitLog.aggregate({ where: { userId }, _sum: { pointsAwarded: true } }),
    db.challengeLog.aggregate({ where: { userId }, _sum: { pointsAwarded: true } }),
  ]);
  return (habits._sum.pointsAwarded ?? 0) + (challenges._sum.pointsAwarded ?? 0);
}

export function assertCompletable(plan: Plan, date: string, today: string) {
  if (date > today) throw new AppError("INVALID", "You can't complete a day that hasn't come yet.");
  if (!canComplete(plan, date)) throw new AppError("INVALID", "This isn't planned for that day.");
}

export type GridCell = { date: string; state: "done" | "missed" | "pending" | "planned" | "open" | "off"; canToggle: boolean; isToday: boolean };

/** Whole weeks ending with the current one, one cell per day. */
export function gridFor(plan: Plan, doneDates: Iterable<string>, clock: Clock, weeks: number): GridCell[] {
  const done = new Set(doneDates);
  const { start } = weekOf(clock.today, clock.weekStartsOn);
  return Array.from({ length: weeks * 7 }, (_, i) => {
    const date = addDays(start, i - (weeks - 1) * 7);
    const rule = ruleOn(plan, date);
    const past = date < clock.today;
    const state = done.has(date) ? "done"
      : !rule ? "off"
      : rule.type === "FLEXIBLE_WEEKLY" ? (date > clock.today ? "planned" : "open")
      : !isScheduled(plan, date) ? "off"
      : past ? "missed" : date === clock.today ? "pending" : "planned";
    return { date, state, isToday: date === clock.today, canToggle: date <= clock.today && (done.has(date) || canComplete(plan, date)) };
  });
}
