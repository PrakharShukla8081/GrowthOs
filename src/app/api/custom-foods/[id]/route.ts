import { customFoodSchema } from "@/lib/validation/food";
import { readJson, userRoute } from "@/server/http";
import { deleteCustomFood, updateCustomFood } from "@/server/services/food";

type P = { id: string };

export const PUT = userRoute<P>(async ({ user, req, params }) => updateCustomFood(user.id, params.id, await readJson(req, customFoodSchema)));
export const DELETE = userRoute<P>(({ user, params }) => deleteCustomFood(user.id, params.id));
