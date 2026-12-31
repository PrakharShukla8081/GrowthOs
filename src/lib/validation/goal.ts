import { z } from "zod";
import { dateString, emptyToNull, optionalNumber } from "./common";

export const CATEGORIES = {
  HEALTH: "Health",
  FITNESS: "Fitness",
  NUTRITION: "Nutrition",
  LEARNING: "Learning",
  COMMUNICATION: "Communication",
  CAREER: "Career",
  PERSONAL_BRAND: "Personal brand",
  FINANCE: "Finance",
  MINDFULNESS: "Mindfulness",
  OTHER: "Other",
} as const;
export const PRIORITIES = { LOW: "Low", MEDIUM: "Medium", HIGH: "High" } as const;
export const GOAL_STATUSES = { ACTIVE: "Active", PAUSED: "Paused", COMPLETED: "Completed", ARCHIVED: "Archived" } as const;

const keys = <T extends object>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];
const MAX = 9_999_999_999;

const fields = {
  title: z.string().trim().min(1, "Give the goal a title").max(120, "Use 120 characters or fewer"),
  description: z.preprocess(emptyToNull, z.string().trim().max(2000, "Use 2,000 characters or fewer").nullable()),
  category: z.enum(keys(CATEGORIES)),
  priority: z.enum(keys(PRIORITIES)),
  startDate: dateString,
  endDate: z.preprocess(emptyToNull, dateString.nullable()),
  targetValue: optionalNumber(0.01, MAX, "Enter a number above 0"),
  currentValue: z.coerce.number({ error: "Enter a number" }).min(0, "Progress can't be negative").max(MAX, "That number is too large"),
  unit: z.preprocess(emptyToNull, z.string().trim().max(20, "Use 20 characters or fewer").nullable()),
};

export const createGoalSchema = z
  .strictObject({
    ...fields,
    description: fields.description.default(null),
    category: fields.category.default("OTHER"),
    priority: fields.priority.default("MEDIUM"),
    endDate: fields.endDate.default(null),
    targetValue: fields.targetValue.default(null),
    currentValue: fields.currentValue.default(0),
    unit: fields.unit.default(null),
  })
  .refine((g) => !g.endDate || g.endDate >= g.startDate, {
    path: ["endDate"],
    message: "The end date can't be before the start date",
  });

export const updateGoalSchema = z.strictObject({ ...fields, status: z.enum(keys(GOAL_STATUSES)) }).partial();

export type CreateGoal = z.output<typeof createGoalSchema>;
export type UpdateGoal = z.output<typeof updateGoalSchema>;
