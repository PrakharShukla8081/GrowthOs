import { noteSchema } from "@/lib/validation/note";
import { readJson, userRoute } from "@/server/http";
import { createNote } from "@/server/services/notes";

export const POST = userRoute(async ({ user, req }) => createNote(user.id, await readJson(req, noteSchema)));
