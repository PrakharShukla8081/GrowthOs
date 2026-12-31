"use client";
import { Check } from "lucide-react";
import { DropdownMenu as M } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const DropdownMenu = M.Root;
export const DropdownMenuTrigger = M.Trigger;
export const DropdownMenuRadioGroup = M.RadioGroup;

const item =
  "flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm outline-none data-highlighted:bg-surface-2 md:min-h-9 [&_svg]:size-4";

export const DropdownMenuContent = ({ className, ...props }: ComponentProps<typeof M.Content>) => (
  <M.Portal>
    <M.Content sideOffset={8} collisionPadding={12} className={cn("pop z-50 min-w-56 rounded-xl border bg-surface p-1.5 shadow-pop", className)} {...props} />
  </M.Portal>
);
export const DropdownMenuItem = ({ className, ...props }: ComponentProps<typeof M.Item>) => (
  <M.Item className={cn(item, className)} {...props} />
);
export const DropdownMenuLabel = ({ className, ...props }: ComponentProps<typeof M.Label>) => (
  <M.Label className={cn("px-2.5 pb-1 pt-2 text-xs font-medium text-muted-foreground", className)} {...props} />
);
export const DropdownMenuSeparator = () => <M.Separator className="my-1.5 h-px bg-border" />;
export const DropdownMenuRadioItem = ({ className, children, ...props }: ComponentProps<typeof M.RadioItem>) => (
  <M.RadioItem className={cn(item, className)} {...props}>
    {children}
    <M.ItemIndicator className="ml-auto"><Check aria-hidden /></M.ItemIndicator>
  </M.RadioItem>
);
