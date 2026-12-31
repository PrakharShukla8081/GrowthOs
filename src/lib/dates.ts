/**
 * Date rules for the whole product.
 * A "local date" is a string such as "2027-01-31" in the user's own time zone.
 * It is stored in a PostgreSQL DATE column, so it never shifts between zones.
 */

/** Today's local date in an IANA time zone. */
export function todayIn(timezone: string, now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Local date to the Date value Prisma expects for a DATE column. */
export const toDbDate = (local: string) => new Date(`${local}T00:00:00.000Z`);
export const fromDbDate = (d: Date) => d.toISOString().slice(0, 10);

export function addDays(local: string, days: number): string {
  const d = toDbDate(local);
  d.setUTCDate(d.getUTCDate() + days);
  return fromDbDate(d);
}

/** 1 = Monday ... 7 = Sunday. */
export const isoWeekday = (local: string) => toDbDate(local).getUTCDay() || 7;

/** First and last local date of the week holding `local`, for the user's week start. */
export function weekOf(local: string, weekStartsOn: number) {
  const start = addDays(local, -((isoWeekday(local) - weekStartsOn + 7) % 7));
  return { start, end: addDays(start, 6) };
}

/** Minutes since local midnight in a time zone. */
export function minuteIn(timezone: string, now = new Date()) {
  const [h, m] = new Intl.DateTimeFormat("en-GB", { timeZone: timezone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now).split(":").map(Number) as [number, number];
  return h * 60 + m;
}

/** Hour of the day (0-23) in a time zone. */
export const hourIn = (timezone: string, now = new Date()) =>
  Number(new Intl.DateTimeFormat("en-GB", { timeZone: timezone, hour: "2-digit", hourCycle: "h23" }).format(now));

export const formatLocalDate = (local: string, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) =>
  new Intl.DateTimeFormat("en-IN", { ...options, timeZone: "UTC" }).format(toDbDate(local));
