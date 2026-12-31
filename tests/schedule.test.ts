import { describe, expect, it } from "vitest";
import { addDays } from "@/lib/dates";
import {
  canComplete, dailyStreak, describeRule, flexibleWeek, isScheduled, occurrences, rate, routineStreak, tally, type Plan, type Rule,
} from "@/lib/schedule";

const rule = (r: Partial<Rule> & Pick<Rule, "type">): Rule => ({ weekdays: [], timesPerWeek: null, monthDays: [], customDates: [], ...r });
const plan = (r: Partial<Rule> & Pick<Rule, "type">, p: Partial<Plan> = {}): Plan => {
  const start = p.start ?? "2027-01-04"; // a Monday
  return { start, end: null, pauses: [], versions: [{ ...rule(r), from: start }], ...p };
};
const set = (...d: string[]) => new Set(d);
const states = (p: Plan, done: Set<string>, from: string, to: string, today: string, week = 1) =>
  occurrences(p, done, { from, to }, today, week).map((o) => `${o.date.slice(5)} ${o.state}`);
const mwf = { type: "WEEKDAYS" as const, weekdays: [1, 3, 5] };
const three = { type: "FLEXIBLE_WEEKLY" as const, timesPerWeek: 3 };

describe("fixed schedules", () => {
  it("never counts unscheduled days as missed", () => {
    expect(states(plan(mwf), set("2027-01-04"), "2027-01-01", "2027-01-10", "2027-01-08")).toEqual(["01-04 done", "01-06 missed", "01-08 pending"]);
  });
  it("respects start, end and future days", () => {
    const p = plan({ type: "DAILY" }, { end: "2027-01-06" });
    expect(states(p, set(), "2026-12-01", "2027-02-01", "2027-01-05")).toEqual(["01-04 missed", "01-05 pending", "01-06 planned"]);
  });
  it("moves monthly day 31 to the last day of short months", () => {
    const p = plan({ type: "MONTHLY", monthDays: [31] }, { start: "2027-01-01" });
    for (const d of ["2027-01-31", "2027-02-28", "2027-04-30"]) expect(isScheduled(p, d)).toBe(true);
    for (const d of ["2027-01-30", "2027-03-30", "2027-02-27"]) expect(isScheduled(p, d)).toBe(false);
    expect(isScheduled(plan({ type: "MONTHLY", monthDays: [31] }, { start: "2028-01-01" }), "2028-02-29")).toBe(true);
  });
  it("uses exact custom dates", () => {
    const p = plan({ type: "CUSTOM_DATES", customDates: ["2027-01-09", "2027-02-01"] });
    expect(isScheduled(p, "2027-01-09")).toBe(true);
    expect(canComplete(p, "2027-01-10")).toBe(false);
  });
  it("keeps the old plan for past days when the schedule changes", () => {
    const p = plan(mwf);
    p.versions.push({ ...rule({ type: "WEEKDAYS", weekdays: [2] }), from: "2027-01-11" });
    expect(states(p, set(), "2027-01-04", "2027-01-17", "2027-01-20")).toEqual(["01-04 missed", "01-06 missed", "01-08 missed", "01-12 missed"]);
  });
  it("does not count paused days, and keeps completions made before", () => {
    const p = plan({ type: "DAILY" }, { pauses: [{ from: "2027-01-05", to: "2027-01-07" }, { from: "2027-01-09", to: null }] });
    expect(states(p, set("2027-01-05"), "2027-01-04", "2027-01-12", "2027-01-12")).toEqual(["01-04 missed", "01-05 done", "01-08 missed"]);
    expect(canComplete(p, "2027-01-06")).toBe(false);
  });
});

