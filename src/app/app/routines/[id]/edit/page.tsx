import type { Metadata } from "next";
import { RoutineForm } from "@/components/routines/routine-form";
import { PageHeader } from "@/components/ui/states";
import { orNotFound } from "@/server/page";
import { getClock } from "@/server/services/activity";
import { listGoals } from "@/server/services/goals";
import { getRoutine } from "@/server/services/routines";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Edit routine" };

export default async function EditRoutinePage({ params }: PageProps<"/app/routines/[id]/edit">) {
  const user = await requireUser();
  const { id } = await params;
  const [routine, { today }, active] = await Promise.all([orNotFound(getRoutine(user.id, id)), getClock(user.id), listGoals(user.id, "ACTIVE")]);
  // The linked goal stays selectable even when it is paused or complete.
  const goals = routine.goal && !active.some((g) => g.id === routine.goal!.id) ? [routine.goal, ...active] : active;
  return (
    <>
      <PageHeader title="Edit routine" />
      <RoutineForm today={today} goals={goals} routine={routine} />
    </>
  );
}
