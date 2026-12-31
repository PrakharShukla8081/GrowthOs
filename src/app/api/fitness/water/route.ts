import { addWaterSchema } from "@/lib/validation/fitness";
import { readJson, userRoute } from "@/server/http";
import { addWater } from "@/server/services/fitness";

export const POST = userRoute(async ({ user, req }) => addWater(user.id, (await readJson(req, addWaterSchema)).addMl));
