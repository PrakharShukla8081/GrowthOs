import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { addDays, fromDbDate, toDbDate } from "@/lib/dates";
import type { WellnessInput, WeightInput, WorkoutInput } from "@/lib/validation/fitness";
import { db } from "@/server/db";
import { AppError, notFound } from "@/server/errors";
import { isMissingRow, isUniqueViolation, upsertSafely } from "@/server/prisma-errors";
import { getClock, monthRange, weekRange, type Clock } from "./activity";

type Range = { from: string; to: string };
const within = (r: Range) => ({ gte: toDbDate(r.from), lte: toDbDate(r.to) });

async function notFuture(userId: string, date: string) {
  if (date > (await getClock(userId)).today) throw new AppError("INVALID", "Check the highlighted fields.", { date: "This date hasn't come yet" });
}
async function owned<T>(what: string, run: () => Promise<T>) {
  try {
    return await run();
  } catch (e) {
    if (isMissingRow(e)) throw notFound(what);
    throw e;
  }
}

// ---- weight: one entry per day

const toWeight = (w: Prisma.WeightLogGetPayload<object>) => ({ id: w.id, date: fromDbDate(w.date), weightKg: w.weightKg.toNumber(), note: w.note });
export type Weight = ReturnType<typeof toWeight>;

/** Newest first. */
export const listWeights = async (userId: string, take = 365) =>
  (await db.weightLog.findMany({ where: { userId }, orderBy: { date: "desc" }, take })).map(toWeight);

/** Logging the same day again replaces that day's entry. */
export async function saveWeight(userId: string, { date, ...data }: WeightInput) {
  await notFuture(userId, date);
  return toWeight(
    await upsertSafely(() =>
      db.weightLog.upsert({ where: { userId_date: { userId, date: toDbDate(date) } }, update: data, create: { userId, date: toDbDate(date), ...data } }),
    ),
  );
}
export async function updateWeight(userId: string, id: string, { date, ...data }: WeightInput) {
  await notFuture(userId, date);
  try {
    return await owned("entry", async () => toWeight(await db.weightLog.update({ where: { id, userId }, data: { ...data, date: toDbDate(date) } })));
  } catch (e) {
    if (isUniqueViolation(e)) throw new AppError("CONFLICT", "Check the highlighted fields.", { date: "That day already has an entry" });
    throw e;
  }
}
export const deleteWeight = (userId: string, id: string) => owned("entry", async () => ({ id: (await db.weightLog.delete({ where: { id, userId } })).id }));

export async function weightProgress(userId: string) {
  const [first, latest] = await Promise.all(
    (["asc", "desc"] as const).map((date) => db.weightLog.findFirst({ where: { userId }, orderBy: { date } })),
  );
  return latest && first ? { latest: toWeight(latest), first: toWeight(first) } : null;
}

// ---- workouts

const toWorkout = (w: Prisma.WorkoutLogGetPayload<object>) => ({
  id: w.id, date: fromDbDate(w.date), type: w.type, customName: w.customName, durationMinutes: w.durationMinutes, distanceKm: w.distanceKm?.toNumber() ?? null, notes: w.notes,
});
export type Workout = ReturnType<typeof toWorkout>;

export const listWorkouts = async (userId: string, take = 50) =>
  (await db.workoutLog.findMany({ where: { userId }, orderBy: [{ date: "desc" }, { createdAt: "desc" }], take })).map(toWorkout);
export async function createWorkout(userId: string, { date, ...data }: WorkoutInput) {
  await notFuture(userId, date);
  return toWorkout(await db.workoutLog.create({ data: { userId, date: toDbDate(date), ...data } }));
}
export async function updateWorkout(userId: string, id: string, { date, ...data }: WorkoutInput) {
  await notFuture(userId, date);
  return owned("workout", async () => toWorkout(await db.workoutLog.update({ where: { id, userId }, data: { ...data, date: toDbDate(date) } })));
}
export const deleteWorkout = (userId: string, id: string) => owned("workout", async () => ({ id: (await db.workoutLog.delete({ where: { id, userId } })).id }));

// ---- water, sleep and protein: one row per day

