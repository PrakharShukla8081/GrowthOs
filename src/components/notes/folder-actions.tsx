"use client";
import { FolderPlus, Pencil, Pin, PinOff, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDelete } from "@/components/ui/confirm-dialog";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FormAlert } from "@/components/ui/states";
import { useAction } from "@/hooks/use-action";
import { useForm } from "@/hooks/use-form";
import { api } from "@/lib/api";
import { folderSchema } from "@/lib/validation/note";

function FolderDialog({ folder }: { folder?: { id: string; name: string } }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { onSubmit, errors, message, pending } = useForm(folderSchema, async (values) => {
    await (folder ? api("PUT", `/api/note-folders/${folder.id}`, values) : api("POST", "/api/note-folders", values));
    toast.success(folder ? "Folder renamed" : "Folder created");
    setOpen(false);
    router.refresh();
  });
  return (
    <>
      {folder
        ? <Button variant="outline" onClick={() => setOpen(true)}><Pencil aria-hidden /> Rename folder</Button>
        : <Button variant="outline" onClick={() => setOpen(true)}><FolderPlus aria-hidden /> New folder</Button>}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={folder ? "Rename folder" : "New folder"}>
          <form noValidate onSubmit={onSubmit} className="space-y-4">
            <FormAlert>{message}</FormAlert>
            <Field label="Folder name" name="name" error={errors.name}>{(c) => <Input {...c} maxLength={60} defaultValue={folder?.name} />}</Field>
            <Button type="submit" className="w-full" loading={pending}>{folder ? "Rename" : "Create folder"}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
export const NewFolder = () => <FolderDialog />;
export const FolderActions = ({ folder }: { folder: { id: string; name: string } }) => (
  <div className="flex flex-wrap gap-2">
    <FolderDialog folder={folder} />
    <ConfirmDelete trigger={<Button variant="ghost"><Trash2 aria-hidden /> Delete folder</Button>} title="Delete this folder?" text={`"${folder.name}" will be removed. The notes inside it are kept, without a folder.`} action="Delete folder" path={`/api/note-folders/${folder.id}`} done="Folder deleted" goTo="/app/notes" />
  </div>
);
export function PinButton({ id, title, pinned }: { id: string; title: string; pinned: boolean }) {
  const { run, pending } = useAction();
  return (
    <Button variant="ghost" size="icon" disabled={pending} aria-pressed={pinned} aria-label={pinned ? `Unpin ${title}` : `Pin ${title}`} className={pinned ? "text-primary" : "text-muted-foreground"} onClick={() => void run("PATCH", `/api/notes/${id}`, { pinned: !pinned })}>
      {pinned ? <PinOff aria-hidden /> : <Pin aria-hidden />}
    </Button>
  );
}
