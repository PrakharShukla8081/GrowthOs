"use client";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDelete } from "@/components/ui/confirm-dialog";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { FormAlert } from "@/components/ui/states";
import { useForm } from "@/hooks/use-form";
import { api } from "@/lib/api";
import { noteSchema } from "@/lib/validation/note";
import type { Folder, Note } from "@/server/services/notes";

/** Saves only when asked. Leaving with unsaved text asks first. */
export function NoteEditor({ note, folders, folderId }: { note?: Note; folders: Folder[]; folderId?: string }) {
  const router = useRouter();
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    // Links inside the app don't fire beforeunload, so they are checked here.
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.("a[href]");
      if (link && !window.confirm("Leave without saving this note?")) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);

  const { onSubmit, errors, message, pending } = useForm(noteSchema, async (values) => {
    const { id } = note ? await api<{ id: string }>("PUT", `/api/notes/${note.id}`, values) : await api<{ id: string }>("POST", "/api/notes", values);
    setDirty(false);
    toast.success("Note saved");
    if (!note) router.replace(`/app/notes/${id}`);
    router.refresh();
  });
  return (
    <form
      noValidate
      className="space-y-4"
      onChange={() => setDirty(true)}
      onSubmit={(e) => onSubmit(e, { tags: String(new FormData(e.currentTarget).get("tags") ?? "").split(",").map((t) => t.trim().replace(/^#/, "")).filter(Boolean) })}
    >
      <FormAlert>{message}</FormAlert>
      <Field label="Title" name="title" error={errors.title}>{(c) => <Input {...c} maxLength={200} defaultValue={note?.title} className="h-12 font-display text-lg font-semibold md:h-12 md:text-lg" />}</Field>
      <Field label="Note" name="content" error={errors.content}>{(c) => <Textarea {...c} maxLength={50000} defaultValue={note?.content} className="min-h-[45dvh] leading-relaxed md:text-base" />}</Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Folder" name="folderId" error={errors.folderId}>
          {(c) => <Select {...c} defaultValue={note?.folderId ?? folderId ?? ""}><option value="">No folder</option>{folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</Select>}
        </Field>
        <Field label="Tags" name="tags" optional hint="Separate them with commas" error={errors.tags ?? Object.entries(errors).find(([k]) => k.startsWith("tags."))?.[1]}>{(c) => <Input {...c} defaultValue={note?.tags.join(", ")} />}</Field>
      </div>
      <div className="sticky bottom-20 flex items-center gap-3 rounded-card border bg-surface p-3 shadow-card lg:bottom-4">
        <Button type="submit" loading={pending}>Save note</Button>
        <p role="status" className="flex-1 text-sm text-muted-foreground">{dirty ? "Not saved yet" : note ? "Saved" : ""}</p>
        {note && <ConfirmDelete trigger={<Button variant="ghost" size="icon" aria-label="Delete note"><Trash2 aria-hidden /></Button>} title="Delete this note?" text={`"${note.title}" will be removed. This can't be undone.`} action="Delete note" path={`/api/notes/${note.id}`} done="Note deleted" goTo="/app/notes" />}
      </div>
    </form>
  );
}
