import { z } from "zod";
import { logSchema } from "@/lib/validation/routine";
import { AppError } from "@/server/errors";
import { readJson, userRoute } from "@/server/http";
import { completeTask, undoTask } from "@/server/services/logs";

type P = { kind: string; taskId: string; date: string };
const paramsSchema = z.object({ kind: z.enum(["routine", "challenge"]), taskId: z.string().max(64), date: z.iso.date() });
function parse(params: P) {
  const parsed = paramsSchema.safeParse(params);
  if (!parsed.success) throw new AppError("NOT_FOUND", "That task doesn't exist or was deleted.");
  return parsed.data;
}

/** PUT, because repeating it has the same result as sending it once. */
export const PUT = userRoute<P>(async ({ user, req, params }) => {
  const { kind, taskId, date } = parse(params);
  return completeTask(user.id, kind, taskId, date, await readJson(req, logSchema));
});
export const DELETE = userRoute<P>(({ user, params }) => {
  const { kind, taskId, date } = parse(params);
  return undoTask(user.id, kind, taskId, date);
});
