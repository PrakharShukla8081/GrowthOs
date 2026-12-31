"use client";
import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PLATE, plateTotal } from "@/lib/plate";

const MAX = 9;

export function PlateCounter() {
  const [counts, setCounts] = useState<number[]>(PLATE.map((f) => f.start));
  const change = (i: number, by: number) => setCounts((c) => c.map((n, j) => (j === i ? Math.min(MAX, Math.max(0, n + by)) : n)));
  return (
    <div className="rounded-card border bg-background p-5 sm:p-7">
      <p aria-live="polite" className="font-display text-6xl font-semibold tracking-tight tabular-nums">
        {plateTotal(counts).toLocaleString("en-IN")} <span className="text-2xl text-muted-foreground">kcal</span>
      </p>
      <ul className="mt-5 divide-y border-t">
        {PLATE.map((f, i) => (
          <li key={f.food} className="flex items-center gap-2 py-2.5">
            <div className="mr-auto min-w-0">
              <p className="font-medium">{f.label}</p>
              <p className="text-sm text-muted-foreground">{f.portion}</p>
            </div>
            <Button variant="outline" size="icon" aria-label={`Less ${f.label}`} disabled={counts[i] === 0} onClick={() => change(i, -1)}><Minus /></Button>
            <span className="w-7 text-center font-medium tabular-nums">{counts[i]}</span>
            <Button variant="outline" size="icon" aria-label={`More ${f.label}`} disabled={counts[i] === MAX} onClick={() => change(i, 1)}><Plus /></Button>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-muted-foreground">Values from USDA food data. Your kitchen will differ, so treat the total as a guide.</p>
    </div>
  );
}
