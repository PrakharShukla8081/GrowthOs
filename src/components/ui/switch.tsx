"use client";
import { Switch as S } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const Switch = ({ className, ...props }: ComponentProps<typeof S.Root>) => (
  <S.Root
    className={cn("relative h-7 w-12 shrink-0 rounded-full border border-input bg-surface-2 transition-colors disabled:opacity-50 data-[state=checked]:border-primary data-[state=checked]:bg-primary", className)}
    {...props}
  >
    <S.Thumb className="block size-5 translate-x-1 rounded-full bg-input transition-transform data-[state=checked]:translate-x-6 data-[state=checked]:bg-primary-foreground" />
  </S.Root>
);
