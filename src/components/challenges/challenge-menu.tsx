"use client";
import { Archive, ArchiveRestore, CircleX, EllipsisVertical, Pause, Pencil, Play, RotateCcw, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDelete } from "@/components/ui/confirm-dialog";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useAction } from "@/hooks/use-action";
import type { Challenge } from "@/server/services/challenges";

export function ChallengeMenu({ id, title, status, goTo }: Pick<Challenge, "id" | "title" | "status"> & { goTo?: string }) {
  const { run, pending } = useAction();
  const [dialog, setDialog] = useState<"delete" | "cancel" | null>(null);
  const act = (action: string, message: string) => run("POST", `/api/challenges/${id}/status`, { action }, message);
  const running = status === "ACTIVE" || status === "PAUSED";
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" disabled={pending} aria-label={`Actions for ${title}`}><EllipsisVertical aria-hidden /></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {running && <DropdownMenuItem asChild><Link href={`/app/challenges/${id}/edit`}><Pencil aria-hidden /> Edit</Link></DropdownMenuItem>}
          {status === "ACTIVE" && <DropdownMenuItem onSelect={() => void act("pause", "Paused. The last day moves back while you rest.")}><Pause aria-hidden /> Pause</DropdownMenuItem>}
          {status === "PAUSED" && <DropdownMenuItem onSelect={() => void act("resume", "Challenge resumed")}><Play aria-hidden /> Resume</DropdownMenuItem>}
          {!running && <DropdownMenuItem asChild><Link href={`/app/challenges/new?from=${id}`}><RotateCcw aria-hidden /> Start again</Link></DropdownMenuItem>}
          {(status === "COMPLETED" || status === "CANCELLED") && <DropdownMenuItem onSelect={() => void act("archive", "Challenge archived")}><Archive aria-hidden /> Archive</DropdownMenuItem>}
          {status === "ARCHIVED" && <DropdownMenuItem onSelect={() => void act("restore", "Challenge restored")}><ArchiveRestore aria-hidden /> Restore</DropdownMenuItem>}
          <DropdownMenuSeparator />
          {running && <DropdownMenuItem onSelect={() => setDialog("cancel")}><CircleX aria-hidden /> End early</DropdownMenuItem>}
          <DropdownMenuItem className="text-destructive" onSelect={() => setDialog("delete")}><Trash2 aria-hidden /> Delete</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={dialog === "cancel"} onOpenChange={(o) => setDialog(o ? "cancel" : null)}>
        <DialogContent title="End this challenge early?" description="You keep the points and history you've built. You can start it again whenever you like.">
          <div className="flex justify-end gap-2">
            <DialogClose asChild><Button variant="ghost">Keep going</Button></DialogClose>
            <Button loading={pending} onClick={async () => { if (await act("cancel", "Challenge ended")) setDialog(null); }}>End challenge</Button>
          </div>
        </DialogContent>
      </Dialog>
      <ConfirmDelete open={dialog === "delete"} onOpenChange={(o) => setDialog(o ? "delete" : null)} title="Delete this challenge?" action="Delete challenge" path={`/api/challenges/${id}`} done="Challenge deleted" goTo={goTo}
        text={`"${title}", its history and its points will be removed. This can't be undone.`} />
    </>
  );
}
