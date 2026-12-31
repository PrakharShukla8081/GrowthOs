"use client";
import Link from "next/link";
import { useState } from "react";
import { ConsentCard } from "@/components/assistant/consent-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { Meal } from "@/lib/nutrition";
import { cn } from "@/lib/utils";
import type { Food } from "@/server/services/food";
import { AddSheet, FoodList, FoodSearch } from "./food-search";
import { MealFields } from "./meal-fields";
import { PhotoScan } from "./photo-scan";

export function AddFood({ date, meal: start, customName, recent, own, ai, startTab }: {
  date: string; meal: Meal; customName: string; recent: Food[]; own: Food[]; startTab: "search" | "photo"; ai: { enabled: boolean; allowed: boolean; left: number };
}) {
  const [meal, setMeal] = useState({ meal: start, customMealName: customName });
  const [tab, setTab] = useState<"search" | "own" | "photo">(startTab);
  const [picked, setPicked] = useState<Food | null>(null);
  const unnamed = meal.meal === "CUSTOM" && !meal.customMealName.trim();
  const tabs = [["search", "Search"], ["own", `My foods (${own.length})`], ["photo", "Photo"]] as const;
  return (
    <div className="max-w-3xl space-y-4">
      <Card><MealFields value={meal} onChange={setMeal} error={unnamed ? "Name the meal first" : undefined} /></Card>
      <Card>
        <div role="group" aria-label="How to add food" className="mb-5 grid grid-cols-3 gap-1.5">
          {tabs.map(([key, label]) => (
            <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)} className={cn("min-h-11 rounded-control border px-2 text-sm font-medium", tab === key ? "border-primary bg-primary-soft text-primary" : "text-muted-foreground hover:text-foreground")}>{label}</button>
          ))}
        </div>
        <div className={cn(unnamed && "pointer-events-none opacity-50")} inert={unnamed}>
          {tab === "search" && <FoodSearch recent={recent} date={date} meal={meal} />}
          {tab === "own" && (
            <>
              {own.length === 0 ? <p className="text-muted-foreground">Foods you add yourself are kept here for next time.</p> : <FoodList foods={own} onPick={setPicked} />}
              <Button asChild variant="outline" className="mt-4"><Link href="/app/nutrition/foods">{own.length === 0 ? "Add a food" : "Manage my foods"}</Link></Button>
              <AddSheet food={picked} date={date} meal={meal} onClose={() => setPicked(null)} />
            </>
          )}
          {tab === "photo" && (!ai.enabled ? <p className="text-muted-foreground">Photo estimates aren&apos;t set up on this server yet. You can search for the food instead.</p> : !ai.allowed ? <ConsentCard /> : <PhotoScan date={date} meal={meal} left={ai.left} />)}
        </div>
      </Card>
    </div>
  );
}
