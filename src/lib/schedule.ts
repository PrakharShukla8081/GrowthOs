import { addDays, isoWeekday, weekOf } from "./dates";

/**
 * The schedule engine. Pure functions over local date strings, so results never
 * depend on the server's clock or zone. Rules are described in docs/SCHEDULES.md.
 */

export type ScheduleType = "DAILY" | "WEEKDAYS" | "FLEXIBLE_WEEKLY" | "MONTHLY" | "CUSTOM_DATES";
export type Rule = {
  type: ScheduleType;
  weekdays: number[];
  timesPerWeek: number | null;
  monthDays: number[];
  customDates: string[];
};
/** A rule and the first date it applies to. */
export type Version = Rule & { from: string };
export const ruleOf = ({ type, weekdays, timesPerWeek, monthDays, customDates }: Rule): Rule => ({ type, weekdays, timesPerWeek, monthDays, customDates });
/** Inclusive range. `to` is null while still paused. */
export type Pause = { from: string; to: string | null };
export type Plan = { start: string; end: string | null; versions: Version[]; pauses: Pause[] };

/** done: completed. missed: the day has passed. pending: still possible. planned: in the future. */
export type State = "done" | "missed" | "pending" | "planned";
/** `flexible` marks sessions still owed to a weekly target rather than to that exact day. */
export type Occurrence = { date: string; state: State; flexible: boolean };

const max = (a: string, b: string) => (a > b ? a : b);
const min = (a: string, b: string) => (a < b ? a : b);

export const isPaused = (pauses: Pause[], date: string) => pauses.some((p) => date >= p.from && (p.to === null || date <= p.to));

/** The rule in force on a date, or null when the plan is not running that day. */
export function ruleOn(plan: Plan, date: string): Version | null {
  if (date < plan.start || (plan.end !== null && date > plan.end) || isPaused(plan.pauses, date)) return null;
  let latest: Version | null = null;
  let earliest: Version | null = null;
  for (const v of plan.versions) {
    if (v.from <= date && (!latest || v.from > latest.from)) latest = v;
    if (!earliest || v.from < earliest.from) earliest = v;
  }
  return latest ?? earliest;
}

function falls(rule: Rule, date: string): boolean {
  switch (rule.type) {
    case "DAILY":
      return true;
    case "WEEKDAYS":
      return rule.weekdays.includes(isoWeekday(date));
    case "MONTHLY": {
      const day = Number(date.slice(8));
      if (rule.monthDays.includes(day)) return true;
      // Day 29, 30 or 31 falls on the last day of a shorter month.
      const isLastDay = addDays(date, 1).slice(8) === "01";
      return isLastDay && rule.monthDays.some((d) => d > day);
    }
    case "CUSTOM_DATES":
      return rule.customDates.includes(date);
    case "FLEXIBLE_WEEKLY":
      return false; // owed to the week, not to a day
  }
}

/** True when this exact day is planned. Always false for flexible weekly plans. */
export function isScheduled(plan: Plan, date: string): boolean {
  const rule = ruleOn(plan, date);
  return rule !== null && falls(rule, date);
}

/** Planned days can be completed, and so can any running day of a flexible week. */
export function canComplete(plan: Plan, date: string): boolean {
  const rule = ruleOn(plan, date);
  return rule !== null && (rule.type === "FLEXIBLE_WEEKLY" || falls(rule, date));
}

export type FlexibleWeek = { target: number; done: number; deadline: string; openDays: number };

/**
 * Where a flexible plan stands in the week holding `date`. A week cut short by a
 * start, an end or a pause owes a fair share: 3 times a week over 5 days is 2.
 */
export function flexibleWeek(plan: Plan, done: ReadonlySet<string>, date: string, today: string, weekStartsOn: number): FlexibleWeek | null {
  const { start } = weekOf(date, weekStartsOn);
  let eligible = 0, completed = 0, openDays = 0, times = 0, deadline = "";
  for (let i = 0; i < 7; i++) {
    const day = addDays(start, i);
    const rule = ruleOn(plan, day);
    if (rule?.type !== "FLEXIBLE_WEEKLY") continue;
    eligible++;
    times = rule.timesPerWeek ?? 0;
    deadline = day;
    if (done.has(day)) completed++;
    else if (day >= today) openDays++;
  }
  if (eligible === 0) return null;
  return { target: Math.min(eligible, Math.round((times * eligible) / 7)), done: completed, deadline, openDays };
}

