import { workoutSchema } from "@/lib/validation/fitness";
import { readJson, userRoute } from "@/server/http";
import { deleteWorkout, updateWorkout } from "@/server/services/fitness";

type P = { id: string };

export const PUT = userRoute<P>(async ({ user, req, params }) => updateWorkout(user.id, params.id, await readJson(req, workoutSchema)));
export const DELETE = userRoute<P>(({ user, params }) => deleteWorkout(user.id, params.id));
