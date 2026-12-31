import { lifecycleSchema } from "@/lib/validation/routine";
import { readJson, userRoute } from "@/server/http";
import { changeRoutineStatus } from "@/server/services/routines";

export const POST = userRoute<{ id: string }>(async ({ user, req, params }) =>
  changeRoutineStatus(user.id, params.id, (await readJson(req, lifecycleSchema)).action),
);
