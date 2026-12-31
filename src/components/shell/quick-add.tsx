"use client";
import { BookOpen, Dumbbell, Plus, Repeat2, Scale, Target, Utensils } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FormAlert } from "@/components/ui/states";
import { useForm } from "@/hooks/use-form";
import { api } from "@/lib/api";
import { quickTaskSchema } from "@/lib/validation/routine";

const LINKS = [
  { href: "/app/nutrition/add", label: "Log food", icon: Utensils },
  { href: "/app/routines/new", label: "New routine", icon: Repeat2 },
  { href: "/app/goals?new=1", label: "New goal", icon: Target },
  { href: "/app/fitness?view=weight&new=1", label: "Log weight", icon: Scale },
  { href: "/app/fitness?view=workouts&new=1", label: "Log workout", icon: Dumbbell },
  { href: "/app/notes/new", label: "New note", icon: BookOpen },
];

export function QuickAdd({ today, variant }: { today: string; variant: "tab" | "button" }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { onSubmit, errors, message, pending } = useForm(quickTaskSchema, async (values) => {
    await api("POST", "/api/tasks", values);
    toast.success("Task added");
    setOpen(false);
    router.refresh();
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {variant === "button" ? (
          <Button className="mr-2 hidden lg:inline-flex"><Plus aria-hidden /> Add</Button>
        ) : (
          <button type="button" aria-label="Add" className="flex h-16 items-center justify-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground"><Plus className="size-6" aria-hidden /></span>
          </button>
        )}
      </DialogTrigger>
      <DialogContent title="Add a task" description="For something you'll do once. Use a routine for things that repeat.">
        <form noValidate onSubmit={onSubmit} className="space-y-4">
          <FormAlert>{message}</FormAlert>
          <Field label="Task" name="title" error={errors.title}>{(c) => <Input {...c} maxLength={120} placeholder="Call the bank" />}</Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Day" name="date" error={errors.date}>{(c) => <Input {...c} type="date" defaultValue={today} />}</Field>
            <Field label="Minutes" name="durationMinutes" optional error={errors.durationMinutes}>{(c) => <Input {...c} type="number" inputMode="numeric" min={1} />}</Field>
          </div>
          <Button type="submit" className="w-full" loading={pending}>Add task</Button>
        </form>
        <p className="mb-2 mt-6 text-sm font-medium">Or add something else</p>
        <ul className="grid grid-cols-2 gap-2">
          {LINKS.map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <Link href={href} onClick={() => setOpen(false)} className="flex h-12 items-center gap-2.5 rounded-control border px-3 text-sm font-medium hover:bg-surface-2"><Icon className="size-4.5 text-primary" aria-hidden /> {label}</Link>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
