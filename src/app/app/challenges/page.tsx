import { Trophy } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Badges } from "@/components/challenges/badges";
import { ChallengeMenu } from "@/components/challenges/challenge-menu";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress";
import { EmptyState, PageHeader } from "@/components/ui/states";
import { formatLocalDate } from "@/lib/dates";
import { formatNumber, plural } from "@/lib/format";
import { getClock } from "@/server/services/activity";
import { listChallenges, type Challenge } from "@/server/services/challenges";
import { getAchievements } from "@/server/services/overview";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Challenges" };

const STATUS = { ACTIVE: "Active", PAUSED: "Paused", COMPLETED: "Finished", CANCELLED: "Ended early", ARCHIVED: "Archived" };

const ChallengeCard = ({ c, today }: { c: Challenge; today: string }) => (
  <Card className="flex h-full flex-col">
    <div className="flex items-start justify-between gap-2">
      <CardTitle className="min-w-0 break-words"><Link href={`/app/challenges/${c.id}`} className="underline-offset-4 hover:underline">{c.title}</Link></CardTitle>
      <div className="-mr-2 -mt-2"><ChallengeMenu id={c.id} title={c.title} status={c.status} /></div>
    </div>
    <p className="mt-1 text-sm text-muted-foreground">
      {c.startDate > today ? `Starts ${formatLocalDate(c.startDate)}` : c.status === "ACTIVE" || c.status === "PAUSED" ? `Day ${c.day} of ${c.durationDays}` : `${formatLocalDate(c.startDate)} to ${formatLocalDate(c.endDate)}`}
    </p>
    <div className="mt-3 flex flex-wrap gap-1.5">
      {c.status !== "ACTIVE" && <Badge tone="accent">{STATUS[c.status]}</Badge>}
      <Badge>{plural(c.points, "point")}</Badge>
    </div>
    <div className="mt-auto pt-5">
      <p className="mb-2 flex justify-between text-sm"><span>{c.total.done} of {c.total.done + c.total.missed + c.total.open} done</span><span className="font-medium">{c.percent}%</span></p>
      <ProgressBar percent={c.percent} label={`${c.title} progress`} />
    </div>
  </Card>
);

export default async function ChallengesPage() {
  const user = await requireUser();
  const clock = await getClock(user.id);
  const all = await listChallenges(user.id, clock);
  const { points, badges } = await getAchievements(user.id, clock, all);
  const sections = [
    { title: "Running now", list: all.filter((c) => c.status === "ACTIVE" || c.status === "PAUSED") },
    { title: "Ended", list: all.filter((c) => c.status === "COMPLETED" || c.status === "CANCELLED") },
    { title: "Archived", list: all.filter((c) => c.status === "ARCHIVED") },
  ].filter((s) => s.list.length > 0);
  return (
    <>
      <PageHeader title="Challenges" description="Take something on for a set number of days." action={<Button asChild><Link href="/app/challenges/new">New challenge</Link></Button>} />
      {all.length === 0 && (
        <EmptyState icon={Trophy} title="No challenges yet" action={<Button asChild><Link href="/app/challenges/new">Choose a challenge</Link></Button>}>
          <p>Start from a 7, 20, 30, 75 or 90 day template and change anything in it, or write your own.</p>
        </EmptyState>
      )}
      {sections.map((s) => (
        <section key={s.title} className="mb-8">
          <h2 className="mb-3 text-xl font-semibold">{s.title}</h2>
          <ul className="grid gap-4 md:grid-cols-2">{s.list.map((c) => <li key={c.id}><ChallengeCard c={c} today={clock.today} /></li>)}</ul>
        </section>
      ))}
      <section className="mt-10">
        <h2 className="text-xl font-semibold">Achievements</h2>
        <p className="mb-4 mt-1 text-muted-foreground">You have {plural(points, "point")} from routines and challenges{points === 0 ? ". Complete a task to earn your first" : ""}. {formatNumber(badges.filter((b) => b.value >= b.goal).length)} of {badges.length} earned.</p>
        <Badges badges={badges} />
      </section>
    </>
  );
}
