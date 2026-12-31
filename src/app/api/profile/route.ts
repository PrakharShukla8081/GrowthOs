import { profileSchema } from "@/lib/validation/profile";
import { readJson, userRoute } from "@/server/http";
import { getProfile, updateProfile } from "@/server/services/profile";

export const GET = userRoute(({ user }) => getProfile(user.id));
export const PUT = userRoute(async ({ user, req }) => updateProfile(user.id, await readJson(req, profileSchema)));
