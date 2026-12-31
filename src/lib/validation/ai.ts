import { z } from "zod";
import { category, minutes, scheduleSchema, title } from "./routine";

export const chatSchema = z.strictObject({
  conversationId: z.string().max(64).nullable().default(null),
  message: z.string().trim().min(1, "Write a message").max(2000, "Use 2,000 characters or fewer"),
});

/** One suggested routine. The user can edit all of it before anything is created. */
export const suggestedRoutineSchema = z.strictObject({
  name: title,
  category,
  schedule: scheduleSchema,
  durationMinutes: minutes,
  reminderMinute: z.number().int().min(0).max(1439).nullable(),
  goalId: z.string().max(64).nullable(),
});
export type SuggestedRoutine = z.output<typeof suggestedRoutineSchema>;
export type Proposal = { title: string; routines: (SuggestedRoutine & { reason: string })[] };
export const confirmProposalSchema = z.strictObject({ routines: z.array(suggestedRoutineSchema).min(1, "Keep at least one routine").max(12) });

export const consentSchema = z.strictObject({ allowed: z.boolean() });
export const scanDetailsSchema = z.string().trim().max(500, "Use 500 characters or fewer");

export type ScanItem = {
  name: string; portionText: string; grams: number; calories: number; proteinG: number; carbsG: number; fatG: number;
  confidence: "low" | "medium" | "high"; assumptions: string;
};
export type ScanResult = { items: ScanItem[]; questions: string[] };