const toWellness = (w: Prisma.WellnessLogGetPayload<object>) => ({
  date: fromDbDate(w.date), waterMl: w.waterMl, sleepHours: w.sleepMinutes === null ? null : Math.round((w.sleepMinutes / 60) * 100) / 100, proteinG: w.proteinG?.toNumber() ?? null, note: w.note,
});
export type Wellness = ReturnType<typeof toWellness>;

export const listWellness = async (userId: string, range: Range) =>
  (await db.wellnessLog.findMany({ where: { userId, date: within(range) }, orderBy: { date: "desc" } })).map(toWellness);

/** Saves the whole day. Clearing every field removes the day. */
export async function saveWellness(userId: string, { date, sleepHours, ...rest }: WellnessInput) {
  await notFuture(userId, date);
  const at = toDbDate(date);
  const data = { ...rest, sleepMinutes: sleepHours === null ? null : Math.round(sleepHours * 60) };
  if (Object.values(data).every((v) => v === null)) {
    await db.wellnessLog.deleteMany({ where: { userId, date: at } });
    return null;
  }
  return toWellness(
    await upsertSafely(() => db.wellnessLog.upsert({ where: { userId_date: { userId, date: at } }, update: data, create: { userId, date: at, ...data } })),
  );
}

/** One statement, so quick taps add up instead of overwriting each other. */
export async function addWater(userId: string, addMl: number) {
  const { today } = await getClock(userId);
  const rows = await db.$queryRaw<{ waterMl: number }[]>`
    INSERT INTO "WellnessLog" ("id", "userId", "date", "waterMl", "updatedAt")
    VALUES (gen_random_uuid()::text, ${userId}, ${today}::date, ${addMl}, now())
    ON CONFLICT ("userId", "date") DO UPDATE
      SET "waterMl" = LEAST(COALESCE("WellnessLog"."waterMl", 0) + EXCLUDED."waterMl", 20000), "updatedAt" = now()
    RETURNING "waterMl"`;
  return { waterMl: rows[0]?.waterMl ?? addMl };
}

// ---- summaries

const average = (values: (number | null)[]) => {
  const known = values.filter((v) => v !== null);
  return known.length === 0 ? null : known.reduce((a, b) => a + b, 0) / known.length;
};

/** Averages use only the days that were logged. */
export async function fitnessSummary(userId: string, range: Range) {
  const [workouts, wellness, weights, before] = await Promise.all([
    db.workoutLog.findMany({ where: { userId, date: within(range) } }),
    listWellness(userId, range),
    db.weightLog.findMany({ where: { userId, date: within(range) }, orderBy: { date: "asc" } }),
    db.weightLog.findFirst({ where: { userId, date: { lt: toDbDate(range.from) } }, orderBy: { date: "desc" } }),
  ]);
  const from = before ?? weights[0];
  const to = weights.at(-1);
  return {
    workouts: workouts.length,
    minutes: workouts.reduce((n, w) => n + w.durationMinutes, 0),
    distanceKm: workouts.reduce((n, w) => n + (w.distanceKm?.toNumber() ?? 0), 0),
    byType: (["GYM", "RUNNING", "WALKING", "CUSTOM"] as const).map((type) => ({ type, count: workouts.filter((w) => w.type === type).length })),
    waterMl: average(wellness.map((w) => w.waterMl)),
    sleepHours: average(wellness.map((w) => w.sleepHours)),
    proteinG: average(wellness.map((w) => w.proteinG)),
    /** From the last entry before the period, or its first entry, to its last entry. */
    weightChange: from && to && from.id !== to.id ? to.weightKg.toNumber() - from.weightKg.toNumber() : null,
  };
}
export type FitnessSummary = Awaited<ReturnType<typeof fitnessSummary>>;

export async function getFitness(userId: string, clock: Clock) {
  const [weights, workouts, wellness, week, month] = await Promise.all([
    listWeights(userId),
    listWorkouts(userId),
    listWellness(userId, { from: addDays(clock.today, -13), to: clock.today }),
    fitnessSummary(userId, weekRange(clock)),
    fitnessSummary(userId, monthRange(clock)),
  ]);
  return { weights, workouts, wellness, week, month };
}
