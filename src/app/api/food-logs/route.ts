import { addFoodSchema } from "@/lib/validation/food";
import { readJson, userRoute } from "@/server/http";
import { addFood } from "@/server/services/food";

export const POST = userRoute(async ({ user, req }) => addFood(user.id, await readJson(req, addFoodSchema)));
