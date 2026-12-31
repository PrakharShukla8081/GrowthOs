"use client";
import { Archive, ArchiveRestore, EllipsisVertical, Pause, Pencil, Play, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDelete } from "@/components/ui/confirm-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useAction } from "@/hooks/use-action";

export function RoutineMenu({ id, name, status, goTo }: { id: string; name: string; status: "ACTIVE" | "PAUSED" | "ARCHIVED"; goTo?: string }) {
  const { run, pending } = useAction();
  const [confirm, setConfirm] = useState(false);
  const act = (action: string, message: string) => void run("POST", `/api/routines/${id}/status`, { action }, message);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" disabled={pending} aria-label={`Actions for ${name}`}><EllipsisVertical aria-hidden /></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild><Link href={`/app/routines/${id}/edit`}><Pencil aria-hidden /> Edit</Link></DropdownMenuItem>
          {status === "ACTIVE" && <DropdownMenuItem onSelect={() => act("pause", "Paused. These days won't count as missed.")}><Pause aria-hidden /> Pause</DropdownMenuItem>}
          {status === "PAUSED" && <DropdownMenuItem onSelect={() => act("resume", "Routine resumed")}><Play aria-hidden /> Resume</DropdownMenuItem>}
          {status === "ARCHIVED"
            ? <DropdownMenuItem onSelect={() => act("restore", "Routine restored")}><ArchiveRestore aria-hidden /> Restore</DropdownMenuItem>
            : <DropdownMenuItem onSelect={() => act("archive", "Archived. Its history and points are kept.")}><Archive aria-hidden /> Archive</DropdownMenuItem>}
          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-destructive" onSelect={() => setConfirm(true)}><Trash2 aria-hidden /> Delete</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDelete open={confirm} onOpenChange={setConfirm} title="Delete this routine?" action="Delete routine" path={`/api/routines/${id}`} done="Deleted" goTo={goTo}
        text={`"${name}", its history and its points will be removed. This can't be undone. To keep them, archive it instead.`} />
    </>
  );
}
