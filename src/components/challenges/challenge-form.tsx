"use client";
import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ScheduleFields, editableRule, emptyRule, toSchedule } from "@/components/tasks/schedule-fields";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { FormAlert } from "@/components/ui/states";
import { useForm } from "@/hooks/use-form";
import { api } from "@/lib/api";
import type { Rule } from "@/lib/schedule";
import { challengeSchema } from "@/lib/validation/challenge";

export type ChallengeStart = {
  id?: string;
  title: string;
  description: string;
  templateKey: string | null;
  startDate: string;
  durationDays: number;
  tasks: { id?: string; title: string; rule: Rule; points: number }[];
};
type Draft = { key: number; id?: string; title: string; rule: Rule; points: string };

/** `initial` is a template, an earlier challenge, or the one being edited (it then has an id). */
export function ChallengeForm({ initial, started = false }: { initial: ChallengeStart; started?: boolean }) {
  const router = useRouter();
  const nextKey = useRef(1000);
  const [tasks, setTasks] = useState<Draft[]>(() => initial.tasks.map((t, key) => ({ ...t, key, rule: editableRule(t.rule), points: String(t.points) })));
  const edit = (key: number, change: Partial<Draft>) => setTasks((all) => all.map((t) => (t.key === key ? { ...t, ...change } : t)));

  const { onSubmit, errors, message, pending } = useForm(challengeSchema, async (values) => {
    const { id } = initial.id ? await api<{ id: string }>("PUT", `/api/challenges/${initial.id}`, values) : await api<{ id: string }>("POST", "/api/challenges", values);
    toast.success(initial.id ? "Challenge saved" : "Challenge created");
    router.push(`/app/challenges/${id}`);
    router.refresh();
  });

  return (
    <form
      noValidate
      className="max-w-3xl space-y-4"
      onSubmit={(e) => onSubmit(e, {
        templateKey: initial.templateKey,
        ...(started && { startDate: initial.startDate }),
        tasks: tasks.map(({ id, title, rule, points }) => ({ ...(id && { id }), title, points, schedule: toSchedule(rule) })),
      })}
    >
      <FormAlert>{message}</FormAlert>
      <Card className="space-y-4">
        <Field label="Name" name="title" error={errors.title}>{(c) => <Input {...c} maxLength={120} defaultValue={initial.title} />}</Field>
        <Field label="Description" name="description" optional error={errors.description}>{(c) => <Textarea {...c} maxLength={2000} defaultValue={initial.description} />}</Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Start date" name="startDate" hint={started ? "Fixed once it has begun" : undefined} error={errors.startDate}>{(c) => <Input {...c} type="date" disabled={started} defaultValue={initial.startDate} />}</Field>
          <Field label="Length in days" name="durationDays" error={errors.durationDays}>{(c) => <Input {...c} type="number" inputMode="numeric" min={1} max={366} defaultValue={initial.durationDays} />}</Field>
        </div>
      </Card>
      <Card>
        <CardTitle>Tasks</CardTitle>
        {started && <CardDescription>Changes apply from today. Days that have passed stay as they were.</CardDescription>}
        <ul className="mt-4 divide-y">
          {tasks.map((t, i) => (
            <li key={t.key} className="space-y-3 py-5 first:pt-0">
              <div className="flex items-end gap-2">
                <Field label={`Task ${i + 1}`} path={`tasks.${i}.title`} className="min-w-0 flex-1" error={errors[`tasks.${i}.title`]}>{(c) => <Input {...c} maxLength={120} value={t.title} onChange={(e) => edit(t.key, { title: e.target.value })} />}</Field>
                <Field label="Points" path={`tasks.${i}.points`} className="w-20" error={errors[`tasks.${i}.points`]}>{(c) => <Input {...c} type="number" inputMode="numeric" min={0} max={1000} value={t.points} onChange={(e) => edit(t.key, { points: e.target.value })} />}</Field>
                {tasks.length > 1 && <Button variant="ghost" size="icon" aria-label={`Remove task ${i + 1}`} onClick={() => setTasks((all) => all.filter((x) => x.key !== t.key))}><Trash2 aria-hidden /></Button>}
              </div>
              <ScheduleFields value={t.rule} onChange={(rule) => edit(t.key, { rule })} types={["DAILY", "WEEKDAYS", "FLEXIBLE_WEEKLY"]} errors={errors} path={`tasks.${i}.schedule`} />
            </li>
          ))}
        </ul>
        {tasks.length < 20 && <Button variant="outline" onClick={() => setTasks((all) => [...all, { key: nextKey.current++, title: "", rule: emptyRule(), points: "10" }])}><Plus aria-hidden /> Add another task</Button>}
      </Card>
      <div className="flex gap-2">
        <Button type="submit" loading={pending}>{initial.id ? "Save challenge" : "Create challenge"}</Button>
        <Button variant="ghost" onClick={() => router.back()}>Cancel</Button>
      </div>
    </form>
  );
}
