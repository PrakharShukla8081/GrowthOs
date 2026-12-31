"use client";
import { Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ScheduleFields, editableRule, toSchedule } from "@/components/tasks/schedule-fields";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FormAlert } from "@/components/ui/states";
import { useAction } from "@/hooks/use-action";
import { formatMinutes, toMinute, toTime } from "@/lib/format";
import { describeRule, type Rule } from "@/lib/schedule";
import { confirmProposalSchema, type Proposal } from "@/lib/validation/ai";
import type { ScheduleInput } from "@/lib/validation/routine";

const asRule = (s: ScheduleInput): Rule => ({ type: s.type, weekdays: s.type === "WEEKDAYS" ? s.weekdays : [], timesPerWeek: s.type === "FLEXIBLE_WEEKLY" ? s.timesPerWeek : null, monthDays: s.type === "MONTHLY" ? s.monthDays : [], customDates: s.type === "CUSTOM_DATES" ? s.customDates : [] });

/** A suggested plan. Routines are created only by the button at the bottom. */
export function ProposalCard({ messageId, proposal, status, goals }: { messageId: string; proposal: Proposal; status: "PENDING" | "ACCEPTED" | "REJECTED"; goals: Record<string, string> }) {
  const { run, pending } = useAction();
  const [error, setError] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const [items, setItems] = useState(() => proposal.routines.map((r, key) => ({ key, on: true, name: r.name, category: r.category, goalId: r.goalId, reason: r.reason, rule: asRule(r.schedule), minutes: String(r.durationMinutes ?? ""), time: toTime(r.reminderMinute) })));
  type Item = (typeof items)[number];
  const edit = (key: number, change: Partial<Item>) => setItems((all) => all.map((i) => (i.key === key ? { ...i, ...change } : i)));
  const chosen = items.filter((i) => i.on);

  async function confirm() {
    const body = { routines: chosen.map((i) => ({ name: i.name, category: i.category, goalId: i.goalId, schedule: toSchedule(i.rule), durationMinutes: i.minutes, reminderMinute: toMinute(i.time) })) };
    const parsed = confirmProposalSchema.safeParse(body);
    if (!parsed.success) return setError(parsed.error.issues[0]!.message);
    setError("");
    await run("POST", `/api/ai/proposals/${messageId}`, parsed.data, `${chosen.length === 1 ? "Routine" : `${chosen.length} routines`} created`);
  }

  return (
    <section aria-label={proposal.title} className="mt-3 rounded-card border border-primary p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">{proposal.title}</h3>
        <Badge tone="accent">{status === "PENDING" ? "Suggestion, not saved" : status === "ACCEPTED" ? "Added to your routines" : "Not used"}</Badge>
      </div>
      <ul className="mt-2 divide-y">
        {items.map((i) => (
          <li key={i.key} className="py-3">
            <div className="flex items-start gap-2">
              {status === "PENDING" && (
                <label className="-ml-2 flex size-11 shrink-0 cursor-pointer items-center justify-center">
                  <input type="checkbox" className="peer sr-only" checked={i.on} onChange={() => edit(i.key, { on: !i.on })} aria-label={`Include ${i.name}`} />
                  <span className="flex size-6 items-center justify-center rounded-md border-2 border-input text-transparent peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary"><Check className="size-4" strokeWidth={3} aria-hidden /></span>
                </label>
              )}
              <div className="min-w-0 flex-1 py-1">
                <p className="break-words font-medium">{i.name}</p>
                <p className="text-sm">{[describeRule(i.rule), Number(i.minutes) > 0 && formatMinutes(Number(i.minutes)), i.time && `reminder at ${i.time}`].filter(Boolean).join(", ")}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">{i.reason}{i.goalId && goals[i.goalId] && ` Supports: ${goals[i.goalId]}.`}</p>
              </div>
              {status === "PENDING" && <Button variant="ghost" aria-expanded={open === i.key} onClick={() => setOpen(open === i.key ? null : i.key)}>{open === i.key ? "Done" : "Edit"}</Button>}
            </div>
            {open === i.key && status === "PENDING" && (
              <div className="mt-3 space-y-4 rounded-control bg-surface-2 p-3">
                <Field label="Name" path={`p.${messageId}.${i.key}.name`}>{(c) => <Input {...c} maxLength={120} value={i.name} onChange={(e) => edit(i.key, { name: e.target.value })} />}</Field>
                <ScheduleFields value={editableRule(i.rule)} onChange={(rule) => edit(i.key, { rule })} types={["DAILY", "WEEKDAYS", "FLEXIBLE_WEEKLY"]} errors={{}} path={`p.${messageId}.${i.key}.schedule`} />
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Minutes" path={`p.${messageId}.${i.key}.minutes`}>{(c) => <Input {...c} type="number" inputMode="numeric" min={1} value={i.minutes} onChange={(e) => edit(i.key, { minutes: e.target.value })} />}</Field>
                  <Field label="Reminder" path={`p.${messageId}.${i.key}.time`}>{(c) => <Input {...c} type="time" value={i.time} onChange={(e) => edit(i.key, { time: e.target.value })} />}</Field>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
      <FormAlert>{error}</FormAlert>
      {status === "PENDING" && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button loading={pending} disabled={chosen.length === 0} onClick={confirm}>Create {chosen.length === 1 ? "1 routine" : `${chosen.length} routines`}</Button>
          <Button variant="ghost" disabled={pending} onClick={() => void run("DELETE", `/api/ai/proposals/${messageId}`)}>Don&apos;t use this</Button>
        </div>
      )}
      {status === "ACCEPTED" && <Link href="/app/routines" className="mt-2 inline-block py-1 text-sm font-medium text-primary underline underline-offset-4">Open routines</Link>}
    </section>
  );
}
