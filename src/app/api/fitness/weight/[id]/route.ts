import { weightSchema } from "@/lib/validation/fitness";
import { readJson, userRoute } from "@/server/http";
import { deleteWeight, updateWeight } from "@/server/services/fitness";

type P = { id: string };

export const PUT = userRoute<P>(async ({ user, req, params }) => updateWeight(user.id, params.id, await readJson(req, weightSchema)));
export const DELETE = userRoute<P>(({ user, params }) => deleteWeight(user.id, params.id));
