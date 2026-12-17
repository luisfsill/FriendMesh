import { addDays, dayKey, formatTime, minutesOfDay } from "./time";

const SHORT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many} atrás`;

/** "20:34 (9 minutos atrás)", "16 dez (1 dia atrás)", "2 nov" ou "2/11/2025". */
export function whenLabel(iso: string, now: Date): string {
  const d = new Date(iso);
  const minutes = Math.max(0, Math.floor((now.getTime() - d.getTime()) / 60_000));
  if (dayKey(d) === dayKey(now)) {
    const ago = minutes < 1 ? "agora" : minutes < 60 ? plural(minutes, "minuto", "minutos") : plural(Math.floor(minutes / 60), "hora", "horas");
    return `${formatTime(minutesOfDay(d))} (${ago})`;
  }
  const short = `${d.getDate()} ${SHORT[d.getMonth()]}`;
  for (let n = 1; n <= 7; n++) if (dayKey(addDays(now, -n)) === dayKey(d)) return `${short} (${plural(n, "dia", "dias")})`;
  return d.getFullYear() === now.getFullYear() ? short : `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

/** "sáb, 20 dez, 19:30" para eventos e encerramento de enquete. */
export function eventLabel(iso: string): string {
  const d = new Date(iso);
  const week = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"][d.getDay()];
  return `${week}, ${d.getDate()} ${SHORT[d.getMonth()]} ${d.getFullYear()}, ${formatTime(minutesOfDay(d))}`;
}

/** "20/12/2026" e "19:30" viram uma data; null se não existe. */
export function parseDateTime(date: string, time: string): Date | null {
  const d = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(date.trim());
  const t = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time.trim());
  if (!d || !t) return null;
  const out = new Date(Number(d[3]), Number(d[2]) - 1, Number(d[1]), Number(t[1]), Number(t[2]));
  return out.getDate() === Number(d[1]) && out.getMonth() === Number(d[2]) - 1 ? out : null;
}

export const pageCount = (total: number, per: number): number => Math.max(1, Math.ceil(total / per));
