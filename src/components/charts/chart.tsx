"use client";
import {
  Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";

/** `value` is null when there is no data, which is drawn as a gap and never as zero. */
export type Point = { label: string; full: string; value: number | null; note?: string; at?: number };

type Props = {
  title: string;
  description: string;
  points: Point[];
  kind: "bar" | "line";
  /** Added after each number, for example "%" or " kg". */
  suffix: string;
  valueName: string;
  empty: string;
  max?: number;
  target?: { value: number; label: string };
};

const axis = { stroke: "var(--border)", tick: { fill: "var(--muted-foreground)", fontSize: 12 }, tickLine: false } as const;

/** One series per chart, so the title names it and no legend is needed. The table holds every value. */
export function ChartCard({ title, description, points, kind, suffix, valueName, empty, max, target }: Props) {
  const known = points.filter((p) => p.value !== null);
  const text = (v: number) => `${v.toLocaleString("en-IN", { maximumFractionDigits: 1 })}${suffix}`;
  const values = known.map((p) => p.value!).concat(target ? [target.value] : []);
  const pad = (Math.max(...values) - Math.min(...values)) * 0.15 || 1;
  const tooltip = (
    <Tooltip
      cursor={kind === "bar" ? { fill: "var(--surface-2)" } : { stroke: "var(--input)" }}
      isAnimationActive={false}
      content={({ active, payload }) => {
        const p = payload?.[0]?.payload as Point | undefined;
        if (!active || !p || p.value === null) return null;
        return (
          <div className="rounded-lg border bg-surface px-3 py-2 text-sm shadow-pop">
            <p className="font-semibold">{text(p.value)}</p>
            <p className="text-muted-foreground">{p.full}</p>
            {p.note && <p className="text-muted-foreground">{p.note}</p>}
          </div>
        );
      }}
    />
  );
  const margin = { top: 12, right: 8, left: 0, bottom: 0 };
  return (
    <Card>
      <CardTitle>{title}</CardTitle>
      <CardDescription>{description}</CardDescription>
      {known.length === 0 ? (
        <p className="mt-5 rounded-control border border-dashed border-input/60 px-4 py-8 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <>
          <div className="mt-5 h-56" role="img" aria-label={`${title}. The table below lists the values.`}>
            <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 224 }}>
              {kind === "bar" ? (
                <BarChart data={points} margin={margin} accessibilityLayer={false}>
                  <CartesianGrid vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="label" {...axis} interval="preserveStartEnd" minTickGap={14} />
                  <YAxis {...axis} axisLine={false} width={48} domain={[0, max ?? "auto"]} allowDecimals={false} tickFormatter={(v: number) => `${v}${suffix.trim() === "%" ? "%" : ""}`} />
                  {tooltip}
                  {target && <ReferenceLine y={target.value} ifOverflow="extendDomain" stroke="var(--muted-foreground)" strokeWidth={1.5} strokeDasharray="6 4" label={{ value: `${target.label} ${text(target.value)}`, position: "insideTopLeft", fill: "var(--foreground)", fontSize: 12 }} />}
                  <Bar dataKey="value" fill="var(--primary)" maxBarSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                </BarChart>
              ) : (
                <LineChart data={known} margin={margin} accessibilityLayer={false}>
                  <CartesianGrid vertical={false} stroke="var(--border)" />
                  {/* Real time scale, so a gap of a month looks longer than a gap of a day. */}
                  <XAxis dataKey="at" type="number" scale="time" domain={["dataMin", "dataMax"]} {...axis} minTickGap={30} tickFormatter={(t: number) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }).format(t)} />
                  <YAxis {...axis} axisLine={false} width={44} domain={[Math.floor(Math.min(...values) - pad), Math.ceil(Math.max(...values) + pad)]} allowDecimals={false} />
                  {tooltip}
                  {target && <ReferenceLine y={target.value} stroke="var(--muted-foreground)" strokeWidth={1.5} strokeDasharray="6 4" label={{ value: `${target.label} ${text(target.value)}`, position: "insideBottomLeft", fill: "var(--muted-foreground)", fontSize: 12 }} />}
                  <Line dataKey="value" stroke="var(--primary)" strokeWidth={2} dot={known.length <= 40 ? { r: 4, fill: "var(--primary)", stroke: "var(--surface)", strokeWidth: 2 } : false} activeDot={{ r: 6, stroke: "var(--surface)", strokeWidth: 2 }} isAnimationActive={false} />
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
          <details className="mt-3">
            <summary className="cursor-pointer py-2 text-sm font-medium text-primary">Show as a table</summary>
            <div className="mt-1 max-h-72 overflow-y-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b text-left"><th className="py-2 font-medium">Date</th><th className="py-2 text-right font-medium">{valueName}</th></tr></thead>
                <tbody>
                  {points.map((p) => (
                    <tr key={p.full} className="border-b last:border-0">
                      <td className="py-2">{p.full}</td>
                      <td className="py-2 text-right">{p.value === null ? <span className="text-muted-foreground">No data</span> : text(p.value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </Card>
  );
}
