import type { Metadata } from "next";
import Link from "next/link";
import { PinButton } from "@/components/notes/folder-actions";
import { NoteEditor } from "@/components/notes/note-editor";
import { orNotFound } from "@/server/page";
import { getNote, listFolders } from "@/server/services/notes";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Note" };

export default async function NotePage({ params }: PageProps<"/app/notes/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const [note, folders] = await Promise.all([orNotFound(getNote(user.id, id)), listFolders(user.id)]);
  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="sr-only">{note.title}</h1>
        <Link href="/app/notes" className="py-2 text-sm font-medium text-primary underline-offset-4 hover:underline">All notes</Link>
        <PinButton id={note.id} title={note.title} pinned={note.pinned} />
      </div>
      <NoteEditor key={note.id} note={note} folders={folders} />
    </>
  );
}
