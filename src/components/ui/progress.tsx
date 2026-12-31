export const ProgressBar = ({ percent, label }: { percent: number; label: string }) => (
  <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="h-2 overflow-hidden rounded-full bg-surface-2">
    <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
  </div>
);
export const Stat = ({ label, value, sub }: { label: string; value: string; sub?: string }) => (
  <div className="rounded-card border bg-surface p-4 shadow-card">
    <dt className="text-sm text-muted-foreground">{label}</dt>
    <dd className="mt-1 font-display text-2xl font-semibold tracking-tight">{value}</dd>
    {sub && <dd className="mt-0.5 text-sm text-muted-foreground">{sub}</dd>}
  </div>
);
