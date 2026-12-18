import { photoLink } from "./access";
import { parseShownBadge, type ShownBadge } from "./badges";
import { count, flag, isRow, list, str, text, texts } from "./parse";
import { MONTHS } from "./time";

export type Relation = "none" | "outgoing" | "incoming" | "friends";
/** Alguém em uma lista ou ao lado do que escreveu. `open`: dá para abrir o perfil. */
export interface Person { id: string; name: string; username: string; avatarUrl: string | null; friends: number; open: boolean }
/** A pessoa dona de uma página, com o que a coluna da esquerda mostra. */
export interface PersonHead extends Person { relation: Relation; isAdmin: boolean; line: Record<string, string>; badges: ShownBadge[] }

export const ADULT = 18;
export const MAX_FRIENDS = 1000;
const RELATIONS: readonly string[] = ["none", "outgoing", "incoming", "friends"];

export function parsePerson(value: unknown): Person | null {
  if (!isRow(value) || !str(value.id) || !str(value.username)) return null;
  return { id: value.id, name: text(value.name) || value.username, username: value.username, avatarUrl: photoLink(value.avatar_url), friends: count(value.friends), open: flag(value.open) };
}

export function parseHead(value: unknown): PersonHead | null {
  const person = parsePerson(value);
  if (!person || !isRow(value)) return null;
  const relation = RELATIONS.includes(value.relation as string) ? (value.relation as Relation) : "none";
  return { ...person, relation, isAdmin: flag(value.is_admin), line: texts(value.line), badges: list(value.badges, parseShownBadge) };
}

export const parsePeople = (value: unknown): Person[] => list(value, parsePerson);

/** O que vai embaixo do nome: "feminino, solteiro(a)" e "Piumhi, Brasil". */
export function personLine(head: PersonHead): string[] {
  const { genero, relacionamento, cidade, pais } = head.line;
  return [[genero, relacionamento], [cidade, pais]].map((part) => part.filter(Boolean).join(", ")).filter(Boolean);
}

/** Anos completos em `now`. Quem nasceu em 29 de fevereiro completa em 1º de março nos anos comuns. */
export function ageOn(birth: string, now: Date): number {
  const [y, m, d] = birth.split("-").map(Number);
  const had = now.getMonth() + 1 > m || (now.getMonth() + 1 === m && now.getDate() >= d);
  return now.getFullYear() - y - (had ? 0 : 1);
}

export const isAdult = (birth: string, now: Date): boolean => ageOn(birth, now) >= ADULT;

/** "21/03/1990" vira "1990-03-21"; null se a data não existe, está no futuro ou é de antes de 1900. */
export function parseBirthDate(typed: string, now: Date): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(typed.trim());
  if (!m) return null;
  const [d, month, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, month - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== month - 1 || date.getDate() !== d || y < 1900 || date > now) return null;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

/** Barras entram sozinhas: "2103" vira "21/03". */
export function maskDate(typed: string): string {
  const digits = typed.replace(/\D/g, "").slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join("/");
}

/** "03-21" vira "21 de março". */
export function birthdayLabel(monthDay: string | null): string | null {
  const m = /^(\d{2})-(\d{2})$/.exec(monthDay ?? "");
  return m ? `${Number(m[2])} de ${MONTHS[Number(m[1]) - 1]}` : null;
}

export const GROUPS = [
  { key: "melhores", label: "melhores amigos" },
  { key: "amigos", label: "amigos" },
  { key: "conhecidos", label: "conhecidos" },
  { key: "familia", label: "família" },
  { key: "escola", label: "escola" },
  { key: "trabalho", label: "trabalho" },
] as const;
