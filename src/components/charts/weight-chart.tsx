import { formatLocalDate, toDbDate } from "@/lib/dates";
import { ChartCard } from "./chart";

/** Expects the oldest entry first. */
export const WeightChart = ({ entries, target }: { entries: { date: string; weightKg: number }[]; target: number | null }) => (
  <ChartCard
    title="Weight trend" description="Every entry, on a real time scale." kind="line" suffix=" kg" valueName="Weight"
    empty="Log your weight once and the trend will start here."
    target={target === null ? undefined : { value: target, label: "Target" }}
    points={entries.map((w) => ({ label: formatLocalDate(w.date, { day: "numeric", month: "short" }), full: formatLocalDate(w.date), value: w.weightKg, at: toDbDate(w.date).getTime() }))}
  />
);
