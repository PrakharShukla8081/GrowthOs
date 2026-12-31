"use client";
import { Pencil } from "lucide-react";
import { useState } from "react";
import { logPath } from "@/components/tasks/task-row";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { FormAlert } from "@/components/ui/states";
import { useForm } from "@/hooks/use-form";
import { api } from "@/lib/api";
import { formatLocalDate } from "@/lib/dates";
import { formatMinutes, formatNumber } from "@/lib/format";
import { logSchema } from "@/lib/validation/routine";
import { useRouter } from "next/navigation";

export type LogEntry = { taskId: string; task: string; unit: string | null; date: string; durationMinutes: number | null; value: number | null; note: string | null };

export function LogList({ entries }: { entries: LogEntry[] }) {
  const [editing, setEditing] = useState<LogEntry | null>(null);
  return (
    <>
      <ul className="divide-y">
        {entries.map((e) => (
          <li key={e.taskId + e.date} className="flex items-center gap-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="break-words text-sm font-medium">{e.task}</p>
              <p className="break-words text-sm text-muted-foreground">
                {[formatLocalDate(e.date, { weekday: "short", day: "numeric", month: "short" }), e.durationMinutes && formatMinutes(e.durationMinutes), e.value !== null && `${formatNumber(e.value)} ${e.unit ?? ""}`.trim(), e.note].filter(Boolean).join(", ")}
              </p>
            </div>
            <Button variant="ghost" size="icon" aria-label={`Edit ${e.task} on ${formatLocalDate(e.date)}`} onClick={() => setEditing(e)}><Pencil aria-hidden /></Button>
          </li>
        ))}
      </ul>
      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        {editing && <DialogContent title={editing.task} description={formatLocalDate(editing.date, { weekday: "long", day: "numeric", month: "long" })}><LogForm entry={editing} onDone={() => setEditing(null)} /></DialogContent>}
      </Dialog>
    </>
  );
}

function LogForm({ entry, onDone }: { entry: LogEntry; onDone: () => void }) {
  const router = useRouter();
  const { onSubmit, errors, message, pending } = useForm(logSchema, async (values) => {
    await api("PUT", logPath("routine", entry.taskId, entry.date), values);
    onDone();
    router.refresh();
  });
  return (
    <form noValidate onSubmit={onSubmit} className="space-y-4">
      <FormAlert>{message}</FormAlert>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Minutes" name="durationMinutes" optional error={errors.durationMinutes}>{(c) => <Input {...c} type="number" inputMode="numeric" min={1} defaultValue={entry.durationMinutes ?? ""} />}</Field>
        <Field label={entry.unit ? `Amount (${entry.unit})` : "Amount"} name="value" optional error={errors.value}>{(c) => <Input {...c} type="number" inputMode="decimal" min={0} step="any" defaultValue={entry.value ?? ""} />}</Field>
      </div>
      <Field label="Note" name="note" optional error={errors.note}>{(c) => <Textarea {...c} maxLength={500} defaultValue={entry.note ?? ""} />}</Field>
      <Button type="submit" className="w-full" loading={pending}>Save details</Button>
    </form>
  );
}
