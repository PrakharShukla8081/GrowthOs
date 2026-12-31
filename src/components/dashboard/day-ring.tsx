/** One arc per planned task, filled as tasks are done. The same idea as the rings in the logo. */
export function DayRing({ done, due }: { done: number; due: number }) {
  const r = 42;
  const parts = Math.min(due, 24);
  const filled = due <= 24 ? done : Math.floor((done / due) * 24);
  const around = 2 * Math.PI * r;
  const gap = parts > 1 ? 9 : 0;
  const arc = around / Math.max(parts, 1) - gap;
  return (
    <div className="relative size-28 shrink-0">
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" fill="none" strokeWidth="7" strokeLinecap="round" aria-hidden>
        {parts === 0 ? <circle cx="50" cy="50" r={r} stroke="var(--surface-2)" /> : Array.from({ length: parts }, (_, i) => (
          <circle key={i} cx="50" cy="50" r={r} stroke={i < filled ? "var(--primary)" : "var(--surface-2)"} strokeDasharray={`${arc} ${around - arc}`} strokeDashoffset={-(i * (arc + gap) + gap / 2)} />
        ))}
      </svg>
      <p className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-2xl font-semibold">{due === 0 ? "0" : `${Math.floor((done / due) * 100)}%`}</span>
        <span className="text-xs text-muted-foreground">{done} of {due}</span>
      </p>
    </div>
  );
}
