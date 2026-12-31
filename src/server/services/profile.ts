import "server-only";
import { fromDbDate, toDbDate, todayIn } from "@/lib/dates";
import type { Accent, Mode, Theme } from "@/lib/theme";
import type { NotificationInput, ProfileInput, RegionInput } from "@/lib/validation/profile";
import { db } from "@/server/db";
import { AppError } from "@/server/errors";
import { isUniqueViolation, upsertSafely } from "@/server/prisma-errors";

/** Creates the row on first read, so every account has one. */
export async function getProfile(userId: string) {
  const p = await upsertSafely(() => db.userProfile.upsert({ where: { userId }, update: {}, create: { userId } }));
  return {
    username: p.username,
    dateOfBirth: p.dateOfBirth ? fromDbDate(p.dateOfBirth) : null,
    heightCm: p.heightCm?.toNumber() ?? null,
    targetWeightKg: p.targetWeightKg?.toNumber() ?? null,
    dailyCalorieTarget: p.dailyCalorieTarget,
    interests: p.interests,
    fitnessPreferences: p.fitnessPreferences,
    language: p.language,
    timezone: p.timezone,
    weekStartsOn: p.weekStartsOn,
    aiAllowed: p.aiConsentAt !== null,
  };
}
export type Profile = Awaited<ReturnType<typeof getProfile>>;

export async function updateProfile(userId: string, input: ProfileInput) {
  const { name, dateOfBirth, currentWeightKg, ...rest } = input;
  const data = { ...rest, dateOfBirth: dateOfBirth ? toDbDate(dateOfBirth) : null };
  await getProfile(userId); // makes sure the row exists
  try {
    await db.$transaction([
      db.user.update({ where: { id: userId }, data: { name } }),
      db.userProfile.update({ where: { userId }, data }),
    ]);
    if (currentWeightKg !== null) {
      const latest = await db.weightLog.findFirst({ where: { userId }, orderBy: { date: "desc" } });
      if (latest?.weightKg.toNumber() !== currentWeightKg) {
        const { timezone } = await getProfile(userId);
        const date = toDbDate(todayIn(timezone));
        await upsertSafely(() => db.weightLog.upsert({ where: { userId_date: { userId, date } }, update: { weightKg: currentWeightKg }, create: { userId, date, weightKg: currentWeightKg } }));
      }
    }
  } catch (e) {
    if (isUniqueViolation(e)) {
      throw new AppError("CONFLICT", "Check the highlighted fields.", { username: "That username is taken" });
    }
    throw e;
  }
  return getProfile(userId);
}

export async function updateRegion(userId: string, input: RegionInput) {
  await upsertSafely(() => db.userProfile.upsert({ where: { userId }, update: input, create: { userId, ...input } }));
  return getProfile(userId);
}

/** Turning AI off stops any further data being sent. Conversations stay until deleted. */
export async function setAiConsent(userId: string, allowed: boolean) {
  await getProfile(userId);
  await db.userProfile.update({ where: { userId }, data: { aiConsentAt: allowed ? new Date() : null } });
  return { allowed };
}

/** Null until the user has a saved choice. */
export async function getTheme(userId: string): Promise<Theme | null> {
  const t = await db.userThemePreference.findUnique({ where: { userId } });
  return t && { mode: t.mode.toLowerCase() as Mode, accent: t.accent.toLowerCase() as Accent };
}

export async function saveTheme(userId: string, theme: Theme) {
  const data = {
    mode: theme.mode.toUpperCase() as Uppercase<Mode>,
    accent: theme.accent.toUpperCase() as Uppercase<Accent>,
  };
  await upsertSafely(() => db.userThemePreference.upsert({ where: { userId }, update: data, create: { userId, ...data } }));
  return theme;
}

export async function getNotificationPreference(userId: string): Promise<NotificationInput> {
  return upsertSafely(() => db.notificationPreference.upsert({
    where: { userId },
    update: {},
    create: { userId },
    select: {
      enabled: true,
      tone: true,
      upcomingTask: true,
      missedTask: true,
      dailySummary: true,
      weeklySummary: true,
      challenge: true,
      quietStartMinute: true,
      quietEndMinute: true,
      summaryMinute: true,
    },
  }));
}

export async function saveNotificationPreference(userId: string, input: NotificationInput) {
  await upsertSafely(() => db.notificationPreference.upsert({ where: { userId }, update: input, create: { userId, ...input } }));
  return input;
}
