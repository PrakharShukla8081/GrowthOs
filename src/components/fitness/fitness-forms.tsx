"use client";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDelete } from "@/components/ui/confirm-dialog";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, Options, Select } from "@/components/ui/input";
import { FormAlert } from "@/components/ui/states";
import { useAction } from "@/hooks/use-action";
import { useForm } from "@/hooks/use-form";
import { api } from "@/lib/api";
import { formatLocalDate } from "@/lib/dates";
import { WORKOUT_TYPES, weightSchema, wellnessSchema, workoutSchema } from "@/lib/validation/fitness";
import type { Weight, Wellness, Workout } from "@/server/services/fitness";

/** Dialog opened by ?new=1, so the quick add menu can open it from any page. */
function AddDialog({ open, view, label, title, children }: { open: boolean; view: string; label: string; title: string; children: (close: () => void) => React.ReactNode }) {
  const router = useRouter();
  const setOpen = (next: boolean) => router.replace(`/app/fitness?view=${view}${next ? "&new=1" : ""}`, { scroll: false });
  return (
    <>
      <Button onClick={() => setOpen(true)}><Plus aria-hidden /> {label}</Button>
      <Dialog open={open} onOpenChange={setOpen}><DialogContent title={title}>{children(() => setOpen(false))}</DialogContent></Dialog>
    </>
  );
}

function RowActions({ what, title, text, path, done, children }: { what: string; title: string; text: string; path: string; done: string; children: (close: () => void) => React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex shrink-0">
      <Button variant="ghost" size="icon" aria-label={`Edit ${what}`} onClick={() => setOpen(true)}><Pencil aria-hidden /></Button>
      <Dialog open={open} onOpenChange={setOpen}><DialogContent title={title}>{children(() => setOpen(false))}</DialogContent></Dialog>
      <ConfirmDelete trigger={<Button variant="ghost" size="icon" aria-label={`Delete ${what}`}><Trash2 aria-hidden /></Button>} title="Delete this entry?" text={text} action="Delete entry" path={path} done={done} />
    </div>
  );
}

function WeightForm({ today, entry, onDone }: { today: string; entry?: Weight; onDone: () => void }) {
  const router = useRouter();
  const { onSubmit, errors, message, pending } = useForm(weightSchema, async (values) => {
    await (entry ? api("PUT", `/api/fitness/weight/${entry.id}`, values) : api("POST", "/api/fitness/weight", values));
    toast.success("Weight saved");
    onDone();
    router.refresh();
  });
  return (
    <form noValidate onSubmit={onSubmit} className="space-y-4">
      <FormAlert>{message}</FormAlert>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Weight in kg" name="weightKg" error={errors.weightKg}>{(c) => <Input {...c} type="number" inputMode="decimal" step="0.05" defaultValue={entry?.weightKg} />}</Field>
        <Field label="Date" name="date" error={errors.date}>{(c) => <Input {...c} type="date" max={today} defaultValue={entry?.date ?? today} />}</Field>
      </div>
      {!entry && <p className="text-sm text-muted-foreground">There is one entry per day. Logging the same day again replaces it.</p>}
      <Field label="Note" name="note" optional error={errors.note}>{(c) => <Input {...c} maxLength={500} defaultValue={entry?.note ?? ""} />}</Field>
      <Button type="submit" className="w-full" loading={pending}>Save weight</Button>
    </form>
  );
}
export const AddWeight = ({ open, today }: { open: boolean; today: string }) => (
  <AddDialog open={open} view="weight" label="Log weight" title="Log weight">{(close) => <WeightForm today={today} onDone={close} />}</AddDialog>
);
export const WeightActions = ({ entry, today }: { entry: Weight; today: string }) => (
  <RowActions what={`weight on ${formatLocalDate(entry.date)}`} title="Edit weight" text={`The entry for ${formatLocalDate(entry.date)} will be removed.`} path={`/api/fitness/weight/${entry.id}`} done="Entry deleted">
    {(close) => <WeightForm today={today} entry={entry} onDone={close} />}
  </RowActions>
);

