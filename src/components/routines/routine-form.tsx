"use client";
import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ScheduleFields, editableRule, emptyRule, toSchedule } from "@/components/tasks/schedule-fields";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Options, Select, Textarea } from "@/components/ui/input";
import { FormAlert } from "@/components/ui/states";
import { useForm } from "@/hooks/use-form";
import { api } from "@/lib/api";
import { toMinute, toTime } from "@/lib/format";
import type { ScheduleType } from "@/lib/schedule";
import { CATEGORIES } from "@/lib/validation/goal";
import { routineSchema } from "@/lib/validation/routine";
import type { Routine } from "@/server/services/routines";

type Draft = { key: number; id?: string; title: string; durationMinutes: string; targetValue: string; unit: string };
const TYPES: ScheduleType[] = ["DAILY", "WEEKDAYS", "FLEXIBLE_WEEKLY", "MONTHLY", "CUSTOM_DATES"];

export function RoutineForm({ today, goals, routine }: { today: string; goals: { id: string; title: string }[]; routine?: Routine }) {
  const router = useRouter();
  const nextKey = useRef(1000);
  const [name, setName] = useState(routine?.name ?? "");
  const [rule, setRule] = useState(routine ? editableRule(routine.rule) : emptyRule());
  const [reminder, setReminder] = useState(toTime(routine?.reminderMinute ?? null));
  const [tasks, setTasks] = useState<Draft[]>(() =>
    routine
      ? routine.tasks.filter((t) => !t.retired).map((t, key) => ({ key, id: t.id, title: t.title, durationMinutes: String(t.durationMinutes ?? ""), targetValue: String(t.targetValue ?? ""), unit: t.unit ?? "" }))
      : [{ key: 0, title: "", durationMinutes: "", targetValue: "", unit: "" }],
  );
  const edit = (key: number, change: Partial<Draft>) => setTasks((all) => all.map((t) => (t.key === key ? { ...t, ...change } : t)));

  const { onSubmit, errors, message, pending } = useForm(routineSchema, async (values) => {
    const { id } = routine ? await api<{ id: string }>("PUT", `/api/routines/${routine.id}`, values) : await api<{ id: string }>("POST", "/api/routines", values);
    toast.success(routine ? "Routine saved" : "Routine created");
    router.push(`/app/routines/${id}`);
    router.refresh();
  });

  return (
    <form
      noValidate
      className="max-w-3xl space-y-4"
      onSubmit={(e) => onSubmit(e, {
        schedule: toSchedule(rule),
        reminderMinute: toMinute(reminder),
        // A single unnamed task takes the routine's name.
        tasks: tasks.map(({ id, title, durationMinutes, targetValue, unit }) => ({ ...(id && { id }), title: title.trim() || (tasks.length === 1 ? name : ""), durationMinutes, targetValue, unit })),
      })}
    >
      <FormAlert>{message}</FormAlert>
      <Card className="space-y-4">
        <Field label="Name" name="name" error={errors.name}>{(c) => <Input {...c} required maxLength={120} placeholder="Gym" value={name} onChange={(e) => setName(e.target.value)} />}</Field>
        <Field label="Description" name="description" optional error={errors.description}>{(c) => <Textarea {...c} maxLength={2000} defaultValue={routine?.description ?? ""} />}</Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Category" name="category" hint="Time on Learning routines counts as learning hours.">{(c) => <Select {...c} defaultValue={routine?.category ?? "OTHER"}><Options of={CATEGORIES} /></Select>}</Field>
          <Field label="Goal it supports" name="goalId" optional error={errors.goalId}>
            {(c) => <Select {...c} defaultValue={routine?.goal?.id ?? ""}><option value="">None</option>{goals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}</Select>}
          </Field>
        </div>
      </Card>
      <Card className="space-y-4">
        <div>
          <CardTitle>Schedule</CardTitle>
          {routine && <CardDescription>A new schedule applies from today. Earlier days keep the old one.</CardDescription>}
        </div>
        <ScheduleFields value={rule} onChange={setRule} types={TYPES} errors={errors} path="schedule" />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Start date" name="startDate" error={errors.startDate}>{(c) => <Input {...c} type="date" defaultValue={routine?.startDate ?? today} />}</Field>
          <Field label="End date" name="endDate" optional error={errors.endDate}>{(c) => <Input {...c} type="date" defaultValue={routine?.endDate ?? ""} />}</Field>
          <Field label="Reminder" path="reminderMinute" optional hint="Turn on notifications in Settings to get it on this device." error={errors.reminderMinute}>{(c) => <Input {...c} type="time" value={reminder} onChange={(e) => setReminder(e.target.value)} />}</Field>
        </div>
      </Card>
      <Card>
        <CardTitle>Tasks</CardTitle>
        <CardDescription>Each task is ticked off on its own and earns 10 points. With one task, you can leave its name empty.</CardDescription>
        <ul className="mt-4 divide-y">
          {tasks.map((t, i) => (
            <li key={t.key} className="py-4 first:pt-0">
              <div className="flex items-end gap-2">
                <Field label={`Task ${i + 1}`} path={`tasks.${i}.title`} className="min-w-0 flex-1" error={tasks.length === 1 && !t.title ? undefined : errors[`tasks.${i}.title`]}>
                  {(c) => <Input {...c} maxLength={120} value={t.title} placeholder={tasks.length === 1 ? name || "Same as the routine" : ""} onChange={(e) => edit(t.key, { title: e.target.value })} />}
                </Field>
                {tasks.length > 1 && <Button variant="ghost" size="icon" aria-label={`Remove task ${i + 1}`} onClick={() => setTasks((all) => all.filter((x) => x.key !== t.key))}><Trash2 aria-hidden /></Button>}
              </div>
              <div className="mt-3 grid grid-cols-3 gap-3">
                <Field label="Minutes" path={`tasks.${i}.durationMinutes`} error={errors[`tasks.${i}.durationMinutes`]}>{(c) => <Input {...c} type="number" inputMode="numeric" min={1} value={t.durationMinutes} onChange={(e) => edit(t.key, { durationMinutes: e.target.value })} />}</Field>
                <Field label="Target" path={`tasks.${i}.targetValue`} error={errors[`tasks.${i}.targetValue`]}>{(c) => <Input {...c} type="number" inputMode="decimal" min={0} step="any" value={t.targetValue} onChange={(e) => edit(t.key, { targetValue: e.target.value })} />}</Field>
                <Field label="Unit" path={`tasks.${i}.unit`} error={errors[`tasks.${i}.unit`]}>{(c) => <Input {...c} maxLength={20} placeholder="pages" value={t.unit} onChange={(e) => edit(t.key, { unit: e.target.value })} />}</Field>
              </div>
            </li>
          ))}
        </ul>
        {errors.tasks && <p data-error className="text-sm font-medium text-destructive">{errors.tasks}</p>}
        {tasks.length < 20 && <Button variant="outline" onClick={() => setTasks((all) => [...all, { key: nextKey.current++, title: "", durationMinutes: "", targetValue: "", unit: "" }])}><Plus aria-hidden /> Add another task</Button>}
      </Card>
      <div className="flex gap-2">
        <Button type="submit" loading={pending}>{routine ? "Save routine" : "Create routine"}</Button>
        <Button variant="ghost" onClick={() => router.back()}>Cancel</Button>
      </div>
    </form>
  );
}
