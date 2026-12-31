import { foodSearchSchema } from "@/lib/validation/food";
import { userRoute } from "@/server/http";
import { searchFoods } from "@/server/services/food";

export const GET = userRoute(({ user, req }) => searchFoods(user.id, foodSearchSchema.parse(Object.fromEntries(new URL(req.url).searchParams))));
