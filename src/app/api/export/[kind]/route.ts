import { AppError } from "@/server/errors";
import { userRoute } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { EXPORTS, exportCsv, exportEverything, type ExportKind } from "@/server/services/export";

/** /api/export/week, month, habits, food, weight, workouts (CSV) and all (JSON). */
export const GET = userRoute<{ kind: string }>(async ({ user, params }) => {
  const all = params.kind === "all";
  if (!all && !(EXPORTS as readonly string[]).includes(params.kind)) throw new AppError("NOT_FOUND", "That export doesn't exist.");
  await rateLimit("export", user.id, 20, 600);
  const body = all ? await exportEverything(user.id) : await exportCsv(user.id, params.kind as ExportKind);
  return new Response(body, {
    headers: {
      "Content-Type": all ? "application/json; charset=utf-8" : "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="growthos-${params.kind}.${all ? "json" : "csv"}"`,
      "Cache-Control": "no-store",
    },
  });
});