describe("flexible weekly schedules", () => {
  it("accepts any three days and owes nothing more", () => {
    const p = plan(three);
    expect(states(p, set("2027-01-05", "2027-01-06", "2027-01-10"), "2027-01-04", "2027-01-10", "2027-01-12")).toEqual(["01-05 done", "01-06 done", "01-10 done"]);
  });
  it("misses only the shortfall, and only once the week is over", () => {
    const p = plan(three);
    const week = (today: string) => tally(occurrences(p, set("2027-01-05"), { from: "2027-01-04", to: "2027-01-10" }, today, 1));
    expect(week("2027-01-10")).toEqual({ done: 1, missed: 0, open: 2 });
    expect(week("2027-01-11")).toEqual({ done: 1, missed: 2, open: 0 });
  });
  it("follows the user's own week start", () => {
    const done = set("2027-01-10"); // Sunday
    const p = plan(three, { start: "2026-12-01" });
    expect(flexibleWeek(p, done, "2027-01-09", "2027-01-09", 1)?.done).toBe(1);
    expect(flexibleWeek(p, done, "2027-01-09", "2027-01-09", 7)?.done).toBe(0);
  });
  it("owes a fair share of a week cut short", () => {
    expect(flexibleWeek(plan(three, { start: "2027-01-06" }), set(), "2027-01-06", "2027-01-06", 1)?.target).toBe(2);
    expect(flexibleWeek(plan(three, { start: "2027-01-10" }), set(), "2027-01-10", "2027-01-10", 1)?.target).toBe(0);
    // A 7 day challenge that starts on a Friday still adds up to 3.
    const p = plan(three, { start: "2027-01-08", end: "2027-01-14" });
    expect(tally(occurrences(p, set(), { from: p.start, to: p.end! }, "2027-02-01", 1)).missed).toBe(3);
  });
});

describe("streaks", () => {
  it("skips rest days and does not break on an unfinished today", () => {
    const item = { plan: plan(mwf), done: set("2027-01-04", "2027-01-06", "2027-01-08") };
    expect(dailyStreak([item], "2027-01-11", 1)).toEqual({ current: 3, best: 3 });
    expect(dailyStreak([item], "2027-01-12", 1)).toEqual({ current: 0, best: 3 });
    expect(routineStreak([item], "2027-01-11", 1)).toEqual({ current: 3, best: 3, unit: "day" });
  });
  it("counts weeks for flexible routines", () => {
    const done = set("2027-01-04", "2027-01-05", "2027-01-06", "2027-01-11", "2027-01-13", "2027-01-15", "2027-01-18");
    const item = { plan: plan(three), done };
    expect(routineStreak([item], "2027-01-20", 1)).toEqual({ current: 2, best: 2, unit: "week" });
    expect(routineStreak([item], "2027-01-25", 1)).toEqual({ current: 0, best: 2, unit: "week" });
    // Quiet days in a flexible plan never break the daily streak.
    expect(dailyStreak([item], "2027-01-20", 1).current).toBe(7);
  });
  it("needs every task of a routine", () => {
    const p = plan({ type: "DAILY" });
    const items = [{ plan: p, done: set("2027-01-04", "2027-01-05") }, { plan: p, done: set("2027-01-04") }];
    expect(routineStreak(items, "2027-01-06", 1).current).toBe(0);
    expect(dailyStreak(items, "2027-01-06", 1).current).toBe(2);
  });
  it("crosses a daylight-saving change and a year end", () => {
    const days = (from: string, n: number) => new Set(Array.from({ length: n }, (_, i) => addDays(from, i)));
    const p = plan({ type: "DAILY" }, { start: "2026-10-01" });
    expect(dailyStreak([{ plan: p, done: days("2026-10-01", 200) }], "2027-04-18", 1).current).toBe(200);
  });
});

describe("summaries", () => {
  it("reports no rate when nothing was due", () => {
    expect(rate({ done: 0, missed: 0 })).toBeNull();
    expect(rate({ done: 2, missed: 1 })).toBe(67);
  });
  it("describes schedules in words", () => {
    expect(describeRule(rule(mwf))).toBe("Mon, Wed, Fri");
    expect(describeRule(rule(three))).toBe("3 times a week, any day");
    expect(describeRule(rule({ type: "MONTHLY", monthDays: [22, 1, 13] }))).toBe("Monthly on the 1st, 13th, 22nd");
  });
});
