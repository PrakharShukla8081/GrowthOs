import { Check, ChevronLeft, ChevronRight, Flag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import { TaskRow } from "@/components/tasks/task-row";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { LinkTabs } from "@/components/ui/link-tabs";
import { PageHeader } from "@/components/ui/states";
import { addDays, formatLocalDate, fromDbDate, weekOf } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { getClock } from "@/server/services/activity";
import { getCalendar, type CalendarDay } from "@/server/services/overview";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Calendar" };
const VIEWS = { month: "Month", week: "Week", day: "Day" };
type View = keyof typeof VIEWS;

/** Same day in another month, or that month's last day when it is shorter. */
function addMonths(date: string, months: number) {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const last = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate();
  return fromDbDate(new Date(Date.UTC(y, m - 1 + months, Math.min(d, last))));
}

function DayDetails({ day }: { day: CalendarDay }) {
  return (
    <>
      {day.goals.map((g) => (
        <p key={g.id + g.label} className="flex items-center gap-2 border-b py-3"><Flag className="size-4 shrink-0 text-primary" aria-hidden /><span className="min-w-0 break-words"><span className="font-medium">{g.title}</span> <span className="text-sm text-muted-foreground">{g.label}</span></span></p>
      ))}
      {day.agenda.length > 0 ? <ul className="divide-y">{day.agenda.map((a) => <TaskRow key={a.taskId} item={a} date={day.date} />)}</ul> : day.goals.length === 0 && <p className="py-3 text-muted-foreground">Nothing planned for this day.</p>}
    </>
  );
}

export default async function CalendarPage({ searchParams }: PageProps<"/app/calendar">) {
  const user = await requireUser();
  const [clock, query] = await Promise.all([getClock(user.id), searchParams]);
  const view: View = typeof query.view === "string" && Object.hasOwn(VIEWS, query.view) ? (query.view as View) : "month";
  const parsed = z.iso.date().safeParse(query.date);
  const date = parsed.success && parsed.data >= "2000-01-01" && parsed.data <= "2099-12-31" ? parsed.data : clock.today;

  const week = weekOf(date, clock.weekStartsOn);
  const month = date.slice(0, 7);
  const range = view === "day" ? { from: date, to: date } : view === "week" ? { from: week.start, to: week.end } : {
    from: weekOf(`${month}-01`, clock.weekStartsOn).start,
    to: weekOf(fromDbDate(new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0))), clock.weekStartsOn).end,
  };
  const days = await getCalendar(user.id, range, date, clock);
  const selected = days.find((d) => d.date === date)!;
  const href = (v: View, d: string) => `/app/calendar?view=${v}&date=${d}`;
  const step = (n: number) => href(view, view === "month" ? addMonths(date, n) : addDays(date, view === "week" ? 7 * n : n));
  const heading = view === "month" ? formatLocalDate(date, { month: "long", year: "numeric" }) : view === "week" ? `${formatLocalDate(week.start, { day: "numeric", month: "short" })} to ${formatLocalDate(week.end)}` : formatLocalDate(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const unit = VIEWS[view].toLowerCase();

  return (
    <>
      <PageHeader title="Calendar" />
      <LinkTabs label="Calendar view" tabs={(Object.keys(VIEWS) as View[]).map((v) => ({ href: href(v, date), label: VIEWS[v], active: v === view }))} />
      <div className="mb-4 flex items-center gap-2">
        <Button asChild variant="outline" size="icon"><Link href={step(-1)} scroll={false} aria-label={`Previous ${unit}`}><ChevronLeft aria-hidden /></Link></Button>
        <Button asChild variant="outline" size="icon"><Link href={step(1)} scroll={false} aria-label={`Next ${unit}`}><ChevronRight aria-hidden /></Link></Button>
        <h2 className="min-w-0 flex-1 px-1 text-lg font-semibold sm:text-xl">{heading}</h2>
        <Button asChild variant="outline"><Link href={href(view, clock.today)} scroll={false}>Today</Link></Button>
      </div>

      {view === "month" && (
        <div className="grid items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
          <div className="overflow-hidden rounded-card border bg-surface">
            <div aria-hidden className="grid grid-cols-7 border-b text-center text-xs font-medium text-muted-foreground">
              {days.slice(0, 7).map((d) => <span key={d.date} className="py-2">{formatLocalDate(d.date, { weekday: "short" })}</span>)}
            </div>
            <ul className="grid grid-cols-7">
              {days.map((d) => {
                const done = d.agenda.filter((a) => a.done).length;
                const total = d.agenda.filter((a) => a.required).length;
                const parts = [total > 0 && `${done} of ${total} done`, d.goals.length > 0 && "goal date"].filter(Boolean).join(", ");
                return (
                  <li key={d.date} className="border-b border-r last:border-r-0 nth-[7n]:border-r-0">
                    <Link href={href("month", d.date)} scroll={false} aria-current={d.date === date ? "date" : undefined} aria-label={`${formatLocalDate(d.date, { day: "numeric", month: "long" })}${parts && `, ${parts}`}`}
                      className={cn("flex h-16 flex-col items-center gap-0.5 pt-1.5 text-sm sm:h-20", d.date.slice(0, 7) !== month && "text-muted-foreground", d.date === date && "bg-primary-soft")}>
                      <span className={cn("flex size-7 items-center justify-center rounded-full", d.date === clock.today && "bg-primary font-semibold text-primary-foreground")}>{Number(d.date.slice(8))}</span>
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        {total > 0 && (done === total ? <Check className="size-3.5 text-primary" strokeWidth={3} aria-hidden /> : `${done}/${total}`)}
                        {d.goals.length > 0 && <Flag className="size-3 text-primary" aria-hidden />}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
          <Card><CardTitle className="mb-1">{formatLocalDate(date, { weekday: "long", day: "numeric", month: "long" })}</CardTitle><DayDetails day={selected} /></Card>
        </div>
      )}
      {view === "week" && (
        <ul className="grid gap-3 md:grid-cols-2">
          {days.map((d) => (
            <li key={d.date} className={cn("rounded-card border bg-surface p-4 shadow-card", d.date === clock.today && "border-primary")}>
              <h3 className="font-semibold"><Link href={href("day", d.date)} className="underline-offset-4 hover:underline">{formatLocalDate(d.date, { weekday: "long", day: "numeric", month: "short" })}</Link>{d.date === clock.today && <span className="font-sans text-sm font-normal text-primary"> Today</span>}</h3>
              <DayDetails day={d} />
            </li>
          ))}
        </ul>
      )}
      {view === "day" && <Card><DayDetails day={selected} /></Card>}
      <p className="mt-4 text-sm text-muted-foreground">Dates follow your time zone, {clock.timezone.replaceAll("_", " ")}. Flexible routines appear on days you did them and on the selected day.</p>
    </>
  );
}
