import { regionSchema } from "@/lib/validation/profile";
import { readJson, userRoute } from "@/server/http";
import { updateRegion } from "@/server/services/profile";

export const PATCH = userRoute(async ({ user, req }) => updateRegion(user.id, await readJson(req, regionSchema)));
