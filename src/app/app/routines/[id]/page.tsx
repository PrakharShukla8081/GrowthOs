import type { Metadata } from "next";
import Link from "next/link";
import { LogList } from "@/components/routines/log-list";
import { RoutineMenu } from "@/components/routines/routine-menu";
import { GridKey, TaskGrid } from "@/components/tasks/task-grid";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Stat } from "@/components/ui/progress";
import { formatLocalDate } from "@/lib/dates";
import { formatMinutes, formatNumber, plural, toTime } from "@/lib/format";
import { rate } from "@/lib/schedule";
import { CATEGORIES } from "@/lib/validation/goal";
import { orNotFound } from "@/server/page";
import { getClock, gridFor } from "@/server/services/activity";
import { getRoutine } from "@/server/services/routines";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Routine" };

export default async function RoutinePage({ params }: PageProps<"/app/routines/[id]">) {
  const user = await requireUser();
  const [{ id }, clock] = await Promise.all([params, getClock(user.id)]);
  const r = await orNotFound(getRoutine(user.id, id, clock));
  const logs = r.tasks
    .flatMap((t) => t.logs.map((l) => ({ taskId: t.id, task: t.title, unit: t.unit, ...l })))
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 30);
  const last30 = rate(r.last30);
  return (
    <>
      <div className="mb-6 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href="/app/routines" className="inline-block py-1 text-sm font-medium text-primary underline-offset-4 hover:underline">All routines</Link>
          <h1 className="break-words text-3xl font-semibold">{r.name}</h1>
          <p className="mt-1.5 text-muted-foreground">
            {r.oneTime ? formatLocalDate(r.startDate) : `${r.summary}, from ${formatLocalDate(r.startDate)}${r.endDate ? ` to ${formatLocalDate(r.endDate)}` : ""}`}
            {r.reminderMinute !== null && `, reminder at ${toTime(r.reminderMinute)}`}
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {r.status !== "ACTIVE" && <Badge tone="accent">{r.status === "PAUSED" ? "Paused" : "Archived"}</Badge>}
            <Badge>{CATEGORIES[r.category]}</Badge>
            {r.goal && <Badge>Goal: {r.goal.title}</Badge>}
          </div>
        </div>
        <RoutineMenu id={r.id} name={r.name} status={r.status} goTo="/app/routines" />
      </div>
      {r.description && <p className="mb-6 max-w-prose whitespace-pre-line break-words">{r.description}</p>}
      {!r.oneTime && (
        <dl className="mb-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <Stat label="This week" value={`${r.week.done} of ${r.week.done + r.week.missed + r.week.open}`} sub={r.week.missed > 0 ? `${r.week.missed} missed` : undefined} />
          <Stat label="Current streak" value={plural(r.streak.current, r.streak.unit)} />
          <Stat label="Best streak" value={plural(r.streak.best, r.streak.unit)} />
          <Stat label="Last 30 days" value={last30 === null ? "No data yet" : `${last30}% done`} sub={last30 === null ? undefined : `${r.last30.done} done, ${r.last30.missed} missed`} />
        </dl>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle>Last five weeks</CardTitle>
          <CardDescription>Tap a day to complete it or undo it.</CardDescription>
          <div className="mt-5 space-y-7">
            {r.tasks.filter((t) => !t.retired).map((t) => (
              <section key={t.id} aria-label={t.title}>
                <h3 className="mb-3 break-words font-medium">
                  {t.title}
                  <span className="font-sans text-sm font-normal text-muted-foreground">{t.durationMinutes && `, ${formatMinutes(t.durationMinutes)}`}{t.targetValue !== null && `, ${formatNumber(t.targetValue)} ${t.unit ?? ""}`}</span>
                </h3>
                <TaskGrid kind="routine" taskId={t.id} cells={gridFor(t.plan, t.done, clock, 5)} />
              </section>
            ))}
            <GridKey />
          </div>
        </Card>
        <Card>
          <CardTitle>History</CardTitle>
          {logs.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Completed days will be listed here, and you can add minutes or a note to each.</p> : <div className="mt-2"><LogList entries={logs} /></div>}
        </Card>
      </div>
    </>
  );
}
