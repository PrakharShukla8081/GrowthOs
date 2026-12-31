import { scanDetailsSchema } from "@/lib/validation/ai";
import { readUpload, userRoute } from "@/server/http";
import { MAX_SCAN_BYTES, scanFood } from "@/server/services/food-scan";

export const maxDuration = 60;

export const POST = userRoute(async ({ user, req }) => {
  const { file, field } = await readUpload(req, MAX_SCAN_BYTES, "Choose a photo smaller than 4 MB.");
  return scanFood(user.id, new Uint8Array(await file.arrayBuffer()), scanDetailsSchema.parse(field("details")));
});
