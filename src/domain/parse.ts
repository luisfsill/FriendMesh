// Leitura do JSON que o servidor devolve: nada entra no app sem passar por aqui.

export type Row = Record<string, unknown>;
export const isRow = (v: unknown): v is Row => typeof v === "object" && v !== null && !Array.isArray(v);
export const str = (v: unknown): v is string => typeof v === "string" && v.length > 0;
export const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

export const row = (v: unknown): Row => (isRow(v) ? v : {});
export const text = (v: unknown): string => (typeof v === "string" ? v : "");
export const textOrNull = (v: unknown): string | null => (str(v) ? v : null);
export const count = (v: unknown): number => (num(v) ? v : 0);
export const numOrNull = (v: unknown): number | null => (num(v) ? v : null);
export const flag = (v: unknown): boolean => v === true;
/** Só endereços de foto https (ou http do banco local de desenvolvimento). */
export const photoUrl = (v: unknown): string | null => (typeof v === "string" && /^https:\/\/|^http:\/\/(127\.0\.0\.1|localhost|10\.|192\.168\.)/.test(v) ? v : null);

export function list<T>(v: unknown, parse: (r: unknown) => T | null): T[] {
  return Array.isArray(v) ? v.map(parse).filter((x): x is T => x !== null) : [];
}

/** Um dos valores aceitos, ou o padrão. */
export function oneOf<T extends string>(v: unknown, values: readonly T[], fallback: T): T {
  return values.includes(v as T) ? (v as T) : fallback;
}

/** Mapa de textos ({campo: texto}); o que não for texto sai. */
export function texts(v: unknown): Record<string, string> {
  return Object.fromEntries(Object.entries(row(v)).filter((e): e is [string, string] => typeof e[1] === "string"));
}
