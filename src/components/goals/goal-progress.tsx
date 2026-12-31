import { ProgressBar } from "@/components/ui/progress";
import { formatNumber } from "@/lib/format";
import type { Goal } from "@/server/services/goals";

/** Only goals with a number to reach have a progress bar. */
export function GoalProgress({ goal }: { goal: Pick<Goal, "title" | "currentValue" | "targetValue" | "unit"> }) {
  if (goal.targetValue === null) return <p className="text-sm text-muted-foreground">No measurable target</p>;
  const percent = Math.min(100, Math.floor((goal.currentValue / goal.targetValue) * 100));
  return (
    <div>
      <div className="flex justify-between gap-3 text-sm">
        <span>{formatNumber(goal.currentValue)} of {formatNumber(goal.targetValue)}{goal.unit && ` ${goal.unit}`}</span>
        <span className="font-medium">{percent}%</span>
      </div>
      <div className="mt-2"><ProgressBar percent={percent} label={`${goal.title} progress`} /></div>
    </div>
  );
}
