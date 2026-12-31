"use client";
import { Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useAction } from "@/hooks/use-action";
import { formatMinutes } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AgendaItem, Kind } from "@/server/services/activity";

export const logPath = (kind: Kind, taskId: string, date: string) => `/api/logs/${kind}/${taskId}/${date}`;

/** Shows the new state at once, and falls back to the saved one if the request fails. */
export function useToggle(kind: Kind, taskId: string, date: string, saved: boolean) {
  const { run, pending } = useAction();
  const [tapped, setTapped] = useState<{ from: boolean; to: boolean } | null>(null);
  // Once fresh data arrives, `saved` differs from `from` and the tapped value is ignored.
  const done = tapped && tapped.from === saved ? tapped.to : saved;
  async function toggle() {
    if (pending) return;
    setTapped({ from: saved, to: !done });
    const ok = done ? await run("DELETE", logPath(kind, taskId, date)) : await run("PUT", logPath(kind, taskId, date), {});
    if (!ok) setTapped(null);
  }
  return { done, toggle, pending };
}

export function TaskRow({ item, date }: { item: AgendaItem; date: string }) {
  const { done, toggle } = useToggle(item.kind, item.taskId, date, item.done);
  const details = [
    item.parentTitle,
    item.week && item.week.target > 0 && `${item.week.done} of ${item.week.target} this week`,
    item.durationMinutes && formatMinutes(item.durationMinutes),
  ].filter(Boolean);
  return (
    <li className="flex items-center gap-1">
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={item.title}
        disabled={!item.canToggle}
        onClick={toggle}
        className="group -ml-2.5 flex size-12 shrink-0 items-center justify-center rounded-full disabled:opacity-45"
      >
        <span className={cn("flex size-7 items-center justify-center rounded-full border-2 transition-colors", done ? "border-primary bg-primary text-primary-foreground" : "border-input group-hover:border-primary")}>
          <Check className={cn("size-4", !done && "invisible")} strokeWidth={3} aria-hidden />
        </span>
      </button>
      <Link href={item.href} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2">
        <span className="min-w-0 flex-1">
          <span className={cn("block break-words font-medium", done && "text-muted-foreground line-through decoration-1")}>{item.title}</span>
          {details.length > 0 && <span className="block text-sm text-muted-foreground">{details.join(", ")}</span>}
        </span>
        {item.points > 0 && <span className="shrink-0 text-sm text-muted-foreground">{item.points} pts</span>}
      </Link>
    </li>
  );
}
