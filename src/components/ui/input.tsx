import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

// 16px text on phones stops iOS from zooming in on focus.
const control =
  "w-full min-w-0 rounded-control border border-input bg-surface px-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-offset-0 disabled:opacity-60 aria-invalid:border-destructive md:text-sm";

export const Input = ({ className, ...props }: ComponentProps<"input">) => (
  <input className={cn(control, "h-11 md:h-10", className)} {...props} />
);
export const Textarea = ({ className, ...props }: ComponentProps<"textarea">) => (
  <textarea className={cn(control, "min-h-24 py-2.5", className)} {...props} />
);
/** The browser's own select: on phones it opens the native picker. */
export const Select = ({ className, ...props }: ComponentProps<"select">) => (
  <select className={cn(control, "h-11 md:h-10", className)} {...props} />
);
export const Options = ({ of }: { of: Record<string, string> }) =>
  Object.entries(of).map(([value, label]) => <option key={value} value={value}>{label}</option>);
