import { z } from "zod";
import { dateString, emptyToNull, optionalNumber } from "./common";
import { CATEGORIES } from "./goal";

export const SCHEDULE_TYPES = {
  DAILY: "Every day",
  WEEKDAYS: "Chosen weekdays",
  FLEXIBLE_WEEKLY: "Times per week",
  MONTHLY: "Monthly",
  CUSTOM_DATES: "Exact dates",
} as const;

const unique = <T>(list: T[]) => [...new Set(list)].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
const weekdays = z.array(z.number().int().min(1).max(7)).min(1, "Choose at least one day").transform(unique);
const timesPerWeek = z.coerce.number({ error: "Choose 1 to 7" }).int("Choose 1 to 7").min(1, "Choose 1 to 7").max(7, "Choose 1 to 7");

/** Only the fields that belong to the chosen type get through. */
export const scheduleSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("DAILY") }),
  z.object({ type: z.literal("WEEKDAYS"), weekdays }),
  z.object({ type: z.literal("FLEXIBLE_WEEKLY"), timesPerWeek }),
  z.object({ type: z.literal("MONTHLY"), monthDays: z.array(z.number().int().min(1).max(31)).min(1, "Choose at least one date").transform(unique) }),
  z.object({ type: z.literal("CUSTOM_DATES"), customDates: z.array(dateString).min(1, "Add at least one date").max(200, "Add up to 200 dates").transform(unique) }),
]);
export type ScheduleInput = z.output<typeof scheduleSchema>;

export const category = z.enum(Object.keys(CATEGORIES) as [keyof typeof CATEGORIES]);
export const title = z.string().trim().min(1, "Enter a name").max(120, "Use 120 characters or fewer");
export const longText = z.preprocess(emptyToNull, z.string().trim().max(2000, "Use 2,000 characters or fewer").nullable());
export const minutes = z.preprocess(
  emptyToNull,
  z.coerce.number({ error: "Enter minutes from 1 to 1,440" }).int("Enter whole minutes").min(1, "Enter minutes from 1 to 1,440").max(1440, "Enter minutes from 1 to 1,440").nullable(),
);

export const taskSchema = z.strictObject({
  id: z.string().max(64).optional(),
  title,
  durationMinutes: minutes.default(null),
  targetValue: optionalNumber(0.01, 1_000_000, "Enter a number above 0").default(null),
  unit: z.preprocess(emptyToNull, z.string().trim().max(20, "Use 20 characters or fewer").nullable()).default(null),
});

export const routineSchema = z
  .strictObject({
    name: title,
    description: longText.default(null),
    category: category.default("OTHER"),
    startDate: dateString,
    endDate: z.preprocess(emptyToNull, dateString.nullable()).default(null),
    goalId: z.preprocess(emptyToNull, z.string().max(64).nullable()).default(null),
    reminderMinute: z.number().int().min(0).max(1439).nullable().default(null),
    schedule: scheduleSchema,
    tasks: z.array(taskSchema).min(1, "Add at least one task").max(20, "Add up to 20 tasks"),
  })
  .refine((r) => !r.endDate || r.endDate >= r.startDate, { path: ["endDate"], message: "The end date can't be before the start date" })
  .refine((r) => r.schedule.type !== "CUSTOM_DATES" || r.schedule.customDates.every((d) => d >= r.startDate && (!r.endDate || d <= r.endDate)), {
    path: ["schedule.customDates"],
    message: "Every date must fall between the start and end date",
  });
export type RoutineInput = z.output<typeof routineSchema>;

/** Quick add: one task on one day. */
export const quickTaskSchema = z.strictObject({
  title,
  date: z.preprocess(emptyToNull, dateString.nullable()).default(null),
  category: category.default("OTHER"),
  durationMinutes: minutes.default(null),
});
export type QuickTask = z.output<typeof quickTaskSchema>;

export const logSchema = z.strictObject({
  durationMinutes: minutes.optional(),
  value: optionalNumber(0, 1_000_000, "Enter 0 or more").optional(),
  note: z.preprocess(emptyToNull, z.string().trim().max(500, "Use 500 characters or fewer").nullable()).optional(),
});
export type LogInput = z.output<typeof logSchema>;

export const lifecycleSchema = z.strictObject({ action: z.enum(["pause", "resume", "archive", "restore", "cancel"]) });
export type Lifecycle = z.output<typeof lifecycleSchema>["action"];
