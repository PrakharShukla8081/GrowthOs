import type { Metadata } from "next";
import { RoutineForm } from "@/components/routines/routine-form";
import { PageHeader } from "@/components/ui/states";
import { getClock } from "@/server/services/activity";
import { listGoals } from "@/server/services/goals";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "New routine" };

export default async function NewRoutinePage() {
  const user = await requireUser();
  const [{ today }, goals] = await Promise.all([getClock(user.id), listGoals(user.id, "ACTIVE")]);
  return (
    <>
      <PageHeader title="New routine" />
      <RoutineForm today={today} goals={goals} />
    </>
  );
}
