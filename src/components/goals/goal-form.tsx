"use client";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, Options, Select, Textarea } from "@/components/ui/input";
import { FormAlert } from "@/components/ui/states";
import { useForm } from "@/hooks/use-form";
import { api } from "@/lib/api";
import { CATEGORIES, PRIORITIES, createGoalSchema, updateGoalSchema } from "@/lib/validation/goal";
import type { Goal } from "@/server/services/goals";

/** Creates a goal, or edits the one it is given. */
export function GoalForm({ today, goal, onDone }: { today: string; goal?: Goal; onDone: () => void }) {
  const router = useRouter();
  const schema: z.ZodType = goal ? updateGoalSchema : createGoalSchema;
  const { onSubmit, errors, message, pending } = useForm(schema, async (values) => {
    await (goal ? api("PATCH", `/api/goals/${goal.id}`, values) : api("POST", "/api/goals", values));
    toast.success(goal ? "Goal saved" : "Goal added");
    onDone();
    router.refresh();
  });
  return (
    <form noValidate onSubmit={onSubmit} className="space-y-4">
      <FormAlert>{message}</FormAlert>
      <Field label="Name" name="title" error={errors.title}>{(c) => <Input {...c} required maxLength={120} placeholder="Read 12 books" defaultValue={goal?.title} />}</Field>
      <Field label="Why it matters" name="description" optional error={errors.description}>{(c) => <Textarea {...c} maxLength={2000} defaultValue={goal?.description ?? ""} />}</Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Category" name="category">{(c) => <Select {...c} defaultValue={goal?.category ?? "OTHER"}><Options of={CATEGORIES} /></Select>}</Field>
        <Field label="Priority" name="priority">{(c) => <Select {...c} defaultValue={goal?.priority ?? "MEDIUM"}><Options of={PRIORITIES} /></Select>}</Field>
        <Field label="Start date" name="startDate" error={errors.startDate}>{(c) => <Input {...c} type="date" defaultValue={goal?.startDate ?? today} required />}</Field>
        <Field label="End date" name="endDate" optional error={errors.endDate}>{(c) => <Input {...c} type="date" defaultValue={goal?.endDate ?? ""} />}</Field>
        <Field label="Target number" name="targetValue" optional error={errors.targetValue}>{(c) => <Input {...c} type="number" inputMode="decimal" min={0} step="any" placeholder="12" defaultValue={goal?.targetValue ?? ""} />}</Field>
        <Field label="Unit" name="unit" optional error={errors.unit}>{(c) => <Input {...c} maxLength={20} placeholder="books" defaultValue={goal?.unit ?? ""} />}</Field>
        <Field label="Progress so far" name="currentValue" error={errors.currentValue}>{(c) => <Input {...c} type="number" inputMode="decimal" min={0} step="any" defaultValue={goal?.currentValue ?? 0} />}</Field>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <DialogClose asChild><Button variant="ghost">Cancel</Button></DialogClose>
        <Button type="submit" loading={pending}>{goal ? "Save goal" : "Add goal"}</Button>
      </div>
    </form>
  );
}

/** Open state lives in the address (?new=1), so any "add" button in the app can open it. */
export function NewGoalDialog({ open, today }: { open: boolean; today: string }) {
  const router = useRouter();
  const setOpen = (next: boolean) => router.replace(next ? "/app/goals?new=1" : "/app/goals", { scroll: false });
  return (
    <>
      <Button onClick={() => setOpen(true)}>New goal</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="New goal" description="Add a number to reach if you want to see a progress bar.">
          <GoalForm today={today} onDone={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}
