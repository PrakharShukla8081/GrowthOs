import { updateGoalSchema } from "@/lib/validation/goal";
import { readJson, userRoute } from "@/server/http";
import { deleteGoal, getGoal, updateGoal } from "@/server/services/goals";

type P = { id: string };

export const GET = userRoute<P>(({ user, params }) => getGoal(user.id, params.id));
export const PATCH = userRoute<P>(async ({ user, req, params }) =>
  updateGoal(user.id, params.id, await readJson(req, updateGoalSchema)),
);
export const DELETE = userRoute<P>(({ user, params }) => deleteGoal(user.id, params.id));
