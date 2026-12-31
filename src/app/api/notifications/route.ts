import { userRoute } from "@/server/http";
import { markAllRead } from "@/server/services/notifications";

export const PUT = userRoute(({ user }) => markAllRead(user.id));
