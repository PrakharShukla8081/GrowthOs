import { challengeSchema } from "@/lib/validation/challenge";
import { readJson, userRoute } from "@/server/http";
import { createChallenge } from "@/server/services/challenges";

export const POST = userRoute(async ({ user, req }) => createChallenge(user.id, await readJson(req, challengeSchema)));
