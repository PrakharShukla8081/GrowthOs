"use client";
import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAction } from "@/hooks/use-action";
import { scale, unitName } from "@/lib/nutrition";
import type { FoodLogEntry } from "@/server/services/food";
import { kcal, macroText } from "./macros";
import { MealFields } from "./meal-fields";

export function EntryActions({ entry }: { entry: FoodLogEntry }) {
  const { run, pending } = useAction();
  const [open, setOpen] = useState(false);
  return (
    <div className="flex shrink-0">
      <Button variant="ghost" size="icon" aria-label={`Edit ${entry.name}`} onClick={() => setOpen(true)}><Pencil aria-hidden /></Button>
      <Button variant="ghost" size="icon" aria-label={`Delete ${entry.name}`} disabled={pending} onClick={() => void run("DELETE", `/api/food-logs/${entry.id}`, undefined, `${entry.name} removed`)}><Trash2 aria-hidden /></Button>
      <Dialog open={open} onOpenChange={setOpen}>{open && <DialogContent title={entry.name}><EditEntry entry={entry} onDone={() => setOpen(false)} /></DialogContent>}</Dialog>
    </div>
  );
}

function EditEntry({ entry, onDone }: { entry: FoodLogEntry; onDone: () => void }) {
  const { run, pending } = useAction();
  const [quantity, setQuantity] = useState(String(entry.quantity));
  const [meal, setMeal] = useState({ meal: entry.meal, customMealName: entry.customMealName ?? "" });
  const [error, setError] = useState("");
  const n = Number(quantity);
  const preview = n > 0 ? scale(entry, n, entry.quantity) : null;
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!(n > 0)) return setError("Enter an amount above 0");
        if (await run("PUT", `/api/food-logs/${entry.id}`, { quantity: n, ...meal }, "Entry saved")) onDone();
      }}
    >
      <Field label={`Quantity (${unitName(entry)})`} path="quantity" error={error}>{(c) => <Input {...c} type="number" inputMode="decimal" min={0} step="any" value={quantity} onChange={(e) => { setQuantity(e.target.value); setError(""); }} />}</Field>
      <MealFields value={meal} onChange={setMeal} />
      {preview && <p className="rounded-control bg-surface-2 p-3 text-sm" aria-live="polite"><span className="font-semibold">{kcal(preview.calories)}.</span> {macroText(preview)}</p>}
      <Button type="submit" className="w-full" loading={pending}>Save entry</Button>
    </form>
  );
}
