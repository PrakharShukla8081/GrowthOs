import { userRoute } from "@/server/http";
import { deleteConversation } from "@/server/services/assistant";

export const DELETE = userRoute<{ id: string }>(({ user, params }) => deleteConversation(user.id, params.id));
