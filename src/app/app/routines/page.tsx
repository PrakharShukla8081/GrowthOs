import { Repeat2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { RoutineMenu } from "@/components/routines/routine-menu";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { LinkTabs } from "@/components/ui/link-tabs";
import { ProgressBar } from "@/components/ui/progress";
import { EmptyState, PageHeader } from "@/components/ui/states";
import { formatLocalDate } from "@/lib/dates";
import { plural } from "@/lib/format";
import { share } from "@/lib/schedule";
import { CATEGORIES } from "@/lib/validation/goal";
import { getClock } from "@/server/services/activity";
import { listRoutines, type Routine } from "@/server/services/routines";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Routines" };

const VIEWS = {
  active: { label: "Active", match: (r: Routine) => !r.oneTime && r.status !== "ARCHIVED" },
  once: { label: "One-time tasks", match: (r: Routine) => r.oneTime && r.status !== "ARCHIVED" },
  archived: { label: "Archived", match: (r: Routine) => r.status === "ARCHIVED" },
};
type View = keyof typeof VIEWS;

export default async function RoutinesPage({ searchParams }: PageProps<"/app/routines">) {
  const user = await requireUser();
  const clock = await getClock(user.id);
  const [all, query] = await Promise.all([listRoutines(user.id, clock), searchParams]);
  const view: View = typeof query.view === "string" && Object.hasOwn(VIEWS, query.view) ? (query.view as View) : "active";
  const routines = all.filter(VIEWS[view].match);
  return (
    <>
      <PageHeader title="Routines" description="Things you repeat. Days you didn't plan are never counted as missed." action={<Button asChild><Link href="/app/routines/new">New routine</Link></Button>} />
      {all.length > 0 && (
        <LinkTabs label="Routine lists" tabs={(Object.entries(VIEWS) as [View, (typeof VIEWS)[View]][]).map(([key, v]) => ({ href: key === "active" ? "/app/routines" : `/app/routines?view=${key}`, label: `${v.label} (${all.filter(v.match).length})`, active: key === view }))} />
      )}
      {all.length === 0 ? (
        <EmptyState icon={Repeat2} title="No routines yet" action={<Button asChild><Link href="/app/routines/new">Create a routine</Link></Button>}>
          <p>Try the gym on Monday, Wednesday and Friday, or simply three times a week on any days.</p>
        </EmptyState>
      ) : routines.length === 0 ? (
        <p className="text-muted-foreground">Nothing here right now.</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {routines.map((r) => (
            <li key={r.id}>
              <Card className="flex h-full flex-col">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="min-w-0 break-words"><Link href={`/app/routines/${r.id}`} className="underline-offset-4 hover:underline">{r.name}</Link></CardTitle>
                  <div className="-mr-2 -mt-2"><RoutineMenu id={r.id} name={r.name} status={r.status} /></div>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{r.oneTime ? formatLocalDate(r.startDate) : r.summary}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {r.status === "PAUSED" && <Badge tone="accent">Paused</Badge>}
                  {r.oneTime && r.tasks[0]!.done.length > 0 && <Badge tone="accent">Done</Badge>}
                  <Badge>{CATEGORIES[r.category]}</Badge>
                  {r.goal && <Badge>Goal: {r.goal.title}</Badge>}
                  {r.startDate > clock.today && <Badge>Starts {formatLocalDate(r.startDate, { day: "numeric", month: "short" })}</Badge>}
                </div>
                {!r.oneTime && (
                  <div className="mt-auto pt-5">
                    <div className="mb-2 flex justify-between gap-3 text-sm">
                      <span>{share(r.week) === null ? "Nothing planned this week" : `${r.week.done} of ${r.week.done + r.week.missed + r.week.open} this week`}</span>
                      <span className="text-muted-foreground">{r.streak.current > 0 ? `${plural(r.streak.current, r.streak.unit)} in a row` : "No streak yet"}</span>
                    </div>
                    <ProgressBar percent={share(r.week) ?? 0} label={`${r.name}, this week`} />
                  </div>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
