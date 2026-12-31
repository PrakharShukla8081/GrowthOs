import { z } from "zod";
import { nameSchema } from "./auth";
import { dateString, emptyToNull, isTimezone, optionalNumber } from "./common";

export const LANGUAGES = { en: "English", hi: "Hindi" } as const;
export const TONES = { FRIENDLY: "Friendly", FUNNY: "Funny", MOTIVATIONAL: "Motivational", STRICT: "Strict" } as const;

export const FITNESS_PREFERENCES = ["Gym", "Home workouts", "Running", "Walking", "Yoga", "Cycling", "Swimming", "Sports"] as const;

export const profileSchema = z.strictObject({
  name: nameSchema,
  username: z.preprocess(
    emptyToNull,
    z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9_]{3,30}$/, "Use 3 to 30 letters, numbers or underscores")
      .nullable(),
  ),
  dateOfBirth: z.preprocess(
    emptyToNull,
    dateString
      .refine((d) => d >= "1900-01-01" && d <= new Date().toISOString().slice(0, 10), "Enter a date in the past")
      .nullable(),
  ),
  heightCm: optionalNumber(50, 280, "Enter a height from 50 to 280 cm"),
  /** Saved as today's entry in the weight history. Empty means no change. */
  currentWeightKg: optionalNumber(20, 500, "Enter a weight from 20 to 500 kg").default(null),
  targetWeightKg: optionalNumber(20, 500, "Enter a weight from 20 to 500 kg"),
  fitnessPreferences: z.array(z.enum(FITNESS_PREFERENCES)).max(FITNESS_PREFERENCES.length).default([]),
  dailyCalorieTarget: z.preprocess(
    emptyToNull,
    z.coerce
      .number({ error: "Enter a whole number" })
      .int("Enter a whole number")
      .min(1000, "Enter a target from 1,000 to 10,000 kcal")
      .max(10000, "Enter a target from 1,000 to 10,000 kcal")
      .nullable(),
  ),
  interests: z.array(z.string().trim().min(1).max(30, "Keep each interest under 30 characters")).max(15, "Add up to 15 interests"),
});

export const regionSchema = z
  .strictObject({
    timezone: z.string().max(64).refine(isTimezone, "Choose a valid time zone"),
    weekStartsOn: z.coerce.number().int().min(1).max(7),
    language: z.enum(Object.keys(LANGUAGES) as [keyof typeof LANGUAGES]),
  })
  .partial();

const minute = z.number().int().min(0).max(1439).nullable();
export const notificationSchema = z
  .strictObject({
    enabled: z.boolean(),
    tone: z.enum(Object.keys(TONES) as [keyof typeof TONES]),
    upcomingTask: z.boolean(),
    missedTask: z.boolean(),
    dailySummary: z.boolean(),
    weeklySummary: z.boolean(),
    challenge: z.boolean(),
    quietStartMinute: minute,
    quietEndMinute: minute,
    summaryMinute: z.number({ error: "Choose a time" }).int().min(0).max(1439),
  })
  .refine((v) => (v.quietStartMinute === null) === (v.quietEndMinute === null), {
    path: ["quietEndMinute"],
    message: "Set both a start and an end time, or neither",
  });

export type ProfileInput = z.output<typeof profileSchema>;
export type RegionInput = z.output<typeof regionSchema>;
export type NotificationInput = z.output<typeof notificationSchema>;
