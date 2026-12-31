import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import { AddFood } from "@/components/nutrition/add-food";
import { kcal } from "@/components/nutrition/macros";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/states";
import { addDays, formatLocalDate, hourIn } from "@/lib/dates";
import { MEALS, type Meal } from "@/lib/nutrition";
import { aiEnabled } from "@/server/ai/gemini";
import { remainingToday } from "@/server/ai/usage";
import { getClock } from "@/server/services/activity";
import { getDiary, listCustomFoods, recentFoods } from "@/server/services/food";
import { getProfile } from "@/server/services/profile";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Add food" };

export default async function AddFoodPage({ searchParams }: PageProps<"/app/nutrition/add">) {
  const user = await requireUser();
  const [clock, profile, query] = await Promise.all([getClock(user.id), getProfile(user.id), searchParams]);
  const parsed = z.iso.date().safeParse(query.date);
  const date = parsed.success && parsed.data >= "2000-01-01" && parsed.data <= addDays(clock.today, 1) ? parsed.data : clock.today;
  const hour = hourIn(clock.timezone);
  const guess: Meal = hour < 11 ? "BREAKFAST" : hour < 16 ? "LUNCH" : hour < 19 ? "SNACKS" : "DINNER";
  const meal = typeof query.meal === "string" && Object.hasOwn(MEALS, query.meal) ? (query.meal as Meal) : guess;
  const [recent, own, diary, scans] = await Promise.all([recentFoods(user.id, clock.today), listCustomFoods(user.id), getDiary(user.id, date), remainingToday(user.id, "FOOD_SCAN", clock.today)]);
  return (
    <>
      <PageHeader title="Add food" description={`${formatLocalDate(date, { weekday: "long", day: "numeric", month: "long" })}. ${kcal(diary.totals.calories)} logged so far.`} action={<Button asChild variant="outline"><Link href={`/app/nutrition?date=${date}`}>Back to diary</Link></Button>} />
      <AddFood date={date} meal={meal} customName={typeof query.name === "string" ? query.name.slice(0, 40) : ""} recent={recent} own={own} startTab={query.tab === "photo" ? "photo" : "search"} ai={{ enabled: aiEnabled(), allowed: profile.aiAllowed, left: scans.left }} />
    </>
  );
}
