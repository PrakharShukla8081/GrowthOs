import { folderSchema } from "@/lib/validation/note";
import { readJson, userRoute } from "@/server/http";
import { createFolder } from "@/server/services/notes";

export const POST = userRoute(async ({ user, req }) => createFolder(user.id, (await readJson(req, folderSchema)).name));
