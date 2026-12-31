import "server-only";
import { addDays } from "@/lib/dates";
import { unitName } from "@/lib/nutrition";
import { rate } from "@/lib/schedule";
import { db } from "@/server/db";
import { getClock, loadTrackables, monthRange, weekRange } from "./activity";
import { listChallenges } from "./challenges";
import { caloriesByDay } from "./food";
import { report } from "./overview";

type Cell = string | number | null;
/** Text that starts like a formula gets a leading apostrophe, so a spreadsheet can't run it. */
const cell = (v: Cell) => {
  if (v === null) return "";
  const s = typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};
/** The mark at the start makes Excel read Hindi and other scripts correctly. */
export const toCsv = (rows: Cell[][]) => `\uFEFF${rows.map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`;
const day = (d: Date) => d.toISOString().slice(0, 10);

export const EXPORTS = ["week", "month", "habits", "food", "weight", "workouts"] as const;
export type ExportKind = (typeof EXPORTS)[number];

async function reportRows(userId: string, period: "week" | "month"): Promise<Cell[][]> {
  const clock = await getClock(userId);
  const range = period === "week" ? weekRange(clock) : monthRange(clock);
  const before = period === "week" ? weekRange(clock, 1) : monthRange(clock, 1);
  const items = await loadTrackables(userId, clock);
  const [a, b, challenges, kcal] = await Promise.all([report(userId, items, range, clock), report(userId, items, before, clock), listChallenges(userId, clock), caloriesByDay(userId, range.from, range.to)]);
  const hours = (m: number | null) => (m === null ? null : Math.round((m / 60) * 100) / 100);
  return [
    ["GrowthOS report", period === "week" ? "Weekly" : "Monthly"],
    ["Period", `${range.from} to ${range.to}`],
    ["Compared with", `${before.from} to ${before.to}`],
    [],
    ["Measure", "This period", "Period before"],
    ["Tasks done", a.done, b.done],
    ["Tasks missed", a.missed, b.missed],
    ["Habit consistency (%)", rate(a), rate(b)],
    ["Learning (hours)", hours(a.learning), hours(b.learning)],
    ["Workouts", a.workouts, b.workouts],
    ["Average calories on logged days (kcal)", a.calories, b.calories],
    ["Weight change (kg)", a.weightChange === null ? null : Math.round(a.weightChange * 100) / 100, b.weightChange === null ? null : Math.round(b.weightChange * 100) / 100],
    ["Goals completed", a.goalsCompleted, b.goalsCompleted],
    [],
    ["Challenge", "Status", "Done (%)", "Points"],
    ...challenges.filter((c) => c.endDate >= range.from && c.startDate <= range.to).map((c): Cell[] => [c.title, c.status.toLowerCase(), c.percent, c.points]),
    [],
    ["Date", "Calories (kcal)"],
    ...[...kcal.entries()].sort(([x], [y]) => (x < y ? -1 : 1)).map(([d, v]): Cell[] => [d, v]),
  ];
}

export async function exportCsv(userId: string, kind: ExportKind): Promise<string> {
  const where = { userId };
  const orderBy = { date: "asc" } as const;
  switch (kind) {
    case "week":
    case "month":
      return toCsv(await reportRows(userId, kind));
    case "habits": {
      const [habits, challenges] = await Promise.all([
        db.habitLog.findMany({ where, orderBy, include: { task: { include: { routine: { select: { name: true, category: true } } } } } }),
        db.challengeLog.findMany({ where, orderBy, include: { task: { include: { challenge: { select: { title: true } } } } } }),
      ]);
      return toCsv([
        ["Date", "Type", "Routine or challenge", "Task", "Category", "Minutes", "Amount", "Unit", "Points", "Note"],
        ...habits.map((h): Cell[] => [day(h.date), "Routine", h.task.routine.name, h.task.title, h.task.routine.category, h.durationMinutes, h.value?.toNumber() ?? null, h.task.unit, h.pointsAwarded, h.note]),
        ...challenges.map((c): Cell[] => [day(c.date), "Challenge", c.task.challenge.title, c.task.title, null, null, null, null, c.pointsAwarded, c.note]),
      ]);
    }
    case "food":
      return toCsv([
        ["Date", "Meal", "Food", "Quantity", "Unit", "Calories (kcal)", "Protein (g)", "Carbs (g)", "Fat (g)", "Source"],
        ...(await db.foodLog.findMany({ where, orderBy: [{ date: "asc" }, { createdAt: "asc" }] })).map((f): Cell[] => [
          day(f.date), f.customMealName ?? f.meal.toLowerCase(), f.foodName, f.quantity.toNumber(), unitName(f), f.calories.toNumber(), f.proteinG?.toNumber() ?? null, f.carbsG?.toNumber() ?? null, f.fatG?.toNumber() ?? null,
          { REFERENCE: "Reference data", USER_ENTERED: "Entered by you", AI_ESTIMATE: "AI estimate" }[f.source],
        ]),
      ]);
    case "weight":
      return toCsv([["Date", "Weight (kg)", "Note"], ...(await db.weightLog.findMany({ where, orderBy })).map((w): Cell[] => [day(w.date), w.weightKg.toNumber(), w.note])]);
    case "workouts":
      return toCsv([["Date", "Activity", "Minutes", "Distance (km)", "Notes"], ...(await db.workoutLog.findMany({ where, orderBy })).map((w): Cell[] => [day(w.date), w.customName ?? w.type.toLowerCase(), w.durationMinutes, w.distanceKm?.toNumber() ?? null, w.notes])]);
  }
}

/** Everything stored about the user, except login secrets and push addresses. */
export async function exportEverything(userId: string) {
  const user = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      name: true, email: true, image: true, createdAt: true, profile: true, themePreference: true, notificationPreference: true, goals: true,
      routines: { include: { schedules: true, tasks: { include: { logs: true } } } }, challenges: { include: { tasks: { include: { logs: true } } } },
      customFoods: true, foodLogs: true, weightLogs: true, workoutLogs: true, wellnessLogs: true, noteFolders: true, notes: true, notifications: true,
      aiConversations: { include: { messages: true } }, aiUsage: true,
    },
  });
  return JSON.stringify({ exportedAt: new Date().toISOString(), ...user }, null, 2);
}

/** Calories for the chart in Analytics. */
export async function calorieTrend(userId: string, today: string, days = 30) {
  const from = addDays(today, 1 - days);
  const known = await caloriesByDay(userId, from, today);
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(from, i);
    return { date, calories: known.get(date) ?? null };
  });
}
