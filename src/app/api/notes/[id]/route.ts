import { noteSchema, pinSchema } from "@/lib/validation/note";
import { readJson, userRoute } from "@/server/http";
import { deleteNote, updateNote } from "@/server/services/notes";

type P = { id: string };

export const PUT = userRoute<P>(async ({ user, req, params }) => updateNote(user.id, params.id, await readJson(req, noteSchema)));
export const DELETE = userRoute<P>(({ user, params }) => deleteNote(user.id, params.id));
export const PATCH = userRoute<P>(async ({ user, req, params }) => updateNote(user.id, params.id, await readJson(req, pinSchema)));
