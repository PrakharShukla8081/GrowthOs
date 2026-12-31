import { notificationSchema } from "@/lib/validation/profile";
import { readJson, userRoute } from "@/server/http";
import { saveNotificationPreference } from "@/server/services/profile";

export const PUT = userRoute(async ({ user, req }) =>
  saveNotificationPreference(user.id, await readJson(req, notificationSchema)),
);
