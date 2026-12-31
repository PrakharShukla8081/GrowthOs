import { customFoodSchema } from "@/lib/validation/food";
import { readJson, userRoute } from "@/server/http";
import { createCustomFood } from "@/server/services/food";

export const POST = userRoute(async ({ user, req }) => createCustomFood(user.id, await readJson(req, customFoodSchema)));
