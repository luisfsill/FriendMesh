/** Minutes since local midnight. May be fractional (seconds precision). */
export type Minutes = number;

/** Formats whole minutes of the day as "HH:MM". Fractions are dropped. */
export function formatTime(minutes: Minutes): string {
  const whole = Math.floor(minutes);
  const h = Math.floor(whole / 60) % 24;
  const m = whole % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Local calendar day as "YYYY-MM-DD". */
export function dayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Same local day, `days` later (DST-safe: built from calendar fields). */
export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Minutes since local midnight for an instant, with seconds precision. */
export function minutesOfDay(date: Date): Minutes {
  return date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60;
}

export const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