/** Everything that happened or is planned between two dates, both included. */
export function occurrences(
  plan: Plan,
  done: ReadonlySet<string>,
  range: { from: string; to: string },
  today: string,
  weekStartsOn: number,
): Occurrence[] {
  const out: Occurrence[] = [];
  // A completion always counts, even if the plan has changed since.
  for (const date of done) if (date >= range.from && date <= range.to) out.push({ date, state: "done", flexible: false });

  const from = max(range.from, plan.start);
  const to = plan.end === null ? range.to : min(range.to, plan.end);
  for (let date = from; date <= to; date = addDays(date, 1)) {
    if (!done.has(date) && isScheduled(plan, date)) {
      out.push({ date, state: date < today ? "missed" : date === today ? "pending" : "planned", flexible: false });
    }
  }
  if (plan.versions.some((v) => v.type === "FLEXIBLE_WEEKLY")) {
    for (let week = weekOf(from, weekStartsOn).start; week <= to; week = addDays(week, 7)) {
      const w = flexibleWeek(plan, done, week, today, weekStartsOn);
      if (!w || w.deadline < range.from || w.deadline > range.to) continue;
      const state: State = w.deadline < today ? "missed" : weekOf(today, weekStartsOn).start >= week ? "pending" : "planned";
      for (let owed = w.target - w.done; owed > 0; owed--) out.push({ date: w.deadline, state, flexible: true });
    }
  }
  return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

export type Tally = { done: number; missed: number; open: number };

export function tally(list: Occurrence[]): Tally {
  const t = { done: 0, missed: 0, open: 0 };
  for (const o of list) {
    if (o.state === "done") t.done++;
    else if (o.state === "missed") t.missed++;
    else t.open++;
  }
  return t;
}
/** Share of settled activities that were done. Null, not 0, when nothing was due. */
export const rate = ({ done, missed }: Pick<Tally, "done" | "missed">) =>
  done + missed === 0 ? null : Math.round((done / (done + missed)) * 100);
/** Share of everything planned that is done. Never rounds up to 100. */
export const share = ({ done, missed, open }: Tally) =>
  done + missed + open === 0 ? null : Math.floor((done / (done + missed + open)) * 100);

export type Streak = { current: number; best: number };

function countStreak(steps: Iterable<"kept" | "broken" | "neutral">): Streak {
  let current = 0, best = 0;
  for (const s of steps) {
    if (s === "kept") best = Math.max(best, ++current);
    else if (s === "broken") current = 0;
  }
  return { current, best };
}

type Tracked = { plan: Plan; done: ReadonlySet<string> };

/**
 * Days in a row with at least one completed activity. Days with nothing planned are
 * skipped, and today can't break the streak until it is over.
 */
export function dailyStreak(items: Tracked[], today: string, weekStartsOn: number): Streak {
  const days = new Map<string, { done: boolean; missed: boolean }>();
  for (const { plan, done } of items) {
    const first = [...done].reduce(min, plan.start);
    for (const o of occurrences(plan, done, { from: first, to: today }, today, weekStartsOn)) {
      if (o.flexible) continue; // owed to a week, so no single day failed
      const day = days.get(o.date) ?? { done: false, missed: false };
      if (o.state === "done") day.done = true;
      if (o.state === "missed") day.missed = true;
      days.set(o.date, day);
    }
  }
  const sorted = [...days.entries()].sort(([a], [b]) => (a < b ? -1 : 1));
  return countStreak(sorted.map(([, d]) => (d.done ? "kept" : d.missed ? "broken" : "neutral")));
}

/**
 * One routine's streak: planned days in a row with every task done, or, for flexible
 * plans, weeks in a row that met their target. Counted from the last switch between the two.
 */
export function routineStreak(items: Tracked[], today: string, weekStartsOn: number): Streak & { unit: "day" | "week" } {
  const plan = items[0]?.plan;
  const versions = [...(plan?.versions ?? [])].sort((a, b) => (a.from < b.from ? -1 : 1));
  const flexible = versions.at(-1)?.type === "FLEXIBLE_WEEKLY";
  if (!plan) return { current: 0, best: 0, unit: "day" };
  let since = plan.start;
  versions.forEach((v, i) => {
    if (i > 0 && (v.type === "FLEXIBLE_WEEKLY") !== (versions[i - 1]!.type === "FLEXIBLE_WEEKLY")) since = v.from;
  });

  if (!flexible) {
    const days = new Map<string, "kept" | "broken" | "neutral">();
    for (const { plan: p, done } of items) {
      for (const o of occurrences(p, done, { from: since, to: today }, today, weekStartsOn)) {
        const before = days.get(o.date) ?? "kept";
        days.set(o.date, before === "broken" || o.state === "missed" ? "broken" : before === "neutral" || o.state === "pending" ? "neutral" : "kept");
      }
    }
    const sorted = [...days.entries()].sort(([a], [b]) => (a < b ? -1 : 1));
    return { ...countStreak(sorted.map(([, s]) => s)), unit: "day" };
  }

  const steps: ("kept" | "broken" | "neutral")[] = [];
  for (let week = weekOf(since, weekStartsOn).start; week <= today; week = addDays(week, 7)) {
    const weeks = items.map((i) => flexibleWeek(i.plan, i.done, week, today, weekStartsOn)).filter((w) => w !== null && w.target > 0) as FlexibleWeek[];
    if (weeks.length === 0) continue;
    const met = weeks.every((w) => w.done >= w.target);
    steps.push(met ? "kept" : weeks.some((w) => w.done < w.target && w.deadline < today) ? "broken" : "neutral");
  }
  return { ...countStreak(steps), unit: "week" };
}

export const WEEKDAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const ordinal = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;

/** "Mon, Wed, Fri", "3 times a week", "Monthly on the 1st". */
export function describeRule(rule: Rule): string {
  switch (rule.type) {
    case "DAILY":
      return "Every day";
    case "WEEKDAYS":
      return rule.weekdays.length === 7 ? "Every day" : [...rule.weekdays].sort().map((d) => WEEKDAY_SHORT[d - 1]).join(", ");
    case "FLEXIBLE_WEEKLY":
      return `${rule.timesPerWeek === 1 ? "Once" : `${rule.timesPerWeek} times`} a week, any day`;
    case "MONTHLY":
      return `Monthly on the ${[...rule.monthDays].sort((a, b) => a - b).map(ordinal).join(", ")}`;
    case "CUSTOM_DATES":
      return rule.customDates.length === 1 ? "One date" : `${rule.customDates.length} chosen dates`;
  }
}
