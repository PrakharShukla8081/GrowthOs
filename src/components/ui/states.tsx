import { CircleAlert, type LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export const Skeleton = ({ className, ...props }: ComponentProps<"div">) => (
  <div aria-hidden className={cn("animate-pulse rounded-control bg-surface-2", className)} {...props} />
);

export function EmptyState({ icon: Icon, title, children, action }: {
  icon: LucideIcon; title: string; children: ReactNode; action?: ReactNode;
}) {
  return (
    <div className="rounded-card border border-dashed border-input/60 px-5 py-10 sm:px-10 sm:py-14">
      <Icon className="size-7 text-primary" aria-hidden />
      <h2 className="mt-4 text-xl font-semibold">{title}</h2>
      <div className="mt-2 max-w-prose text-muted-foreground">{children}</div>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function FormAlert({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="flex gap-2 rounded-control border border-destructive/40 px-3 py-2.5 text-sm text-destructive">
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

export const PageHeader = ({ title, description, action }: { title: string; description?: string; action?: ReactNode }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div>
      <h1 className="text-3xl font-semibold">{title}</h1>
      {description && <p className="mt-1.5 max-w-prose text-muted-foreground">{description}</p>}
    </div>
    {action}
  </div>
);
