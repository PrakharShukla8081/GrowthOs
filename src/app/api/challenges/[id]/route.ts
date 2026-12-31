import { challengeSchema } from "@/lib/validation/challenge";
import { readJson, userRoute } from "@/server/http";
import { deleteChallenge, updateChallenge } from "@/server/services/challenges";

type P = { id: string };

export const PUT = userRoute<P>(async ({ user, req, params }) => updateChallenge(user.id, params.id, await readJson(req, challengeSchema)));
export const DELETE = userRoute<P>(({ user, params }) => deleteChallenge(user.id, params.id));
