import { folderSchema } from "@/lib/validation/note";
import { readJson, userRoute } from "@/server/http";
import { deleteFolder, renameFolder } from "@/server/services/notes";

type P = { id: string };

export const PUT = userRoute<P>(async ({ user, req, params }) => renameFolder(user.id, params.id, (await readJson(req, folderSchema)).name));
export const DELETE = userRoute<P>(({ user, params }) => deleteFolder(user.id, params.id));
