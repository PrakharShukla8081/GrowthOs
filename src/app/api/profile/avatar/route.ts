import { readUpload, userRoute } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { MAX_AVATAR_BYTES, removeAvatar, saveAvatar } from "@/server/services/avatar";

export const POST = userRoute(async ({ user, req }) => {
  await rateLimit("avatar", user.id, 10, 3600);
  const { file } = await readUpload(req, MAX_AVATAR_BYTES, "Choose a photo smaller than 2 MB.");
  return saveAvatar(user.id, file);
});
export const DELETE = userRoute(({ user }) => removeAvatar(user.id));
