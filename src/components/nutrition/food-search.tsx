"use client";
import { ChevronRight, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Select } from "@/components/ui/input";
import { FormAlert, Skeleton } from "@/components/ui/states";
import { ApiError, api } from "@/lib/api";
import { formatNumber } from "@/lib/format";
import { FOOD_CATEGORIES, UNITS } from "@/lib/nutrition";
import type { Food } from "@/server/services/food";
import { AmountForm } from "./amount-form";
import { kcal } from "./macros";
import type { MealChoice } from "./meal-fields";
import { Quality } from "./quality";

type Page = { foods: Food[]; more: boolean };

export function FoodList({ foods, onPick }: { foods: Food[]; onPick: (f: Food) => void }) {
  return (
    <ul className="divide-y">
      {foods.map((f) => (
        <li key={f.kind + f.id}>
          <button type="button" onClick={() => onPick(f)} className="flex min-h-16 w-full items-center gap-3 py-2.5 text-left">
            <span className="min-w-0 flex-1">
              <span className="block break-words font-medium">{f.name}</span>
              <span className="block text-sm text-muted-foreground">{kcal(f.calories)} in {formatNumber(f.baseQuantity)} {UNITS[f.baseUnit]}</span>
            </span>
            <Quality of={f.quality} />
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Opens the amount sheet for a picked food. */
export function AddSheet({ food, date, meal, onClose }: { food: Food | null; date: string; meal: MealChoice; onClose: () => void }) {
  const router = useRouter();
  return (
    <Dialog open={food !== null} onOpenChange={(o) => !o && onClose()}>
      {food && <DialogContent title={food.name}><AmountForm key={food.id} food={food} date={date} meal={meal} onAdded={() => { onClose(); router.refresh(); }} /></DialogContent>}
    </Dialog>
  );
}

export function FoodSearch({ recent, date, meal }: { recent: Food[]; date: string; meal: MealChoice }) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [result, setResult] = useState<(Page & { page: number }) | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [error, setError] = useState("");
  const [picked, setPicked] = useState<Food | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef(0);

  /** Waits for a pause in typing. Answers that arrive late are ignored. */
  function search(text: string, cat: string, page = 1) {
    clearTimeout(timer.current);
    const run = ++latest.current;
    if (!text.trim() && !cat) {
      setResult(null);
      setState("idle");
      return;
    }
    setState("loading");
    timer.current = setTimeout(async () => {
      try {
        const data = await api<Page>("GET", `/api/foods?${new URLSearchParams({ q: text.trim(), category: cat, page: String(page) })}`);
        if (run !== latest.current) return;
        setResult((old) => ({ ...data, page, foods: page > 1 && old ? [...old.foods, ...data.foods] : data.foods }));
        setState("idle");
      } catch (e) {
        if (run !== latest.current) return;
        setError(e instanceof ApiError ? e.message : "Search didn't work. Please try again.");
        setState("error");
      }
    }, page > 1 ? 0 : 250);
  }

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-[1fr_14rem]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input type="search" aria-label="Search foods" placeholder="Search: roti, dal, anda, dosa" className="pl-9" value={q} maxLength={80} onChange={(e) => { setQ(e.target.value); search(e.target.value, category); }} />
        </div>
        <Select aria-label="Category" value={category} onChange={(e) => { setCategory(e.target.value); search(q, e.target.value); }}>
          <option value="">All categories</option>
          {FOOD_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </Select>
      </div>
      <div className="mt-4" aria-busy={state === "loading"}>
        {state === "error" && <FormAlert>{error}</FormAlert>}
        {state === "loading" && !result && <div className="space-y-3">{[1, 2, 3, 4].map((n) => <Skeleton key={n} className="h-12" />)}</div>}
        {!result && state === "idle" && (recent.length > 0 ? (
          <><h2 className="mb-1 text-sm font-medium text-muted-foreground">You often log</h2><FoodList foods={recent} onPick={setPicked} /></>
        ) : <p className="text-muted-foreground">Type a food, or choose a category to browse.</p>)}
        {result && (result.foods.length > 0 ? (
          <>
            <p role="status" className="sr-only">{result.foods.length} foods shown</p>
            <FoodList foods={result.foods} onPick={setPicked} />
            {result.more && <Button variant="outline" className="mt-3 w-full" loading={state === "loading"} onClick={() => search(q, category, result.page + 1)}>Show more</Button>}
          </>
        ) : (
          <p role="status" className="text-muted-foreground">Nothing found for &quot;{q}&quot;. You can <Link href="/app/nutrition/foods?new=1" className="font-medium text-primary underline underline-offset-4">add it as your own food</Link>.</p>
        ))}
      </div>
      <AddSheet food={picked} date={date} meal={meal} onClose={() => setPicked(null)} />
    </>
  );
}
