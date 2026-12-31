import { chatSchema } from "@/lib/validation/ai";
import { readJson, userRoute } from "@/server/http";
import { chat } from "@/server/services/assistant";

export const maxDuration = 60;

export const POST = userRoute(async ({ user, req }) => {
  const { conversationId, message } = await readJson(req, chatSchema);
  return chat(user.id, conversationId, message);
});
