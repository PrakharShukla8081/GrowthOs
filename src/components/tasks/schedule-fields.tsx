"use client";
import { X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { formatLocalDate } from "@/lib/dates";
import { WEEKDAY_SHORT, type Rule, type ScheduleType } from "@/lib/schedule";
import { cn } from "@/lib/utils";
import { SCHEDULE_TYPES } from "@/lib/validation/routine";

export const emptyRule = (type: ScheduleType = "DAILY"): Rule => ({ type, weekdays: [1, 3, 5], timesPerWeek: 3, monthDays: [1], customDates: [] });
/** Fills in the unused fields, so switching type starts from something sensible. */
export const editableRule = (r: Rule): Rule => {
  const d = emptyRule(r.type);
  return { type: r.type, weekdays: r.weekdays.length ? r.weekdays : d.weekdays, timesPerWeek: r.timesPerWeek ?? d.timesPerWeek, monthDays: r.monthDays.length ? r.monthDays : d.monthDays, customDates: r.customDates };
};
/** Keeps only the field that belongs to the chosen type, as the API expects. */
export function toSchedule(r: Rule) {
  switch (r.type) {
    case "DAILY": return { type: r.type };
    case "WEEKDAYS": return { type: r.type, weekdays: r.weekdays };
    case "FLEXIBLE_WEEKLY": return { type: r.type, timesPerWeek: r.timesPerWeek };
    case "MONTHLY": return { type: r.type, monthDays: r.monthDays };
    case "CUSTOM_DATES": return { type: r.type, customDates: r.customDates };
  }
}

const flip = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

function Toggle({ on, label, children, onClick }: { on: boolean; label: string; children: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={on} aria-label={label} onClick={onClick} className={cn("h-11 min-w-0 rounded-control border text-sm", on ? "border-primary bg-primary font-semibold text-primary-foreground" : "border-input/60 bg-surface hover:bg-surface-2")}>
      {children}
    </button>
  );
}

export function ScheduleFields({ value, onChange, types, errors, path }: {
  value: Rule; onChange: (r: Rule) => void; types: ScheduleType[]; errors: Record<string, string>; path: string;
}) {
  const [date, setDate] = useState("");
  const error = Object.entries(errors).find(([k]) => k.startsWith(path))?.[1];
  return (
    <div className="space-y-3">
      <Field label="How often" path={`${path}.type`}>
        {(c) => (
          <Select {...c} value={value.type} onChange={(e) => onChange({ ...value, type: e.target.value as ScheduleType })}>
            {types.map((t) => <option key={t} value={t}>{SCHEDULE_TYPES[t]}</option>)}
          </Select>
        )}
      </Field>
      {value.type === "WEEKDAYS" && (
        <div role="group" aria-label="Weekdays" className="grid grid-cols-7 gap-1.5">
          {WEEKDAY_SHORT.map((d, i) => <Toggle key={d} label={d} on={value.weekdays.includes(i + 1)} onClick={() => onChange({ ...value, weekdays: flip(value.weekdays, i + 1) })}>{d}</Toggle>)}
        </div>
      )}
      {value.type === "FLEXIBLE_WEEKLY" && (
        <div>
          <div role="group" aria-label="Times per week" className="grid grid-cols-7 gap-1.5">
            {[1, 2, 3, 4, 5, 6, 7].map((n) => <Toggle key={n} label={`${n} per week`} on={value.timesPerWeek === n} onClick={() => onChange({ ...value, timesPerWeek: n })}>{n}</Toggle>)}
          </div>
          <p className="mt-1.5 text-sm text-muted-foreground">Any days you like. Only sessions still owed when the week ends count as missed.</p>
        </div>
      )}
      {value.type === "MONTHLY" && (
        <div>
          <div role="group" aria-label="Days of the month" className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: 31 }, (_, i) => i + 1).map((n) => <Toggle key={n} label={`Day ${n}`} on={value.monthDays.includes(n)} onClick={() => onChange({ ...value, monthDays: flip(value.monthDays, n) })}>{n}</Toggle>)}
          </div>
          <p className="mt-1.5 text-sm text-muted-foreground">In shorter months, days 29 to 31 move to the last day.</p>
        </div>
      )}
      {value.type === "CUSTOM_DATES" && (
        <div>
          <div className="flex items-end gap-2">
            <Field label="Date" path={`${path}.date`} className="flex-1">{(c) => <Input {...c} type="date" value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
            <Button variant="outline" disabled={!date} onClick={() => { onChange({ ...value, customDates: [...new Set([...value.customDates, date])].sort() }); setDate(""); }}>Add date</Button>
          </div>
          <ul className="mt-3 flex flex-wrap gap-2">
            {value.customDates.map((d) => (
              <li key={d}>
                <button type="button" aria-label={`Remove ${formatLocalDate(d)}`} onClick={() => onChange({ ...value, customDates: value.customDates.filter((x) => x !== d) })} className="flex h-11 items-center gap-1.5 rounded-control bg-surface-2 px-3 text-sm md:h-9">
                  {formatLocalDate(d)} <X className="size-3.5" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {error && <p data-error className="text-sm font-medium text-destructive">{error}</p>}
    </div>
  );
}
