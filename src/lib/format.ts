const decimals = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
const oneDecimal = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 1 });

export const formatNumber = (n: number) => decimals.format(n);
export const formatKg = (n: number) => `${oneDecimal.format(n)} kg`;
/** "+1.2 kg", "−0.4 kg", "No change". */
export const formatChange = (n: number) => (Math.abs(n) < 0.05 ? "No change" : `${n > 0 ? "+" : "−"}${oneDecimal.format(Math.abs(n))} kg`);
/** "45 min", "2 h", "1 h 30 min". */
export function formatMinutes(total: number) {
  const h = Math.floor(total / 60);
  const m = Math.round(total % 60);
  return h === 0 ? `${m} min` : m === 0 ? `${h} h` : `${h} h ${m} min`;
}
export const plural = (n: number, one: string, many = `${one}s`) => `${formatNumber(n)} ${n === 1 ? one : many}`;

/** Minutes after midnight to and from the value of a time input. */
export const toTime = (m: number | null) => (m === null ? "" : `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
export function toMinute(value: unknown) {
  const [h, m] = String(value ?? "").split(":").map(Number);
  return h === undefined || m === undefined || Number.isNaN(h + m) ? null : h * 60 + m;
}
