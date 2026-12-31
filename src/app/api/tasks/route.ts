import { quickTaskSchema } from "@/lib/validation/routine";
import { readJson, userRoute } from "@/server/http";
import { createQuickTask } from "@/server/services/routines";

export const POST = userRoute(async ({ user, req }) => createQuickTask(user.id, await readJson(req, quickTaskSchema)));
