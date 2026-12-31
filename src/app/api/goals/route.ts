import { createGoalSchema } from "@/lib/validation/goal";
import { readJson, userRoute } from "@/server/http";
import { createGoal, listGoals } from "@/server/services/goals";

export const GET = userRoute(({ user }) => listGoals(user.id));
export const POST = userRoute(async ({ user, req }) => createGoal(user.id, await readJson(req, createGoalSchema)));
