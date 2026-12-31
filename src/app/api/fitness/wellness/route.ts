import { wellnessSchema } from "@/lib/validation/fitness";
import { readJson, userRoute } from "@/server/http";
import { saveWellness } from "@/server/services/fitness";

export const PUT = userRoute(async ({ user, req }) => saveWellness(user.id, await readJson(req, wellnessSchema)));
