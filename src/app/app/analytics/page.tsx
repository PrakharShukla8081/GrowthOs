import { Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChartCard } from "@/components/charts/chart";
import { WeightChart } from "@/components/charts/weight-chart";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { LinkTabs } from "@/components/ui/link-tabs";
import { ProgressBar, Stat } from "@/components/ui/progress";
import { PageHeader } from "@/components/ui/states";
import { addDays, formatLocalDate } from "@/lib/dates";
import { formatChange, formatMinutes, formatNumber, plural } from "@/lib/format";
import { calorieTrend } from "@/server/services/export";
import { getAnalytics, type Report } from "@/server/services/overview";
import { getProfile } from "@/server/services/profile";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Analytics" };

const ROWS: [string, (r: Report) => string][] = [
  ["Tasks done", (r) => String(r.done)],
  ["Tasks missed", (r) => String(r.missed)],
  ["Consistency", (r) => (r.rate === null ? "No data" : `${r.rate}%`)],
  ["Learning time", (r) => (r.learning === null ? "No data" : formatMinutes(r.learning))],
  ["Workouts", (r) => String(r.workouts)],
  ["Weight change", (r) => (r.weightChange === null ? "No data" : formatChange(r.weightChange))],
  ["Calories a day, on logged days", (r) => (r.calories === null ? "No data" : `${formatNumber(r.calories)} kcal`)],
  ["Goals completed", (r) => String(r.goalsCompleted)],
];
const short = (d: string) => formatLocalDate(d, { day: "numeric", month: "short" });

export default async function AnalyticsPage({ searchParams }: PageProps<"/app/analytics">) {
  const user = await requireUser();
  const [data, profile, query] = await Promise.all([getAnalytics(user.id), getProfile(user.id), searchParams]);
  const kcal = await calorieTrend(user.id, data.clock.today);
  const period = query.period === "month" ? "month" : "week";
  const { now, before } = data[period];
  const weekLabel = (d: string) => `${short(d)} to ${short(addDays(d, 6))}`;
  const settled = (p: { done: number; missed: number }) => `${p.done} done, ${p.missed} missed`;
  const active = data.challenges.filter((c) => c.status !== "ARCHIVED");
  return (
    <>
      <PageHeader title="Analytics" description="Drawn only from what you've logged. Gaps mean there was no data." />
      <dl className="mb-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Current streak" value={plural(data.streak.current, "day")} />
        <Stat label="Best streak" value={plural(data.streak.best, "day")} />
        <Stat label="Total points" value={formatNumber(data.points)} />
        <Stat label="Badges" value={`${data.badges.filter((b) => b.value >= b.goal).length} of ${data.badges.length}`} />
      </dl>
      <Card className="mb-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><CardTitle>Report</CardTitle><Button asChild variant="outline"><a href={`/api/export/${period}`} download><Download aria-hidden /> Export (CSV)</a></Button></div>
        <LinkTabs label="Report period" tabs={[{ href: "/app/analytics", label: "Weekly", active: period === "week" }, { href: "/app/analytics?period=month", label: "Monthly", active: period === "month" }]} />
        <table className="w-full text-sm">
          <thead><tr className="border-b text-left"><th className="py-2.5 font-medium"><span className="sr-only">Measure</span></th><th className="py-2.5 font-medium">This {period}</th><th className="py-2.5 font-medium">Last {period}</th></tr></thead>
          <tbody>{ROWS.map(([label, get]) => <tr key={label} className="border-b last:border-0"><th scope="row" className="py-3 pr-3 text-left font-normal text-muted-foreground">{label}</th><td className="py-3 pr-3 font-medium">{get(now)}</td><td className="py-3">{get(before)}</td></tr>)}</tbody>
        </table>
      </Card>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <ChartCard title="Daily completion" description="Share of each day's planned tasks that you did, over 30 days." kind="bar" suffix="%" max={100} valueName="Done" empty="Complete a planned task to see your days here."
          points={data.daily.map((d) => ({ label: short(d.date), full: formatLocalDate(d.date), value: d.percent, note: `${d.done} of ${d.due} tasks` }))} />
        <ChartCard title="Weekly consistency" description="Tasks done out of those done or missed. What is still open isn't counted." kind="bar" suffix="%" max={100} valueName="Consistency" empty="Your first week will appear once a planned task is done or missed."
          points={data.weekly.map((w) => ({ label: short(w.date), full: weekLabel(w.date), value: w.percent, note: settled(w) }))} />
        <ChartCard title="Monthly completion" description="The same measure for the last six months." kind="bar" suffix="%" max={100} valueName="Consistency" empty="Your first month will appear once a planned task is done or missed."
          points={data.monthly.map((m) => ({ label: formatLocalDate(m.date, { month: "short" }), full: formatLocalDate(m.date, { month: "long", year: "numeric" }), value: m.percent, note: settled(m) }))} />
        <WeightChart entries={data.weights} target={profile.targetWeightKg} />
        <ChartCard title="Calories per day" description="From your food diary, over 30 days. Days without an entry are left empty." kind="bar" suffix=" kcal" valueName="Calories" empty="Log a meal in Nutrition to see this."
          points={kcal.map((d) => ({ label: short(d.date), full: formatLocalDate(d.date), value: d.calories }))} target={profile.dailyCalorieTarget === null ? undefined : { value: profile.dailyCalorieTarget, label: "Your target" }} />
        <ChartCard title="Workouts per week" description="From your fitness log, over eight weeks." kind="bar" suffix="" valueName="Workouts" empty="Log a workout in Fitness to see this."
          points={data.workouts.map((w) => ({ label: short(w.date), full: weekLabel(w.date), value: w.count }))} />
        <ChartCard title="Learning hours per week" description="Minutes on completed tasks of routines in the Learning category." kind="bar" suffix=" h" valueName="Hours" empty="Create a routine in the Learning category, give its task a number of minutes, and complete it."
          points={data.learning.map((w) => ({ label: short(w.date), full: weekLabel(w.date), value: w.hours }))} />
        <Card className="lg:col-span-2">
          <CardTitle>Challenge progress</CardTitle>
          <CardDescription>Tasks done out of all the tasks in each challenge.</CardDescription>
          {active.length === 0 ? <p className="mt-5 rounded-control border border-dashed border-input/60 px-4 py-8 text-sm text-muted-foreground">No challenges yet. <Link href="/app/challenges/new" className="font-medium text-primary underline underline-offset-4">Choose one</Link> to follow it here.</p> : (
            <ul className="mt-5 space-y-5">
              {active.map((c) => <li key={c.id}><p className="mb-2 flex justify-between gap-3 text-sm"><Link href={`/app/challenges/${c.id}`} className="min-w-0 break-words font-medium underline-offset-4 hover:underline">{c.title}</Link><span>{c.percent}%</span></p><ProgressBar percent={c.percent} label={`${c.title} progress`} /></li>)}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
