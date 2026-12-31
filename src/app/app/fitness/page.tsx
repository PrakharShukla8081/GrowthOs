import { Dumbbell } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { WeightChart } from "@/components/charts/weight-chart";
import { AddWeight, AddWorkout, EditWellness, TodayWellness, WeightActions, WorkoutActions } from "@/components/fitness/fitness-forms";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { LinkTabs } from "@/components/ui/link-tabs";
import { Stat } from "@/components/ui/progress";
import { EmptyState, PageHeader } from "@/components/ui/states";
import { addDays, formatLocalDate } from "@/lib/dates";
import { formatChange, formatKg, formatMinutes, formatNumber } from "@/lib/format";
import { WORKOUT_TYPES } from "@/lib/validation/fitness";
import { getClock } from "@/server/services/activity";
import { getFitness, type FitnessSummary } from "@/server/services/fitness";
import { getProfile } from "@/server/services/profile";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Fitness" };
const VIEWS = { weight: "Weight", workouts: "Workouts", daily: "Water, sleep, protein", summary: "Summary" };
type View = keyof typeof VIEWS;
const none = "No entries";

const SUMMARY: [string, (s: FitnessSummary) => string][] = [
  ["Workouts", (s) => String(s.workouts)],
  ["Active time", (s) => (s.minutes === 0 ? none : formatMinutes(s.minutes))],
  ["By activity", (s) => s.byType.filter((t) => t.count > 0).map((t) => `${WORKOUT_TYPES[t.type]} ${t.count}`).join(", ") || none],
  ["Distance", (s) => (s.distanceKm === 0 ? none : `${formatNumber(s.distanceKm)} km`)],
  ["Weight change", (s) => (s.weightChange === null ? "Needs two entries" : formatChange(s.weightChange))],
  ["Average water", (s) => (s.waterMl === null ? none : `${formatNumber(Math.round(s.waterMl))} ml`)],
  ["Average sleep", (s) => (s.sleepHours === null ? none : formatMinutes(s.sleepHours * 60))],
  ["Average protein", (s) => (s.proteinG === null ? none : `${formatNumber(Math.round(s.proteinG))} g`)],
];

export default async function FitnessPage({ searchParams }: PageProps<"/app/fitness">) {
  const user = await requireUser();
  const [clock, profile, query] = await Promise.all([getClock(user.id), getProfile(user.id), searchParams]);
  const data = await getFitness(user.id, clock);
  const view: View = typeof query.view === "string" && Object.hasOwn(VIEWS, query.view) ? (query.view as View) : "weight";
  const adding = query.new === "1";
  const [latest] = data.weights;
  const first = data.weights.at(-1);
  const target = profile.targetWeightKg;
  const wellness = new Map(data.wellness.map((w) => [w.date, w]));
  return (
    <>
      <PageHeader title="Fitness" description="Weight, workouts and rest." action={view === "weight" ? <AddWeight open={adding} today={clock.today} /> : view === "workouts" ? <AddWorkout open={adding} today={clock.today} /> : undefined} />
      <LinkTabs label="Fitness sections" tabs={(Object.entries(VIEWS) as [View, string][]).map(([key, label]) => ({ href: `/app/fitness?view=${key}`, label, active: key === view }))} />

      {view === "weight" && (
        <div className="space-y-4">
          <dl className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <Stat label="Latest" value={latest ? formatKg(latest.weightKg) : none} sub={latest && formatLocalDate(latest.date)} />
            <Stat label="Since first entry" value={latest && first && latest !== first ? formatChange(latest.weightKg - first.weightKg) : "Needs two entries"} />
            <Stat label="Target" value={target === null ? "Not set" : formatKg(target)} />
            <Stat label="To target" value={target !== null && latest ? formatKg(Math.abs(latest.weightKg - target)) : "Not available"} />
          </dl>
          {target === null && <p className="text-sm text-muted-foreground">Set a target weight in your <Link href="/app/profile" className="font-medium text-primary underline underline-offset-4">profile</Link> to see it on the chart.</p>}
          <WeightChart entries={[...data.weights].reverse()} target={target} />
          {data.weights.length > 0 && (
            <Card>
              <CardTitle>History</CardTitle>
              <ul className="mt-2 divide-y">
                {data.weights.slice(0, 60).map((w) => (
                  <li key={w.id} className="flex items-center gap-3 py-1.5">
                    <div className="min-w-0 flex-1"><p className="font-medium">{formatKg(w.weightKg)}</p><p className="break-words text-sm text-muted-foreground">{formatLocalDate(w.date)}{w.note && `, ${w.note}`}</p></div>
                    <WeightActions entry={w} today={clock.today} />
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      )}

      {view === "workouts" && (data.workouts.length === 0 ? (
        <EmptyState icon={Dumbbell} title="No workouts yet"><p>Log a gym session, a run, a walk or anything else that got you moving.</p></EmptyState>
      ) : (
        <Card>
          <CardTitle>Recent workouts</CardTitle>
          <ul className="mt-2 divide-y">
            {data.workouts.map((w) => (
              <li key={w.id} className="flex items-center gap-3 py-1.5">
                <div className="min-w-0 flex-1">
                  <p className="break-words font-medium">{w.customName ?? WORKOUT_TYPES[w.type]}, {formatMinutes(w.durationMinutes)}</p>
                  <p className="break-words text-sm text-muted-foreground">{[formatLocalDate(w.date), w.distanceKm !== null && `${formatNumber(w.distanceKm)} km`, w.notes].filter(Boolean).join(", ")}</p>
                </div>
                <WorkoutActions entry={w} today={clock.today} />
              </li>
            ))}
          </ul>
        </Card>
      ))}

      {view === "daily" && (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <Card><CardTitle className="mb-4">Today</CardTitle><TodayWellness today={clock.today} entry={wellness.get(clock.today)} /></Card>
          <Card>
            <CardTitle>Last two weeks</CardTitle>
            <ul className="mt-2 divide-y">
              {Array.from({ length: 13 }, (_, i) => addDays(clock.today, -1 - i)).map((date) => {
                const w = wellness.get(date);
                const parts = w ? [w.waterMl !== null && `${formatNumber(w.waterMl)} ml`, w.sleepHours !== null && `${formatMinutes(w.sleepHours * 60)} sleep`, w.proteinG !== null && `${formatNumber(w.proteinG)} g protein`, w.note].filter(Boolean) : [];
                return (
                  <li key={date} className="flex items-center gap-3 py-1">
                    <div className="min-w-0 flex-1"><p className="text-sm font-medium">{formatLocalDate(date, { weekday: "short", day: "numeric", month: "short" })}</p><p className="break-words text-sm text-muted-foreground">{parts.length ? parts.join(", ") : none}</p></div>
                    <EditWellness date={date} entry={w} />
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      )}

      {view === "summary" && (
        <Card>
          <CardTitle>Summary</CardTitle>
          <CardDescription>Averages use only the days you logged.</CardDescription>
          <table className="mt-4 w-full text-sm">
            <thead><tr className="border-b text-left"><th className="py-2.5 font-medium"><span className="sr-only">Measure</span></th><th className="py-2.5 pr-3 font-medium">This week</th><th className="py-2.5 font-medium">This month</th></tr></thead>
            <tbody>
              {SUMMARY.map(([label, get]) => (
                <tr key={label} className="border-b last:border-0"><th scope="row" className="py-3 pr-3 text-left font-normal text-muted-foreground">{label}</th><td className="py-3 pr-3 font-medium">{get(data.week)}</td><td className="py-3 font-medium">{get(data.month)}</td></tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </>
  );
}
