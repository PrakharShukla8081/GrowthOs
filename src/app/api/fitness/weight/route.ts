import { weightSchema } from "@/lib/validation/fitness";
import { readJson, userRoute } from "@/server/http";
import { saveWeight } from "@/server/services/fitness";

export const POST = userRoute(async ({ user, req }) => saveWeight(user.id, await readJson(req, weightSchema)));
