import { workoutSchema } from "@/lib/validation/fitness";
import { readJson, userRoute } from "@/server/http";
import { createWorkout } from "@/server/services/fitness";

export const POST = userRoute(async ({ user, req }) => createWorkout(user.id, await readJson(req, workoutSchema)));
