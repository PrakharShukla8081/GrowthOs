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
import { useForm } from "@/hooks/use-form";
import { api } from "@/lib/api";
import { customFoodSchema } from "@/lib/validation/food";
import type { Food } from "@/server/services/food";

function CustomFoodForm({ food, onDone }: { food?: Food; onDone: () => void }) {
  const router = useRouter();
  const { onSubmit, errors, message, pending } = useForm(customFoodSchema, async (values) => {
    await (food ? api("PUT", `/api/custom-foods/${food.id}`, values) : api("POST", "/api/custom-foods", values));
    toast.success("Food saved");
    onDone();
    router.refresh();
  });
  const number = { type: "number", inputMode: "decimal", min: 0, step: "any" } as const;
  return (
    <form noValidate onSubmit={onSubmit} className="space-y-4">
      <FormAlert>{message}</FormAlert>
      <Field label="Food" name="name" error={errors.name}>{(c) => <Input {...c} maxLength={120} placeholder="Homemade kheer" defaultValue={food?.name} />}</Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Serving size" name="baseQuantity" error={errors.baseQuantity}>{(c) => <Input {...c} {...number} placeholder="150" defaultValue={food?.baseQuantity} />}</Field>
        <Field label="Unit" name="baseUnit">{(c) => <Select {...c} defaultValue={food?.baseUnit ?? "G"}><Options of={{ G: "grams", ML: "millilitres", PIECE: "pieces", SERVING: "servings" }} /></Select>}</Field>
      </div>
      <p className="text-sm text-muted-foreground">Enter the values for that serving. They are often on the packet.</p>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Calories (kcal)" name="calories" error={errors.calories}>{(c) => <Input {...c} {...number} defaultValue={food?.calories} />}</Field>
        <Field label="Protein (g)" name="proteinG" optional error={errors.proteinG}>{(c) => <Input {...c} {...number} defaultValue={food?.proteinG ?? ""} />}</Field>
        <Field label="Carbs (g)" name="carbsG" optional error={errors.carbsG}>{(c) => <Input {...c} {...number} defaultValue={food?.carbsG ?? ""} />}</Field>
        <Field label="Fat (g)" name="fatG" optional error={errors.fatG}>{(c) => <Input {...c} {...number} defaultValue={food?.fatG ?? ""} />}</Field>
      </div>
      <Button type="submit" className="w-full" loading={pending}>Save food</Button>
    </form>
  );
}
export function NewCustomFood({ open }: { open: boolean }) {
  const router = useRouter();
  const setOpen = (o: boolean) => router.replace(o ? "/app/nutrition/foods?new=1" : "/app/nutrition/foods", { scroll: false });
  return (
    <>
      <Button onClick={() => setOpen(true)}><Plus aria-hidden /> New food</Button>
      <Dialog open={open} onOpenChange={setOpen}><DialogContent title="New food" description="Only you can see the foods you add."><CustomFoodForm onDone={() => setOpen(false)} /></DialogContent></Dialog>
    </>
  );
}
export function CustomFoodActions({ food }: { food: Food }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex shrink-0">
      <Button variant="ghost" size="icon" aria-label={`Edit ${food.name}`} onClick={() => setOpen(true)}><Pencil aria-hidden /></Button>
      <Dialog open={open} onOpenChange={setOpen}><DialogContent title="Edit food" description="Days you've already logged keep their old values."><CustomFoodForm food={food} onDone={() => setOpen(false)} /></DialogContent></Dialog>
      <ConfirmDelete trigger={<Button variant="ghost" size="icon" aria-label={`Delete ${food.name}`}><Trash2 aria-hidden /></Button>} title="Delete this food?" text={`"${food.name}" will leave your list. Diary entries that used it are kept.`} action="Delete food" path={`/api/custom-foods/${food.id}`} done="Food deleted" />
    </div>
  );
}
