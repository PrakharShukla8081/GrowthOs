import { Target } from "lucide-react";
import type { Metadata } from "next";
import { NewGoalDialog } from "@/components/goals/goal-form";
import { GoalMenu, UpdateProgress } from "@/components/goals/goal-menu";
import { GoalProgress } from "@/components/goals/goal-progress";
import { Badge } from "@/components/ui/badge";
import { Card, CardTitle } from "@/components/ui/card";
import { LinkTabs } from "@/components/ui/link-tabs";
import { EmptyState, PageHeader } from "@/components/ui/states";
import { formatLocalDate } from "@/lib/dates";
import { plural } from "@/lib/format";
import { CATEGORIES, GOAL_STATUSES, PRIORITIES } from "@/lib/validation/goal";
import { getClock } from "@/server/services/activity";
import { listGoals } from "@/server/services/goals";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Goals" };
type Status = keyof typeof GOAL_STATUSES;

export default async function GoalsPage({ searchParams }: PageProps<"/app/goals">) {
  const user = await requireUser();
  const [all, { today }, query] = await Promise.all([listGoals(user.id), getClock(user.id), searchParams]);
  const status: Status = Object.keys(GOAL_STATUSES).find((s) => s.toLowerCase() === query.status) as Status ?? "ACTIVE";
  const goals = all.filter((g) => g.status === status);
  return (
    <>
      <PageHeader title="Goals" description="What you're working toward, and how far along you are." action={<NewGoalDialog open={query.new === "1"} today={today} />} />
      {all.length > 0 && (
        <LinkTabs
          label="Goal status"
          tabs={(Object.entries(GOAL_STATUSES) as [Status, string][]).map(([key, label]) => ({
            href: key === "ACTIVE" ? "/app/goals" : `/app/goals?status=${key.toLowerCase()}`,
            label: `${label} (${all.filter((g) => g.status === key).length})`,
            active: key === status,
          }))}
        />
      )}
      {all.length === 0 ? (
        <EmptyState icon={Target} title="No goals yet">
          <p>Choose one thing for the next few months. &quot;Read 12 books by December&quot; is easier to follow than &quot;read more&quot;.</p>
        </EmptyState>
      ) : goals.length === 0 ? (
        <p className="text-muted-foreground">No {GOAL_STATUSES[status].toLowerCase()} goals.</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {goals.map((g) => (
            <li key={g.id}>
              <Card className="flex h-full flex-col">
                <div className="flex items-start justify-between gap-3">
                  <CardTitle className="min-w-0 break-words">{g.title}</CardTitle>
                  <GoalMenu goal={g} today={today} />
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Badge>{CATEGORIES[g.category]}</Badge>
                  <Badge>{PRIORITIES[g.priority]} priority</Badge>
                  {g.routines > 0 && <Badge>{plural(g.routines, "routine")}</Badge>}
                  {g.status === "ACTIVE" && g.endDate && g.endDate < today && <Badge tone="accent">Past its end date</Badge>}
                </div>
                {g.description && <p className="mt-3 line-clamp-3 break-words text-sm text-muted-foreground">{g.description}</p>}
                <div className="mt-auto pt-5"><GoalProgress goal={g} /></div>
                <p className="mt-3 text-sm text-muted-foreground">{formatLocalDate(g.startDate)}{g.endDate ? ` to ${formatLocalDate(g.endDate)}` : ", no end date"}</p>
                {g.targetValue !== null && (g.status === "ACTIVE" || g.status === "PAUSED") && <div className="mt-4"><UpdateProgress goal={g} /></div>}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
