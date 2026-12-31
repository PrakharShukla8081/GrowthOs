import { z } from "zod";
import { emptyToNull } from "./common";

export const folderSchema = z.strictObject({ name: z.string().trim().min(1, "Name the folder").max(60, "Use 60 characters or fewer") });
export const noteSchema = z.strictObject({
  title: z.string().trim().min(1, "Give the note a title").max(200, "Use 200 characters or fewer"),
  content: z.string().max(50_000, "Notes can hold up to 50,000 characters").default(""),
  folderId: z.preprocess(emptyToNull, z.string().max(64).nullable()).default(null),
  tags: z
    .array(z.string().trim().toLowerCase().min(1).max(30, "Keep each tag under 30 characters"))
    .max(20, "Add up to 20 tags")
    .transform((t) => [...new Set(t)])
    .default([]),
});
export const pinSchema = z.strictObject({ pinned: z.boolean() });
export type NoteInput = z.output<typeof noteSchema>;
