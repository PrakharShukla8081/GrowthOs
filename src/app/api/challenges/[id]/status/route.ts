import { lifecycleSchema } from "@/lib/validation/routine";
import { readJson, userRoute } from "@/server/http";
import { changeChallengeStatus } from "@/server/services/challenges";

export const POST = userRoute<{ id: string }>(async ({ user, req, params }) =>
  changeChallengeStatus(user.id, params.id, (await readJson(req, lifecycleSchema)).action),
);
