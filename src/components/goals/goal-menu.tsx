"use client";
import { Archive, ArchiveRestore, CircleCheck, EllipsisVertical, Pause, Pencil, Play, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDelete } from "@/components/ui/confirm-dialog";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAction } from "@/hooks/use-action";
import type { Goal } from "@/server/services/goals";
import { GoalForm } from "./goal-form";

export function GoalMenu({ goal, today }: { goal: Goal; today: string }) {
  const { run, pending } = useAction();
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const status = (s: Goal["status"], message: string) => run("PATCH", `/api/goals/${goal.id}`, { status: s }, message);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" disabled={pending} aria-label={`Actions for ${goal.title}`} className="-mr-2 -mt-2"><EllipsisVertical aria-hidden /></Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setDialog("edit")}><Pencil aria-hidden /> Edit</DropdownMenuItem>
          {goal.status === "ACTIVE" && <DropdownMenuItem onSelect={() => void status("PAUSED", "Goal paused")}><Pause aria-hidden /> Pause</DropdownMenuItem>}
          {goal.status === "PAUSED" && <DropdownMenuItem onSelect={() => void status("ACTIVE", "Goal resumed")}><Play aria-hidden /> Resume</DropdownMenuItem>}
          {(goal.status === "ACTIVE" || goal.status === "PAUSED") && <DropdownMenuItem onSelect={() => void status("COMPLETED", "Goal completed. Well done!")}><CircleCheck aria-hidden /> Mark complete</DropdownMenuItem>}
          {goal.status === "COMPLETED" && <DropdownMenuItem onSelect={() => void status("ACTIVE", "Goal reopened")}><Play aria-hidden /> Reopen</DropdownMenuItem>}
          {goal.status === "ARCHIVED"
            ? <DropdownMenuItem onSelect={() => void status("ACTIVE", "Goal restored")}><ArchiveRestore aria-hidden /> Restore</DropdownMenuItem>
            : <DropdownMenuItem onSelect={() => void status("ARCHIVED", "Goal archived")}><Archive aria-hidden /> Archive</DropdownMenuItem>}
          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-destructive" onSelect={() => setDialog("delete")}><Trash2 aria-hidden /> Delete</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={dialog === "edit"} onOpenChange={(o) => setDialog(o ? "edit" : null)}>
        <DialogContent title="Edit goal"><GoalForm today={today} goal={goal} onDone={() => setDialog(null)} /></DialogContent>
      </Dialog>
      <ConfirmDelete
        open={dialog === "delete"} onOpenChange={(o) => setDialog(o ? "delete" : null)}
        title="Delete this goal?" action="Delete goal" path={`/api/goals/${goal.id}`} done="Goal deleted"
        text={`"${goal.title}" and its progress will be removed. This can't be undone.${goal.routines > 0 ? " Its routines are kept." : ""}`}
      />
    </>
  );
}

/** Quick way to change only the progress number. */
export function UpdateProgress({ goal }: { goal: Goal }) {
  const { run, pending } = useAction();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); setError(""); }}>
      <Button variant="outline" className="w-full" onClick={() => setOpen(true)}>Update progress</Button>
      <DialogContent title="Update progress" description={goal.title}>
        <form
          noValidate
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const raw = String(new FormData(e.currentTarget).get("currentValue"));
            const currentValue = Number(raw);
            if (raw.trim() === "" || !Number.isFinite(currentValue) || currentValue < 0) return setError("Enter 0 or more");
            if (await run("PATCH", `/api/goals/${goal.id}`, { currentValue }, "Progress saved")) setOpen(false);
          }}
        >
          <Field label={`Progress so far${goal.unit ? ` (${goal.unit})` : ""}`} name="currentValue" hint={`Target: ${goal.targetValue}`} error={error}>
            {(c) => <Input {...c} type="number" inputMode="decimal" min={0} step="any" defaultValue={goal.currentValue} />}
          </Field>
          <Button type="submit" className="w-full" loading={pending}>Save progress</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
