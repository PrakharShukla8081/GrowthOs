import { userRoute } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { sendTest } from "@/server/services/notifications";

export const POST = userRoute(async ({ user }) => {
  await rateLimit("push-test", user.id, 5, 600);
  return sendTest(user.id);
});
