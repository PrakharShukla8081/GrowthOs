import { editLogSchema } from "@/lib/validation/food";
import { readJson, userRoute } from "@/server/http";
import { deleteLog, updateLog } from "@/server/services/food";

type P = { id: string };

export const PUT = userRoute<P>(async ({ user, req, params }) => updateLog(user.id, params.id, await readJson(req, editLogSchema)));
export const DELETE = userRoute<P>(({ user, params }) => deleteLog(user.id, params.id));
