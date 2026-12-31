import "server-only";
import { addDays, toDbDate } from "@/lib/dates";
import { dailyStreak, occurrences, rate, share, tally, type Streak } from "@/lib/schedule";
import { db } from "@/server/db";
import { agendaFor, getClock, loadTrackables, monthRange, totalPoints, weekRange, type Clock, type Trackable } from "./activity";
import { listChallenges, type Challenge } from "./challenges";
import { fitnessSummary, weightProgress } from "./fitness";
import { listGoals } from "./goals";
import { getProfile } from "./profile";

type Range = { from: string; to: string };
const within = (r: Range) => ({ gte: toDbDate(r.from), lte: toDbDate(r.to) });

const tallyIn = (items: Trackable[], range: Range, clock: Clock) =>
  tally(items.flatMap((t) => occurrences(t.plan, t.done, range, clock.today, clock.weekStartsOn)));

/** One day for the charts. Sessions owed to a weekly target don't belong to a single day. */
function dayTally(items: Trackable[], date: string, clock: Clock) {
  return tally(items.flatMap((t) => occurrences(t.plan, t.done, { from: date, to: date }, clock.today, clock.weekStartsOn)).filter((o) => !o.flexible));
}

/** Minutes recorded on completed tasks of routines in the Learning category. Null when none has ever been recorded. */
async function learningMinutes(userId: string, range: Range) {
  const where = { userId, status: "COMPLETED", durationMinutes: { gt: 0 }, task: { routine: { category: "LEARNING" } } } as const;
  const sum = await db.habitLog.aggregate({ where: { ...where, date: within(range) }, _sum: { durationMinutes: true } });
  if (sum._sum.durationMinutes) return sum._sum.durationMinutes;
  return (await db.habitLog.findFirst({ where, select: { id: true } })) ? 0 : null;
}

/** Null when no food was logged, which is different from eating nothing. */
async function calories(userId: string, range: Range) {
  const days = await db.foodLog.groupBy({ by: ["date"], where: { userId, date: within(range) }, _sum: { calories: true } });
  if (days.length === 0) return null;
  return Math.round(days.reduce((n, d) => n + (d._sum.calories?.toNumber() ?? 0), 0) / days.length);
}

export async function getDashboard(userId: string) {
  const [profile, clock] = await Promise.all([getProfile(userId), getClock(userId)]);
  const week = weekRange(clock);
  await listChallenges(userId, clock); // closes the ones that have ended
  const [items, points, goals, weight, kcal, learning, fitness, themeRow] = await Promise.all([
    loadTrackables(userId, clock),
    totalPoints(userId),
    listGoals(userId, "ACTIVE", 3),
    weightProgress(userId),
    calories(userId, { from: clock.today, to: clock.today }),
    learningMinutes(userId, week),
    fitnessSummary(userId, week),
    db.userThemePreference.findUnique({ where: { userId }, select: { id: true } }),
  ]);
  const agenda = agendaFor(items, clock.today, clock);
  const due = agenda.filter((a) => a.required);
  const done = due.filter((a) => a.done).length;
  return {
    clock,
    profile,
    agenda,
    today: { done, due: due.length, percent: due.length === 0 ? null : Math.floor((done / due.length) * 100) },
    streak: dailyStreak(items, clock.today, clock.weekStartsOn),
    points,
    week: {
      ...tallyIn(items, week, clock),
      percent: share(tallyIn(items, week, clock)),
      days: Array.from({ length: 7 }, (_, i) => {
        const date = addDays(week.from, i);
        // Today matches the list above it, including weekly sessions that can't wait.
        if (date === clock.today) return { date, done, missed: 0, open: due.length - done };
        return { date, ...dayTally(items, date, clock) };
      }),
    },
    goals,
    weight,
    calories: kcal,
    learningMinutes: learning,
    workouts: { count: fitness.workouts, minutes: fitness.minutes },
    setup: { routine: items.length > 0, goal: goals.length > 0, profile: Boolean(profile.username || profile.interests.length), theme: themeRow !== null },
  };
}

// ---- calendar

export async function getCalendar(userId: string, range: Range, selected: string, clock: Clock) {
  const [items, goals] = await Promise.all([
    loadTrackables(userId, clock),
    db.goal.findMany({
      where: { userId, status: { in: ["ACTIVE", "PAUSED", "COMPLETED"] }, OR: [{ startDate: within(range) }, { endDate: within(range) }] },
      select: { id: true, title: true, startDate: true, endDate: true },
    }),
  ]);
  const days = [];
  for (let date = range.from; date <= range.to; date = addDays(date, 1)) {
    const at = toDbDate(date).getTime();
    days.push({
      date,
      agenda: agendaFor(items, date, clock).filter((a) => date === selected || a.done || !a.week),
      goals: goals.flatMap((g) => [
        ...(g.startDate.getTime() === at ? [{ id: g.id, title: g.title, label: "Goal starts" }] : []),
        ...(g.endDate?.getTime() === at ? [{ id: g.id, title: g.title, label: "Goal ends" }] : []),
      ]),
    });
  }
  return days;
}
export type CalendarDay = Awaited<ReturnType<typeof getCalendar>>[number];

// ---- analytics

export async function report(userId: string, items: Trackable[], range: Range, clock: Clock) {
  const [learning, fitness, kcal, goalsCompleted] = await Promise.all([
    learningMinutes(userId, range),
    fitnessSummary(userId, range),
    calories(userId, range),
    db.goal.count({ where: { userId, completedAt: { gte: toDbDate(range.from), lt: toDbDate(addDays(range.to, 1)) } } }),
  ]);
  const t = tallyIn(items, range, clock);
  return { done: t.done, missed: t.missed, rate: rate(t), learning, workouts: fitness.workouts, calories: kcal, weightChange: fitness.weightChange, goalsCompleted };
}
export type Report = Awaited<ReturnType<typeof report>>;

