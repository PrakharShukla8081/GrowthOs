export type Tone = "FRIENDLY" | "FUNNY" | "MOTIVATIONAL" | "STRICT";
type Data =
  | { type: "UPCOMING_TASK"; name: string; minutes: number | null }
  | { type: "MISSED_TASK"; count: number; first: string }
  | { type: "DAILY_SUMMARY"; done: number; due: number; streak: number }
  | { type: "WEEKLY_SUMMARY"; done: number; missed: number; rate: number | null }
  | { type: "CHALLENGE_REMINDER"; name: string; left: number };
export type NotificationData = Data;

const tasks = (n: number) => `${n} ${n === 1 ? "task" : "tasks"}`;
const forMinutes = (m: number | null) => (m ? `${m} minutes` : "a few minutes");

/** No tone shames anyone. "Strict" is short and direct, not harsh. */
const LINES: { [K in Data["type"]]: Record<Tone, ((d: Extract<Data, { type: K }>) => string)[]> } = {
  UPCOMING_TASK: {
    FRIENDLY: [(d) => `Time for ${d.name}. Even ${forMinutes(d.minutes)} counts.`, (d) => `${d.name} is up next. You've got this.`],
    FUNNY: [(d) => `You promised yourself ${forMinutes(d.minutes)} of ${d.name}. Where did your future self disappear? 😂`, (d) => `${d.name} called. It misses you. 😄`],
    MOTIVATIONAL: [(d) => `${d.name} is waiting. Small progress today, big results tomorrow.`, (d) => `One more ${d.name} session, one step closer.`],
    STRICT: [(d) => `${d.name}. Now.`, (d) => `It's time for ${d.name}. Start.`],
  },
  MISSED_TASK: {
    FRIENDLY: [(d) => (d.count === 1 ? `${d.first} didn't happen yesterday. Today is a fresh start.` : `${tasks(d.count)} slipped yesterday, including ${d.first}. Today is a fresh start.`)],
    FUNNY: [(d) => `Yesterday, ${d.count === 1 ? d.first : tasks(d.count)} went on holiday without you. 🏖️ Back to it today?`],
    MOTIVATIONAL: [(d) => `Missing ${d.count === 1 ? d.first : tasks(d.count)} doesn't undo your progress. Pick one up today.`],
    STRICT: [(d) => `${d.count === 1 ? d.first : tasks(d.count)} missed yesterday. Do today's on time.`],
  },
  DAILY_SUMMARY: {
    FRIENDLY: [(d) => `You did ${d.done} of ${d.due} today.${d.streak > 1 ? ` That's ${d.streak} days in a row.` : ""} Rest well.`],
    FUNNY: [(d) => (d.done >= d.due ? `${d.done} out of ${d.due}. Show-off. 😎` : `${d.done} of ${d.due} today. The other ${d.due - d.done} are pretending not to look at you. 👀`)],
    MOTIVATIONAL: [(d) => `${d.done} of ${d.due} done today.${d.streak > 1 ? ` ${d.streak} days strong.` : ""} Every one of them counts.`],
    STRICT: [(d) => `Today: ${d.done} of ${d.due} done.${d.done < d.due ? " There's still time." : " Good."}`],
  },
  WEEKLY_SUMMARY: {
    FRIENDLY: [(d) => `Last week you finished ${tasks(d.done)}${d.rate === null ? "" : `, ${d.rate}% of your plan`}. Here's to the next one.`],
    FUNNY: [(d) => `Last week: ${tasks(d.done)} done, ${d.missed} escaped. 🏃 New week, new chase.`],
    MOTIVATIONAL: [(d) => `${tasks(d.done)} finished last week. Your new week starts now.`],
    STRICT: [(d) => `Last week: ${d.done} done, ${d.missed} missed. Plan this week.`],
  },
  CHALLENGE_REMINDER: {
    FRIENDLY: [(d) => `${tasks(d.left)} left today in ${d.name}. There's still time.`],
    FUNNY: [(d) => `${d.name} is tapping its foot. ${tasks(d.left)} to go. 😏`],
    MOTIVATIONAL: [(d) => `${tasks(d.left)} between you and another full day of ${d.name}.`],
    STRICT: [(d) => `${d.name}: ${tasks(d.left)} left today. Finish.`],
  },
};
const TITLES: Record<Data["type"], (d: Data) => string> = {
  UPCOMING_TASK: (d) => (d.type === "UPCOMING_TASK" ? d.name : ""),
  MISSED_TASK: () => "About yesterday",
  DAILY_SUMMARY: () => "Your day",
  WEEKLY_SUMMARY: () => "Your week",
  CHALLENGE_REMINDER: (d) => (d.type === "CHALLENGE_REMINDER" ? d.name : ""),
};

/** The same seed always gives the same line, so a retried job can't change the wording. */
export function compose(data: Data, tone: Tone, seed: string): { title: string; body: string } {
  const lines = LINES[data.type][tone] as ((d: Data) => string)[];
  const hash = [...seed].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  return { title: TITLES[data.type](data), body: lines[hash % lines.length]!(data) };
}

/** Quiet hours may cross midnight, for example 22:00 to 07:00. The end minute is not quiet. */
export function isQuiet(minute: number, start: number | null, end: number | null): boolean {
  if (start === null || end === null || start === end) return false;
  return start < end ? minute >= start && minute < end : minute >= start || minute < end;
}
/** True for up to an hour after `at`, so a late or skipped scheduler run still delivers. */
export const isDue = (minute: number, at: number, graceMinutes = 60) => minute >= at && minute < at + graceMinutes;
