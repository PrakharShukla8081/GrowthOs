"use client";
import { X } from "lucide-react";
import { Dialog as D } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;

/** A bottom sheet on phones, a centred dialog from the `sm` breakpoint up. */
export function DialogContent({ title, description, children, className }: {
  title: string; description?: string; children: ReactNode; className?: string;
}) {
  return (
    <D.Portal>
      <D.Overlay className="fixed inset-0 z-50 bg-black/50" />
      <D.Content
        {...(description ? {} : { "aria-describedby": undefined })}
        className={cn(
          "pop fixed inset-x-0 bottom-0 z-50 max-h-[90dvh] overflow-y-auto rounded-t-2xl border bg-surface p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-pop",
          "sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-full sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:p-6",
          className,
        )}
      >
        <div className="mb-5 pr-10">
          <D.Title className="text-xl font-semibold">{title}</D.Title>
          {description && <D.Description className="mt-1 text-sm text-muted-foreground">{description}</D.Description>}
        </div>
        {children}
        <D.Close aria-label="Close" className="absolute right-3 top-3 inline-flex size-11 items-center justify-center rounded-control text-muted-foreground hover:bg-surface-2">
          <X className="size-5" aria-hidden />
        </D.Close>
      </D.Content>
    </D.Portal>
  );
}
