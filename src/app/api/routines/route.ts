import { routineSchema } from "@/lib/validation/routine";
import { readJson, userRoute } from "@/server/http";
import { createRoutine } from "@/server/services/routines";

export const POST = userRoute(async ({ user, req }) => createRoutine(user.id, await readJson(req, routineSchema)));
