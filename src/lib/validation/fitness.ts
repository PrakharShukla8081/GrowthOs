import { z } from "zod";
import { dateString, emptyToNull, optionalNumber } from "./common";

export const WORKOUT_TYPES = { GYM: "Gym", RUNNING: "Running", WALKING: "Walking", CUSTOM: "Other" } as const;
const note = z.preprocess(emptyToNull, z.string().trim().max(500, "Use 500 characters or fewer").nullable()).default(null);

export const weightKg = z.coerce.number({ error: "Enter a weight from 20 to 500 kg" }).min(20, "Enter a weight from 20 to 500 kg").max(500, "Enter a weight from 20 to 500 kg");
export const weightSchema = z.strictObject({ date: dateString, weightKg, note });

export const workoutSchema = z
  .strictObject({
    date: dateString,
    type: z.enum(Object.keys(WORKOUT_TYPES) as [keyof typeof WORKOUT_TYPES]),
    customName: z.preprocess(emptyToNull, z.string().trim().max(60, "Use 60 characters or fewer").nullable()).default(null),
    durationMinutes: z.coerce.number({ error: "Enter minutes from 1 to 1,440" }).int("Enter whole minutes").min(1, "Enter minutes from 1 to 1,440").max(1440, "Enter minutes from 1 to 1,440"),
    distanceKm: optionalNumber(0, 1000, "Enter a distance from 0 to 1,000 km").default(null),
    notes: note,
  })
  .refine((w) => w.type !== "CUSTOM" || w.customName, { path: ["customName"], message: "Name the activity" })
  .transform((w) => (w.type === "CUSTOM" ? w : { ...w, customName: null }));

export const wellnessSchema = z.strictObject({
  date: dateString,
  waterMl: z.preprocess(emptyToNull, z.coerce.number({ error: "Enter whole ml" }).int("Enter whole ml").min(0, "Enter 0 or more").max(20_000, "Enter 20,000 ml or less").nullable()),
  sleepHours: optionalNumber(0, 24, "Enter hours from 0 to 24"),
  proteinG: optionalNumber(0, 1000, "Enter grams from 0 to 1,000"),
  note,
});
export const addWaterSchema = z.strictObject({ addMl: z.number().int().min(50).max(2000) });

export type WeightInput = z.output<typeof weightSchema>;
export type WorkoutInput = z.output<typeof workoutSchema>;
export type WellnessInput = z.output<typeof wellnessSchema>;
