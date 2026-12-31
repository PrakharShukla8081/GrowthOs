import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const Badge = ({ className, tone = "neutral", ...props }: ComponentProps<"span"> & { tone?: "neutral" | "accent" }) => (
  <span
    className={cn(
      "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium",
      tone === "accent" ? "bg-primary-soft text-primary" : "bg-surface-2 text-foreground",
      className,
    )}
    {...props}
  />
);
