import { routineSchema } from "@/lib/validation/routine";
import { readJson, userRoute } from "@/server/http";
import { deleteRoutine, updateRoutine } from "@/server/services/routines";

type P = { id: string };

export const PUT = userRoute<P>(async ({ user, req, params }) => updateRoutine(user.id, params.id, await readJson(req, routineSchema)));
export const DELETE = userRoute<P>(({ user, params }) => deleteRoutine(user.id, params.id));
