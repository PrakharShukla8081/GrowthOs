import type { Metadata } from "next";
import Link from "next/link";
import { ChallengeMenu } from "@/components/challenges/challenge-menu";
import { GridKey, TaskGrid } from "@/components/tasks/task-grid";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { ProgressBar, Stat } from "@/components/ui/progress";
import { formatLocalDate, toDbDate } from "@/lib/dates";
import { plural } from "@/lib/format";
import { orNotFound } from "@/server/page";
import { getClock, gridFor } from "@/server/services/activity";
import { getChallenge } from "@/server/services/challenges";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Challenge" };

export default async function ChallengePage({ params }: PageProps<"/app/challenges/[id]">) {
  const user = await requireUser();
  const [{ id }, clock] = await Promise.all([params, getClock(user.id)]);
  const c = await orNotFound(getChallenge(user.id, id, clock));
  const running = c.status === "ACTIVE" || c.status === "PAUSED";
  const upcoming = c.startDate > clock.today;
  // Ended challenges show their own last weeks, not the current ones.
  const gridClock = running || c.endDate > clock.today ? clock : { ...clock, today: c.endDate };
  const weeks = Math.min(4, Math.ceil((toDbDate(gridClock.today).getTime() - toDbDate(c.startDate).getTime()) / 604_800_000) + 1);
  return (
    <>
      <div className="mb-6 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href="/app/challenges" className="inline-block py-1 text-sm font-medium text-primary underline-offset-4 hover:underline">All challenges</Link>
          <h1 className="break-words text-3xl font-semibold">{c.title}</h1>
          <p className="mt-1.5 text-muted-foreground">{formatLocalDate(c.startDate)} to {formatLocalDate(c.endDate)}{c.status === "PAUSED" && ". Paused, so the last day keeps moving back."}</p>
        </div>
        <ChallengeMenu id={c.id} title={c.title} status={c.status} goTo="/app/challenges" />
      </div>
      {c.description && <p className="mb-6 max-w-prose whitespace-pre-line break-words">{c.description}</p>}
      {!running && (
        <Card className="mb-4 border-primary">
          <CardTitle>{c.finished ? "You reached the last day" : "You ended this one early"}</CardTitle>
          <CardDescription>
            {c.total.done} of {c.total.done + c.total.missed + c.total.open} tasks done, for {plural(c.points, "point")}. {c.percent >= 80 ? "That is a strong finish." : "What you did still counts, and you can start again with an easier plan."}
          </CardDescription>
          <Button asChild variant="outline" className="mt-4"><Link href={`/app/challenges/new?from=${c.id}`}>Start again</Link></Button>
        </Card>
      )}
      <dl className="mb-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label={running ? "Day" : "Length"} value={upcoming ? "Not started" : running ? `${c.day} of ${c.durationDays}` : plural(c.durationDays, "day")} />
        <Stat label="Done" value={`${c.percent}%`} sub={`${c.total.done} of ${c.total.done + c.total.missed + c.total.open}`} />
        <Stat label="Points" value={String(c.points)} />
        <Stat label="Missed" value={String(c.total.missed)} />
      </dl>
      <Card>
        <CardTitle>Tasks</CardTitle>
        <CardDescription>{upcoming ? `Opens on ${formatLocalDate(c.startDate)}.` : "Tap a day to complete it or undo it."}</CardDescription>
        <div className="mt-5 grid gap-x-10 gap-y-8 lg:grid-cols-2">
          {c.tasks.filter((t) => !t.retired).map((t) => {
            const total = t.tally.done + t.tally.missed + t.tally.open;
            return (
              <section key={t.id} aria-label={t.title}>
                <h3 className="break-words font-medium">{t.title}</h3>
                <p className="mb-2 text-sm text-muted-foreground">{t.summary}, {plural(t.points, "point")} each, {t.tally.done} of {total} done</p>
                <div className="mb-4 max-w-md"><ProgressBar percent={total === 0 ? 0 : Math.floor((t.tally.done / total) * 100)} label={`${t.title} progress`} /></div>
                {!upcoming && <TaskGrid kind="challenge" taskId={t.id} cells={gridFor(t.plan, t.done, gridClock, weeks)} />}
              </section>
            );
          })}
        </div>
        {!upcoming && <div className="mt-6"><GridKey /></div>}
      </Card>
    </>
  );
}
