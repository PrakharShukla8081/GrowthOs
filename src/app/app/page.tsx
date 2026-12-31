import { ArrowRight, Check } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { DayRing } from "@/components/dashboard/day-ring";
import { GoalProgress } from "@/components/goals/goal-progress";
import { TaskRow } from "@/components/tasks/task-row";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Stat } from "@/components/ui/progress";
import { formatLocalDate, hourIn } from "@/lib/dates";
import { formatChange, formatKg, formatMinutes, formatNumber, plural } from "@/lib/format";
import { cn } from "@/lib/utils";
import { getDashboard } from "@/server/services/overview";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Today" };

export default async function DashboardPage() {
  const user = await requireUser();
  const d = await getDashboard(user.id);
  const { today, timezone } = d.clock;
  const hour = hourIn(timezone);
  const greeting = hour < 5 ? "Still up" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const pending = d.agenda.filter((a) => a.required && !a.done);
  const optional = d.agenda.filter((a) => !a.required && a.week && a.week.done < a.week.target);
  const done = d.agenda.filter((a) => a.done);
  const target = d.profile.targetWeightKg;
  const steps = [
    { done: d.setup.goal, href: "/app/goals?new=1", title: "Add your first goal", text: "One is enough to begin." },
    { done: d.setup.routine, href: "/app/routines/new", title: "Create a routine", text: "Its tasks will show up here each day." },
    { done: d.setup.profile, href: "/app/profile", title: "Fill in your profile", text: "A username, your interests, your targets." },
    { done: d.setup.theme, href: "/app/settings", title: "Pick your theme", text: "Light or dark, with six accent colours." },
  ];
  const left = steps.filter((s) => !s.done).length;
  const group = (title: string, list: typeof d.agenda, note?: string) => list.length > 0 && (
    <section className="mt-5">
      <h3 className="text-sm font-medium text-muted-foreground">{title}{note && <span className="font-normal">. {note}</span>}</h3>
      <ul className="mt-1 divide-y">{list.map((a) => <TaskRow key={a.taskId} item={a} date={today} />)}</ul>
    </section>
  );

  return (
    <>
      <header className="mb-6 flex items-center gap-4">
        <Link href="/app/profile" aria-label="Your profile" className="shrink-0 rounded-full"><Avatar name={user.name} image={user.image} size={56} /></Link>
        <div className="min-w-0">
          <p className="text-muted-foreground">{formatLocalDate(today, { weekday: "long", day: "numeric", month: "long" })}</p>
          <h1 className="break-words text-2xl font-semibold sm:text-3xl">{greeting}, {user.name.split(" ")[0]}</h1>
        </div>
      </header>
      <div className="grid items-start gap-4 lg:grid-cols-[1.35fr_1fr]">
        <Card>
          <div className="flex items-center gap-5">
            <DayRing done={d.today.done} due={d.today.due} />
            <div>
              <CardTitle>Today</CardTitle>
              <p className="mt-1 text-muted-foreground">
                {d.today.due === 0 ? (optional.length > 0 ? "Nothing is due. You could get ahead on this week." : "Nothing planned for today.") : pending.length === 0 ? "Everything planned is done." : `${plural(pending.length, "task")} left.`}
              </p>
            </div>
          </div>
          {d.agenda.length === 0 && <div className="mt-5 flex flex-wrap gap-2"><Button asChild><Link href="/app/routines/new">Create a routine</Link></Button><Button asChild variant="outline"><Link href="/app/challenges/new">Choose a challenge</Link></Button></div>}
          {group("To do", pending)}
          {group("Any day this week", optional)}
          {group("Done", done)}
        </Card>
        <div className="space-y-4">
          <Card>
            <div className="flex items-baseline justify-between gap-3">
              <CardTitle>This week</CardTitle>
              <span className="text-sm text-muted-foreground">{d.week.percent === null ? "Nothing planned" : `${d.week.done} of ${d.week.done + d.week.missed + d.week.open} done`}</span>
            </div>
            <ul className="mt-4 grid grid-cols-7 gap-1 text-center text-xs">
              {d.week.days.map((x) => {
                const total = x.done + x.missed + x.open;
                const full = total > 0 && x.done === total;
                return (
                  <li key={x.date}>
                    <Link href={`/app/calendar?view=day&date=${x.date}`} aria-label={`${formatLocalDate(x.date, { weekday: "long" })}: ${total === 0 ? "nothing planned" : `${x.done} of ${total} done`}`} className="block">
                      <span className={cn("block", x.date === today ? "font-semibold text-foreground" : "text-muted-foreground")}>{formatLocalDate(x.date, { weekday: "short" })}</span>
                      <span className={cn("mx-auto mt-1.5 flex size-9 items-center justify-center rounded-full", full ? "bg-primary text-primary-foreground" : x.done > 0 ? "border-2 border-primary" : total > 0 ? "border border-input" : "text-muted-foreground", x.date === today && "outline-2 outline-offset-2 outline-primary")}>
                        {full ? <Check className="size-4" strokeWidth={3} aria-hidden /> : total === 0 ? <span aria-hidden>–</span> : `${x.done}/${total}`}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
          <dl className="grid grid-cols-2 gap-3 sm:gap-4">
            <Stat label="Streak" value={plural(d.streak.current, "day")} sub={d.streak.best > 0 ? `Best: ${d.streak.best}` : "Do one task to start"} />
            <Stat label="Points" value={formatNumber(d.points)} />
            <Stat label="Study time" value={d.learningMinutes === null ? "None yet" : formatMinutes(d.learningMinutes)} sub="This week, Learning routines" />
            <Stat label="Workouts" value={String(d.workouts.count)} sub={d.workouts.minutes > 0 ? `${formatMinutes(d.workouts.minutes)} this week` : "This week"} />
            <Stat label="Weight" value={d.weight ? formatKg(d.weight.latest.weightKg) : "No entries"} sub={d.weight ? [d.weight.first.id !== d.weight.latest.id && `${formatChange(d.weight.latest.weightKg - d.weight.first.weightKg)} so far`, target !== null && `target ${formatKg(target)}`].filter(Boolean).join(", ") || undefined : undefined} />
            <Stat label="Calories today" value={d.calories === null ? "None logged" : `${formatNumber(d.calories)} kcal`} sub={d.profile.dailyCalorieTarget !== null ? `Your target: ${formatNumber(d.profile.dailyCalorieTarget)}` : d.calories === null ? "Log a meal in Nutrition" : undefined} />
          </dl>
        </div>
        {d.goals.length > 0 && (
          <Card>
            <div className="flex items-center justify-between gap-3"><CardTitle>Goals</CardTitle><Link href="/app/goals" className="py-2 text-sm font-medium text-primary underline-offset-4 hover:underline">See all</Link></div>
            <ul className="mt-2 divide-y">{d.goals.map((g) => <li key={g.id} className="py-4 last:pb-0"><p className="mb-2 break-words font-medium">{g.title}</p><GoalProgress goal={g} /></li>)}</ul>
          </Card>
        )}
        {left > 0 && (
          <Card>
            <CardTitle>Set up GrowthOS</CardTitle>
            <CardDescription>{steps.length - left} of {steps.length} done</CardDescription>
            <ul className="mt-3 divide-y">
              {steps.map((s) => (
                <li key={s.title}>
                  {s.done ? <p className="flex min-h-14 items-center gap-3 text-muted-foreground"><Check className="size-5 text-primary" aria-hidden /> {s.title}<span className="sr-only">, done</span></p> : (
                    <Link href={s.href} className="group flex min-h-14 items-center gap-3 py-2.5">
                      <span className="size-5 shrink-0 rounded-full border-2 border-input" aria-hidden />
                      <span className="min-w-0 flex-1"><span className="block font-medium">{s.title}</span><span className="block text-sm text-muted-foreground">{s.text}</span></span>
                      <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </>
  );
}
