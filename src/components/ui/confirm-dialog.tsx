"use client";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useAction } from "@/hooks/use-action";
import { Button } from "./button";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "./dialog";

/** Asks before deleting. Give either a trigger, or open and onOpenChange. */
export function ConfirmDelete({ trigger, open, onOpenChange, title, text, action, path, done, goTo }: {
  trigger?: ReactNode; open?: boolean; onOpenChange?: (open: boolean) => void;
  title: string; text: string; action: string; path: string; done: string; goTo?: string;
}) {
  const router = useRouter();
  const { run, pending } = useAction();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent title={title} description={text}>
        <div className="flex justify-end gap-2">
          <DialogClose asChild><Button variant="ghost">Cancel</Button></DialogClose>
          <Button
            variant="destructive"
            loading={pending}
            onClick={async () => {
              if (!(await run("DELETE", path, undefined, done))) return;
              onOpenChange?.(false);
              if (goTo) router.replace(goTo);
            }}
          >
            {action}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
