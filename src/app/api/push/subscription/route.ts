import { subscriptionSchema, unsubscribeSchema } from "@/lib/validation/push";
import { readJson, userRoute } from "@/server/http";
import { subscribe, unsubscribe } from "@/server/services/notifications";

export const PUT = userRoute(async ({ user, req }) => subscribe(user.id, await readJson(req, subscriptionSchema)));
export const DELETE = userRoute(async ({ user, req }) => unsubscribe(user.id, (await readJson(req, unsubscribeSchema)).endpoint));
