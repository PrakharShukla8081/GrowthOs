import type { Metadata } from "next";
import { NoteEditor } from "@/components/notes/note-editor";
import { listFolders } from "@/server/services/notes";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "New note" };

export default async function NewNotePage({ searchParams }: PageProps<"/app/notes/new">) {
  const user = await requireUser();
  const [folders, { folder }] = await Promise.all([listFolders(user.id), searchParams]);
  return (
    <>
      <h1 className="mb-5 text-2xl font-semibold">New note</h1>
      <NoteEditor folders={folders} folderId={typeof folder === "string" ? folder : undefined} />
    </>
  );
}
