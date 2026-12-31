import { userRoute } from "@/server/http";
import { deleteAllConversations } from "@/server/services/assistant";

export const DELETE = userRoute(({ user }) => deleteAllConversations(user.id));
