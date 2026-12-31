import { consentSchema } from "@/lib/validation/ai";
import { readJson, userRoute } from "@/server/http";
import { setAiConsent } from "@/server/services/profile";

export const PUT = userRoute(async ({ user, req }) => setAiConsent(user.id, (await readJson(req, consentSchema)).allowed));
