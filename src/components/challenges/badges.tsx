import { Award, Lock } from "lucide-react";
import { ProgressBar } from "@/components/ui/progress";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Badge } from "@/server/services/overview";

export const Badges = ({ badges }: { badges: Badge[] }) => (
  <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
    {badges.map((b) => {
      const earned = b.value >= b.goal;
      const Icon = earned ? Award : Lock;
      return (
        <li key={b.title} className={cn("rounded-card border p-4", earned ? "border-primary bg-primary-soft" : "bg-surface")}>
          <Icon className={cn("size-5", earned ? "text-primary" : "text-muted-foreground")} aria-hidden />
          <p className="mt-2 font-medium">{b.title}<span className="sr-only">{earned ? ", earned" : ", not earned yet"}</span></p>
          <p className="text-sm text-muted-foreground">{b.text}</p>
          {!earned && (
            <div className="mt-3">
              <p className="mb-1.5 text-sm text-muted-foreground">{formatNumber(b.value)} of {formatNumber(b.goal)}</p>
              <ProgressBar percent={Math.floor((b.value / b.goal) * 100)} label={`${b.title} progress`} />
            </div>
          )}
        </li>
      );
    })}
  </ul>
);
