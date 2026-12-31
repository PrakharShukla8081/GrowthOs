import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChallengeForm, type ChallengeStart } from "@/components/challenges/challenge-form";
import { PageHeader } from "@/components/ui/states";
import { CHALLENGE_TEMPLATES } from "@/lib/challenge-templates";
import { plural } from "@/lib/format";
import { orNotFound } from "@/server/page";
import { getClock, toRule } from "@/server/services/activity";
import { getChallenge } from "@/server/services/challenges";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "New challenge" };

export default async function NewChallengePage({ searchParams }: PageProps<"/app/challenges/new">) {
  const user = await requireUser();
  const [{ today }, { template, from }] = await Promise.all([getClock(user.id), searchParams]);
  const chosen = CHALLENGE_TEMPLATES.find((t) => t.key === template);

  let initial: ChallengeStart | null = null;
  if (typeof from === "string") {
    const old = await orNotFound(getChallenge(user.id, from));
    initial = {
      title: old.title, description: old.description ?? "", templateKey: old.templateKey, startDate: today, durationDays: old.durationDays,
      tasks: old.tasks.filter((t) => !t.retired).map((t) => ({ title: t.title, rule: t.rule, points: t.points })),
    };
  } else if (chosen) {
    initial = { ...chosen, templateKey: chosen.key, startDate: today, tasks: chosen.tasks.map((t) => ({ title: t.title, points: t.points, rule: toRule(t.schedule) })) };
  } else if (template === "custom") {
    initial = { title: "", description: "", templateKey: null, startDate: today, durationDays: 30, tasks: [{ title: "", points: 10, rule: toRule({ type: "DAILY" }) }] };
  }
  if (initial) {
    return (
      <>
        <PageHeader title="Set up your challenge" description="Change anything you like before you begin." />
        <ChallengeForm initial={initial} />
      </>
    );
  }

  const cards = [
    ...CHALLENGE_TEMPLATES.map((t) => ({ key: t.key, title: t.title, text: t.description, meta: `${plural(t.durationDays, "day")}, ${plural(t.tasks.length, "task")}` })),
    { key: "custom", title: "Write your own", text: "Choose the length, the tasks and the points yourself.", meta: "Start empty" },
  ];
  return (
    <>
      <PageHeader title="New challenge" description="Pick a starting point. You can edit every part of it next." />
      <ul className="grid gap-4 md:grid-cols-2">
        {cards.map((c) => (
          <li key={c.key}>
            <Link href={`/app/challenges/new?template=${c.key}`} className="group flex h-full flex-col rounded-card border bg-surface p-5 shadow-card hover:border-primary">
              <span className="font-display text-lg font-semibold">{c.title}</span>
              <span className="mt-1 text-sm text-muted-foreground">{c.text}</span>
              <span className="mt-auto flex items-center justify-between pt-4 text-sm font-medium">{c.meta}<ArrowRight className="size-4 text-primary transition-transform group-hover:translate-x-0.5" aria-hidden /></span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
