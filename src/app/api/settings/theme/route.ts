import { themeSchema } from "@/lib/theme";
import { readJson, userRoute } from "@/server/http";
import { saveTheme } from "@/server/services/profile";

export const PUT = userRoute(async ({ user, req }) => saveTheme(user.id, await readJson(req, themeSchema)));
