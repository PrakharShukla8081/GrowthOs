"use client";
import { Check, Minus, X } from "lucide-react";
import { formatLocalDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { GridCell, Kind } from "@/server/services/activity";
import { useToggle } from "./task-row";

const WORDS: Record<GridCell["state"], string> = {
  done: "done", missed: "missed", pending: "not done yet", planned: "planned", open: "optional day", off: "nothing planned",
};

function Cell({ kind, taskId, cell }: { kind: Kind; taskId: string; cell: GridCell }) {
  const { done, toggle } = useToggle(kind, taskId, cell.date, cell.state === "done");
  const state = done ? "done" : cell.state === "done" ? "pending" : cell.state;
  const Icon = state === "done" ? Check : state === "missed" ? X : state === "off" ? Minus : null;
  return (
    <button
      type="button"
      disabled={!cell.canToggle}
      onClick={toggle}
      aria-pressed={done}
      aria-label={`${formatLocalDate(cell.date, { weekday: "short", day: "numeric", month: "short" })}: ${WORDS[state]}`}
      className={cn(
        "flex h-12 w-full flex-col items-center justify-center rounded-lg text-xs leading-tight",
        state === "done" && "bg-primary font-semibold text-primary-foreground",
        state === "missed" && "border border-input text-foreground",
        (state === "pending" || state === "open") && "border border-dashed border-input",
        state === "planned" && "bg-surface-2",
        state === "off" && "text-muted-foreground",
        cell.isToday && "outline-2 outline-offset-2 outline-primary",
      )}
    >
      {Number(cell.date.slice(8))}
      {Icon ? <Icon className="size-3.5" aria-hidden /> : <span className="h-3.5" />}
    </button>
  );
}

/** Rows are weeks. Tap a day to complete or undo it. */
export function TaskGrid({ kind, taskId, cells }: { kind: Kind; taskId: string; cells: GridCell[] }) {
  return (
    <div className="max-w-md">
      <div aria-hidden className="mb-1.5 grid grid-cols-7 gap-1.5 text-center text-xs text-muted-foreground">
        {cells.slice(0, 7).map((c) => <span key={c.date}>{formatLocalDate(c.date, { weekday: "short" })}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((c) => <Cell key={c.date} kind={kind} taskId={taskId} cell={c} />)}
      </div>
    </div>
  );
}
export const GridKey = () => (
  <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
    <li className="flex items-center gap-1.5"><Check className="size-3.5" aria-hidden /> Done</li>
    <li className="flex items-center gap-1.5"><X className="size-3.5" aria-hidden /> Missed</li>
    <li className="flex items-center gap-1.5"><span className="size-3.5 rounded border border-dashed border-input" aria-hidden /> Can be done</li>
    <li className="flex items-center gap-1.5"><Minus className="size-3.5" aria-hidden /> Nothing planned</li>
  </ul>
);