function WorkoutForm({ today, entry, onDone }: { today: string; entry?: Workout; onDone: () => void }) {
  const router = useRouter();
  const [type, setType] = useState<Workout["type"]>(entry?.type ?? "GYM");
  const { onSubmit, errors, message, pending } = useForm(workoutSchema, async (values) => {
    await (entry ? api("PUT", `/api/fitness/workouts/${entry.id}`, values) : api("POST", "/api/fitness/workouts", values));
    toast.success("Workout saved");
    onDone();
    router.refresh();
  });
  return (
    <form noValidate onSubmit={onSubmit} className="space-y-4">
      <FormAlert>{message}</FormAlert>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Activity" name="type">{(c) => <Select {...c} value={type} onChange={(e) => setType(e.target.value as Workout["type"])}><Options of={WORKOUT_TYPES} /></Select>}</Field>
        <Field label="Date" name="date" error={errors.date}>{(c) => <Input {...c} type="date" max={today} defaultValue={entry?.date ?? today} />}</Field>
        {type === "CUSTOM" && <Field label="Name" name="customName" className="col-span-2" error={errors.customName}>{(c) => <Input {...c} maxLength={60} placeholder="Badminton" defaultValue={entry?.customName ?? ""} />}</Field>}
        <Field label="Minutes" name="durationMinutes" error={errors.durationMinutes}>{(c) => <Input {...c} type="number" inputMode="numeric" min={1} defaultValue={entry?.durationMinutes} />}</Field>
        {type !== "GYM" && <Field label="Distance in km" name="distanceKm" optional error={errors.distanceKm}>{(c) => <Input {...c} type="number" inputMode="decimal" step="0.01" min={0} defaultValue={entry?.distanceKm ?? ""} />}</Field>}
      </div>
      <Field label="Notes" name="notes" optional error={errors.notes}>{(c) => <Input {...c} maxLength={500} defaultValue={entry?.notes ?? ""} />}</Field>
      <Button type="submit" className="w-full" loading={pending}>Save workout</Button>
    </form>
  );
}
export const AddWorkout = ({ open, today }: { open: boolean; today: string }) => (
  <AddDialog open={open} view="workouts" label="Log workout" title="Log workout">{(close) => <WorkoutForm today={today} onDone={close} />}</AddDialog>
);
export const WorkoutActions = ({ entry, today }: { entry: Workout; today: string }) => (
  <RowActions what={`workout on ${formatLocalDate(entry.date)}`} title="Edit workout" text="This workout will be removed." path={`/api/fitness/workouts/${entry.id}`} done="Workout deleted">
    {(close) => <WorkoutForm today={today} entry={entry} onDone={close} />}
  </RowActions>
);

function WellnessForm({ date, entry, onDone }: { date: string; entry?: Wellness; onDone?: () => void }) {
  const router = useRouter();
  const { onSubmit, errors, message, pending } = useForm(wellnessSchema, async (values) => {
    await api("PUT", "/api/fitness/wellness", values);
    toast.success("Day saved");
    onDone?.();
    router.refresh();
  });
  return (
    <form noValidate onSubmit={(e) => onSubmit(e, { date })} className="space-y-4">
      <FormAlert>{message}</FormAlert>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Water in ml" name="waterMl" error={errors.waterMl}>{(c) => <Input {...c} type="number" inputMode="numeric" min={0} step={50} defaultValue={entry?.waterMl ?? ""} />}</Field>
        <Field label="Sleep in hours" name="sleepHours" error={errors.sleepHours}>{(c) => <Input {...c} type="number" inputMode="decimal" min={0} step="0.25" placeholder="7.5" defaultValue={entry?.sleepHours ?? ""} />}</Field>
        <Field label="Protein in g" name="proteinG" error={errors.proteinG}>{(c) => <Input {...c} type="number" inputMode="decimal" min={0} step="0.5" defaultValue={entry?.proteinG ?? ""} />}</Field>
      </div>
      <Field label="Note" name="note" optional error={errors.note}>{(c) => <Input {...c} maxLength={500} defaultValue={entry?.note ?? ""} />}</Field>
      <Button type="submit" loading={pending}>Save day</Button>
    </form>
  );
}
export function TodayWellness({ today, entry }: { today: string; entry?: Wellness }) {
  const { run, pending } = useAction();
  return (
    <>
      <div className="mb-5 flex flex-wrap gap-2">
        {[250, 500].map((ml) => <Button key={ml} variant="outline" disabled={pending} onClick={() => void run("POST", "/api/fitness/water", { addMl: ml }, `Added ${ml} ml`)}><Plus aria-hidden /> {ml} ml water</Button>)}
      </div>
      <WellnessForm key={JSON.stringify(entry)} date={today} entry={entry} />
    </>
  );
}
export function EditWellness({ date, entry }: { date: string; entry?: Wellness }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="ghost" size="icon" aria-label={`Edit ${formatLocalDate(date)}`} onClick={() => setOpen(true)}><Pencil aria-hidden /></Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={formatLocalDate(date, { weekday: "long", day: "numeric", month: "long" })} description="Clear every field to remove the day."><WellnessForm date={date} entry={entry} onDone={() => setOpen(false)} /></DialogContent>
      </Dialog>
    </>
  );
}
