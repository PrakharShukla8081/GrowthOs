import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ChallengeForm } from "@/components/challenges/challenge-form";
import { PageHeader } from "@/components/ui/states";
import { orNotFound } from "@/server/page";
import { getClock } from "@/server/services/activity";
import { getChallenge } from "@/server/services/challenges";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Edit challenge" };

export default async function EditChallengePage({ params }: PageProps<"/app/challenges/[id]/edit">) {
  const user = await requireUser();
  const [{ id }, clock] = await Promise.all([params, getClock(user.id)]);
  const c = await orNotFound(getChallenge(user.id, id, clock));
  if (c.status !== "ACTIVE" && c.status !== "PAUSED") redirect(`/app/challenges/${id}`);
  return (
    <>
      <PageHeader title="Edit challenge" />
      <ChallengeForm started={c.startDate <= clock.today} initial={{ ...c, description: c.description ?? "", tasks: c.tasks.filter((t) => !t.retired).map(({ id: taskId, title, rule, points }) => ({ id: taskId, title, rule, points })) }} />
    </>
  );
}
