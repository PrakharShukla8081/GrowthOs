"use client";
import { Field } from "@/components/ui/field";
import { Input, Options, Select } from "@/components/ui/input";
import { MEALS, type Meal } from "@/lib/nutrition";

export type MealChoice = { meal: Meal; customMealName: string };
export function MealFields({ value, onChange, error }: { value: MealChoice; onChange: (v: MealChoice) => void; error?: string }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Meal" path="meal">{(c) => <Select {...c} value={value.meal} onChange={(e) => onChange({ ...value, meal: e.target.value as Meal })}><Options of={MEALS} /></Select>}</Field>
      {value.meal === "CUSTOM" && <Field label="Meal name" path="customMealName" error={error}>{(c) => <Input {...c} maxLength={40} placeholder="Pre-workout" value={value.customMealName} onChange={(e) => onChange({ ...value, customMealName: e.target.value })} />}</Field>}
    </div>
  );
}
