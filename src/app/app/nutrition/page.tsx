import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import { EntryActions } from "@/components/nutrition/entry-actions";
import { MacroList, kcal, macroText } from "@/components/nutrition/macros";
import { Quality } from "@/components/nutrition/quality";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress";
import { PageHeader } from "@/components/ui/states";
import { addDays, formatLocalDate } from "@/lib/dates";
import { formatNumber } from "@/lib/format";
import { unitName } from "@/lib/nutrition";
import { getClock } from "@/server/services/activity";
import { getDiary } from "@/server/services/food";
import { getProfile } from "@/server/services/profile";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Nutrition" };

export default async function NutritionPage({ searchParams }: PageProps<"/app/nutrition">) {
  const user = await requireUser();
  const [{ today }, profile, query] = await Promise.all([getClock(user.id), getProfile(user.id), searchParams]);
  const parsed = z.iso.date().safeParse(query.date);
  const date = parsed.success && parsed.data >= "2000-01-01" && parsed.data <= addDays(today, 1) ? parsed.data : today;
  const diary = await getDiary(user.id, date);
  const target = profile.dailyCalorieTarget;
  const eaten = Math.round(diary.totals.calories);
  const addHref = (meal: string, name?: string) => `/app/nutrition/add?${new URLSearchParams({ meal, date, ...(name && { name }) })}`;
  const day = date === today ? "Today" : date === addDays(today, -1) ? "Yesterday" : date === addDays(today, 1) ? "Tomorrow" : formatLocalDate(date, { weekday: "short", day: "numeric", month: "short" });
  return (
    <>
      <PageHeader title="Nutrition" action={<Button asChild variant="outline"><Link href="/app/nutrition/foods">My foods</Link></Button>} />
      <div className="mb-4 flex items-center gap-2">
        <Button asChild variant="outline" size="icon"><Link href={`/app/nutrition?date=${addDays(date, -1)}`} aria-label="Previous day" scroll={false}><ChevronLeft aria-hidden /></Link></Button>
        <h2 className="min-w-0 flex-1 text-center text-lg font-semibold">{day}<span className="sr-only">, {formatLocalDate(date)}</span></h2>
        {date <= today ? <Button asChild variant="outline" size="icon"><Link href={`/app/nutrition?date=${addDays(date, 1)}`} aria-label="Next day" scroll={false}><ChevronRight aria-hidden /></Link></Button> : <span className="size-11 md:size-10" />}
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_1.6fr]">
        <Card>
          <CardTitle>Total</CardTitle>
          <p className="mt-2 font-display text-4xl font-semibold tracking-tight">{formatNumber(eaten)}<span className="ml-1.5 font-sans text-base font-normal text-muted-foreground">kcal{target !== null && ` of ${formatNumber(target)}`}</span></p>
          {target !== null ? (
            <div className="mt-4">
              <ProgressBar percent={Math.min(100, Math.floor((eaten / target) * 100))} label="Calories against your target" />
              <p className="mt-2 text-sm">{eaten <= target ? `${formatNumber(target - eaten)} kcal remaining` : `${formatNumber(eaten - target)} kcal above your target`}</p>
              <p className="mt-1 text-sm text-muted-foreground">The target is a number you set, not medical advice.</p>
            </div>
          ) : <p className="mt-2 text-sm text-muted-foreground">Set a daily target in your <Link href="/app/profile" className="font-medium text-primary underline underline-offset-4">profile</Link> to see what remains.</p>}
          <div className="mt-5 border-t pt-4"><MacroList v={diary.totals} /></div>
          {diary.totals.missingMacros && <p className="mt-3 text-sm text-muted-foreground">Some foods have no macro values, so the real totals are higher.</p>}
        </Card>
        <div className="space-y-4">
          {diary.meals.map((m) => (
            <Card key={m.key + m.name}>
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0"><CardTitle className="break-words">{m.name}</CardTitle>{m.entries.length > 0 && <p className="text-sm text-muted-foreground">{kcal(m.totals.calories)}</p>}</div>
                <Button asChild variant="outline"><Link href={addHref(m.key, m.key === "CUSTOM" ? m.name : undefined)} aria-label={`Add food to ${m.name}`}><Plus aria-hidden /> Add</Link></Button>
              </div>
              {m.entries.length > 0 && (
                <ul className="mt-2 divide-y">
                  {m.entries.map((e) => (
                    <li key={e.id} className="flex items-center gap-2 py-3 last:pb-0">
                      <div className="min-w-0 flex-1">
                        <p className="break-words font-medium">{e.name}</p>
                        <p className="break-words text-sm text-muted-foreground">{formatNumber(e.quantity)}{e.portionLabel ? " × " : " "}{unitName(e)}, {kcal(e.calories)}</p>
                        <p className="text-sm text-muted-foreground">{macroText(e)}</p>
                        {e.source !== "REFERENCE" && <div className="mt-1.5"><Quality of={e.source} /></div>}
                      </div>
                      <EntryActions entry={e} />
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          ))}
          <Button asChild variant="ghost"><Link href={addHref("CUSTOM")}><Plus aria-hidden /> Add another meal</Link></Button>
        </div>
      </div>
    </>
  );
}
