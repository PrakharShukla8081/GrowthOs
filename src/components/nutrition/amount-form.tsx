"use client";
import { Minus, Plus } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FormAlert } from "@/components/ui/states";
import { ApiError, api } from "@/lib/api";
import { formatNumber } from "@/lib/format";
import { UNITS, scale } from "@/lib/nutrition";
import type { Food } from "@/server/services/food";
import { MacroList, kcal } from "./macros";
import type { MealChoice } from "./meal-fields";
import { Quality } from "./quality";

type Option = { key: string; label: string; measure: unknown; perUnit: number; start: number; step: number };

/** Every way this food can be measured. `perUnit` turns one of them into the food's base unit. */
function optionsFor(food: Food): Option[] {
  if (food.kind === "custom") {
    const unit = UNITS[food.baseUnit];
    const serving = { key: "SERVING", label: `Serving of ${formatNumber(food.baseQuantity)} ${unit}`, measure: "SERVING", perUnit: food.baseQuantity, start: 1, step: 0.5 };
    return food.baseUnit === "G" || food.baseUnit === "ML" ? [serving, { key: "BASE", label: unit === "g" ? "Grams" : "Millilitres", measure: "BASE", perUnit: 1, start: food.baseQuantity, step: 10 }] : [serving];
  }
  return [
    ...food.portions.map((p) => ({ key: p.id, label: `${p.label} (${formatNumber(p.grams)} g)`, measure: { portionId: p.id }, perUnit: p.grams, start: 1, step: 0.5 })),
    { key: "G", label: "Grams", measure: "G", perUnit: 1, start: 100, step: 10 },
    ...(food.gramsPerMl ? [{ key: "ML", label: "Millilitres", measure: "ML", perUnit: food.gramsPerMl, start: 200, step: 50 }] : []),
  ];
}

export function AmountForm({ food, date, meal, onAdded }: { food: Food; date: string; meal: MealChoice; onAdded: () => void }) {
  const options = optionsFor(food);
  const [key, setKey] = useState((options.find((o) => /medium|regular/i.test(o.label)) ?? options[0]!).key);
  const option = options.find((o) => o.key === key)!;
  const [quantity, setQuantity] = useState(String(option.start));
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  // The same key is used if this save has to be repeated, so the food can't be added twice.
  const clientKey = useRef(crypto.randomUUID());
  const amount = Number(quantity);
  const valid = Number.isFinite(amount) && amount > 0;
  const preview = valid ? scale(food, amount * option.perUnit, food.baseQuantity) : null;

  async function add() {
    if (!valid) return setError("Enter an amount above 0");
    setPending(true);
    setError("");
    try {
      await api("POST", "/api/food-logs", { date, meal: meal.meal, customMealName: meal.customMealName, clientKey: clientKey.current, entries: [{ kind: food.kind, id: food.id, quantity: amount, measure: option.measure }] });
      toast.success(`${food.name} added`);
      onAdded();
    } catch (e) {
      setError(e instanceof ApiError ? (Object.values(e.fields)[0] ?? e.message) : "Couldn't add the food. Please try again.");
      setPending(false);
    }
  }
  const change = (by: number) => setQuantity(String(Math.max(option.step, Math.round((amount + by) * 100) / 100 || option.start)));

  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Measure</legend>
        <div className="flex flex-wrap gap-2">
          {options.map((o) => (
            <label key={o.key} className="cursor-pointer">
              <input type="radio" name="measure" className="peer sr-only" checked={o.key === key} onChange={() => { setKey(o.key); setQuantity(String(o.start)); }} />
              <span className="flex min-h-11 items-center rounded-control border border-input/60 px-3 py-1.5 text-sm peer-checked:border-primary peer-checked:bg-primary-soft peer-checked:font-medium peer-checked:text-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary">{o.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="How many" path="quantity">
        {(c) => (
          <div className="flex gap-2">
            <Button variant="outline" size="icon" aria-label="Less" onClick={() => change(-option.step)}><Minus aria-hidden /></Button>
            <Input {...c} type="number" inputMode="decimal" min={0} step="any" className="text-center" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
            <Button variant="outline" size="icon" aria-label="More" onClick={() => change(option.step)}><Plus aria-hidden /></Button>
          </div>
        )}
      </Field>
      <div className="rounded-control bg-surface-2 p-4" aria-live="polite">
        <p className="mb-3 flex items-center justify-between gap-3"><span className="font-display text-2xl font-semibold">{preview ? kcal(preview.calories) : "–"}</span><Quality of={food.quality} /></p>
        {preview && <MacroList v={preview} />}
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer py-1 font-medium text-primary">Where this comes from</summary>
        <p className="mt-1 break-words text-muted-foreground">{food.source}</p>
        {food.quality !== "own" && <p className="mt-1 text-muted-foreground">{food.quality === "recipe" ? "Home recipes differ, so treat this as a guide." : "Values are for a standard US survey recipe. Your own cooking may differ."}</p>}
      </details>
      <FormAlert>{error}</FormAlert>
      <Button className="w-full" loading={pending} onClick={add}>Add to diary</Button>
    </div>
  );
}
