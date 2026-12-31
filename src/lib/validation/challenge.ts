import { z } from "zod";
import { dateString } from "./common";
import { longText, scheduleSchema, title } from "./routine";

const wholeNumber = (min: number, max: number, message: string) => z.coerce.number({ error: message }).int(message).min(min, message).max(max, message);

export const challengeTaskSchema = z.strictObject({
  id: z.string().max(64).optional(),
  title,
  schedule: scheduleSchema.refine((s) => s.type === "DAILY" || s.type === "WEEKDAYS" || s.type === "FLEXIBLE_WEEKLY", "Choose daily, weekdays or times per week"),
  points: wholeNumber(0, 1000, "Enter points from 0 to 1,000"),
});
export const challengeSchema = z.strictObject({
  title,
  description: longText.default(null),
  templateKey: z.string().max(40).nullable().default(null),
  startDate: dateString,
  durationDays: wholeNumber(1, 366, "Enter a length from 1 to 366 days"),
  tasks: z.array(challengeTaskSchema).min(1, "Add at least one task").max(20, "Add up to 20 tasks"),
});
export type ChallengeInput = z.output<typeof challengeSchema>;