export type Analytics = {
  streak: Streak;
  points: number;
  week: { now: Report; before: Report };
  month: { now: Report; before: Report };
  daily: { date: string; percent: number | null; done: number; due: number }[];
  weekly: { date: string; percent: number | null; done: number; missed: number }[];
  monthly: { date: string; percent: number | null; done: number; missed: number }[];
  workouts: { date: string; count: number | null }[];
  learning: { date: string; hours: number | null }[];
  weights: { date: string; weightKg: number }[];
  challenges: Challenge[];
  badges: Badge[];
};

export async function getAnalytics(userId: string): Promise<Analytics & { clock: Clock }> {
  const clock = await getClock(userId);
  const challenges = await listChallenges(userId, clock);
  const items = await loadTrackables(userId, clock);
  const weeks = Array.from({ length: 8 }, (_, i) => weekRange(clock, 7 - i));
  const months = Array.from({ length: 6 }, (_, i) => monthRange(clock, 5 - i));
  const since = { from: weeks[0]!.from, to: clock.today };
  const [thisWeek, lastWeek, thisMonth, lastMonth, points, workoutDays, learningLogs, weights, firstWorkout, firstLearning] = await Promise.all([
    report(userId, items, weekRange(clock), clock),
    report(userId, items, weekRange(clock, 1), clock),
    report(userId, items, monthRange(clock), clock),
    report(userId, items, monthRange(clock, 1), clock),
    totalPoints(userId),
    db.workoutLog.findMany({ where: { userId, date: within(since) }, select: { date: true } }),
    db.habitLog.findMany({ where: { userId, date: within(since), durationMinutes: { gt: 0 }, task: { routine: { category: "LEARNING" } } }, select: { date: true, durationMinutes: true } }),
    db.weightLog.findMany({ where: { userId, date: { gte: toDbDate(addDays(clock.today, -180)) } }, orderBy: { date: "asc" }, select: { date: true, weightKg: true } }),
    db.workoutLog.findFirst({ where: { userId }, orderBy: { date: "asc" }, select: { date: true } }),
    db.habitLog.findFirst({ where: { userId, durationMinutes: { gt: 0 }, task: { routine: { category: "LEARNING" } } }, orderBy: { date: "asc" }, select: { date: true } }),
  ]);
  const inside = (r: Range, d: Date) => d >= toDbDate(r.from) && d <= toDbDate(r.to);
  const settled = (ranges: Range[]) =>
    ranges.map((r) => {
      const t = tallyIn(items, r, clock);
      return { date: r.from, percent: rate(t), done: t.done, missed: t.missed };
    });
  const streak = dailyStreak(items, clock.today, clock.weekStartsOn);
  return {
    clock, streak, points, challenges,
    week: { now: thisWeek, before: lastWeek },
    month: { now: thisMonth, before: lastMonth },
    daily: Array.from({ length: 30 }, (_, i) => {
      const date = addDays(clock.today, i - 29);
      const t = dayTally(items, date, clock);
      return { date, percent: share(t), done: t.done, due: t.done + t.missed + t.open };
    }),
    weekly: settled(weeks),
    monthly: settled(months),
    // A week before the first ever entry is unknown, not zero.
    workouts: weeks.map((w) => ({ date: w.from, count: firstWorkout && toDbDate(w.to) >= firstWorkout.date ? workoutDays.filter((x) => inside(w, x.date)).length : null })),
    learning: weeks.map((w) => ({
      date: w.from,
      hours: firstLearning && toDbDate(w.to) >= firstLearning.date
        ? Math.round((learningLogs.filter((l) => inside(w, l.date)).reduce((n, l) => n + l.durationMinutes!, 0) / 60) * 10) / 10
        : null,
    })),
    weights: weights.map((w) => ({ date: w.date.toISOString().slice(0, 10), weightKg: w.weightKg.toNumber() })),
    badges: await getBadges(userId, streak, points, challenges),
  };
}

// ---- achievements

export type Badge = { title: string; text: string; value: number; goal: number };

/** Worked out from the records themselves, so a badge can never disagree with the history. */
export async function getBadges(userId: string, streak: Streak, points: number, challenges: Challenge[]): Promise<Badge[]> {
  const [habits, challengeLogs, workouts] = await Promise.all([
    db.habitLog.count({ where: { userId, status: "COMPLETED" } }),
    db.challengeLog.count({ where: { userId } }),
    db.workoutLog.count({ where: { userId } }),
  ]);
  const done = habits + challengeLogs;
  const strong = challenges.filter((c) => c.finished && c.percent >= 80).length;
  return [
    { title: "First step", text: "Complete 1 task", value: done, goal: 1 },
    { title: "Steady week", text: "Reach a 7 day streak", value: streak.best, goal: 7 },
    { title: "Full month", text: "Reach a 30 day streak", value: streak.best, goal: 30 },
    { title: "Fifty down", text: "Complete 50 tasks", value: done, goal: 50 },
    { title: "Five hundred", text: "Earn 500 points", value: points, goal: 500 },
    { title: "Finisher", text: "Finish a challenge with 80% done", value: strong, goal: 1 },
    { title: "On the move", text: "Log 10 workouts", value: workouts, goal: 10 },
    { title: "Two hundred", text: "Complete 200 tasks", value: done, goal: 200 },
  ];
}
export async function getAchievements(userId: string, clock: Clock, challenges: Challenge[]) {
  const [items, points] = await Promise.all([loadTrackables(userId, clock), totalPoints(userId)]);
  return { points, badges: await getBadges(userId, dailyStreak(items, clock.today, clock.weekStartsOn), points, challenges) };
}
