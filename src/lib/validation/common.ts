import { z } from "zod";

/** { "endDate": "End date must be after..." }: first message per field. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) out[issue.path.join(".") || "form"] ??= issue.message;
  return out;
}

/** Calendar date without a time, e.g. "2027-01-31". */
export const dateString = z.iso.date("Enter a valid date");

/** Turns "" (an empty form field) into null. */
export const emptyToNull = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);

/** Optional number from a form field, where empty means null. */
export const optionalNumber = (min: number, max: number, message: string) =>
  z.preprocess(emptyToNull, z.coerce.number({ error: message }).min(min, message).max(max, message).nullable());

export const isTimezone = (tz: string) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};
