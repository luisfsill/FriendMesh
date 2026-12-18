import { photoUrl } from "./parse";

export type Role = "user" | "admin";
/** The chat status the person picked (MSN-like); "invisible" shows as offline to friends. */
export type ChatStatus = "online" | "away" | "invisible";

export interface Profile {
  id: string;
  name: string;
  email: string;
  role: Role;
  /** O dono: uma conta só, sempre administradora (supabase/admin.sql). */
  owner: boolean;
  createdAt: string;
  /** The @ chosen for friends; null until set, undefined when the server has no such column yet (not deployed). */
  username: string | null | undefined;
  /** Whether strangers can find this account by search. */
  searchable: boolean;
  /** Public link to the profile photo; null shows the person icon. */
  avatarUrl: string | null;
  chatStatus: ChatStatus;
  /** "AAAA-MM-DD"; null enquanto a pessoa não informa. */
  birthDate: string | null;
  suspended: boolean;
}

/** "31/12/2026" → "2026-12-31", or null when it is not a real calendar day. */
export function parseBrDate(text: string): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text.trim());
  if (!m) return null;
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  const d = new Date(`${iso}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.getUTCDate() === Number(m[1]) && d.getUTCMonth() + 1 === Number(m[2]) ? iso : null;
}

export function displayName(p: Pick<Profile, "name" | "email">): string {
  return p.name.trim() || p.email.split("@")[0];
}

export const roleLabel = (p: Pick<Profile, "role" | "owner">): string => (p.owner ? "Dono" : p.role === "admin" ? "Administrador" : "Usuário");

/** Se `me` pode mexer na conta `p`. Só esconde o que o servidor recusaria (can_manage, supabase/admin.sql). */
export const canManage = (me: Profile, p: Profile): boolean => me.role === "admin" && (me.owner || me.id === p.id || p.role !== "admin");

export function firstName(p: Pick<Profile, "name" | "email">): string {
  return displayName(p).split(/\s+/)[0];
}

export function normalizeSearch(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
}

export function matchesSearch(p: Profile, query: string): boolean {
  const q = normalizeSearch(query);
  return !q || normalizeSearch(p.name).includes(q) || normalizeSearch(p.email).includes(q);
}

/** The same wa.me link as the app's own `whatsapp://send` link, which leaves the page where it is. */
export function whatsAppAppUrl(waMe: string): string {
  return waMe.replace(/^https:\/\/wa\.me\/(\d*)\?/, (_, phone: string) => `whatsapp://send?${phone ? `phone=${phone}&` : ""}`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** A profile photo link; anything else means none and the silhouette shows. Old default drawings (`preset:<id>`) count as none. */
export const photoLink = (v: unknown): string | null => photoUrl(v);

/** A `profiles` row from Supabase, or null when it is not one. */
export function parseProfile(row: unknown): Profile | null {
  if (!isRecord(row)) return null;
  const { id, name, email, role, owner, created_at, username, searchable, avatar_url, chat_status, birth_date, suspended_at } = row;
  if (typeof id !== "string" || typeof email !== "string" || typeof created_at !== "string") return null;
  if (role !== "user" && role !== "admin") return null;
  return {
    id,
    name: typeof name === "string" ? name : "",
    email,
    role,
    owner: owner === true,
    createdAt: created_at,
    username: typeof username === "string" ? username : username === null ? null : undefined,
    searchable: searchable !== false,
    avatarUrl: photoLink(avatar_url),
    chatStatus: chat_status === "away" || chat_status === "invisible" ? chat_status : "online",
    birthDate: typeof birth_date === "string" ? birth_date : null,
    suspended: typeof suspended_at === "string",
  };
}

/** A profile saved by this app (camelCase), or null when the cache is damaged. */
export function parseCachedProfile(value: unknown): Profile | null {
  if (!isRecord(value)) return null;
  return parseProfile({
    id: value.id,
    name: value.name,
    email: value.email,
    role: value.role,
    owner: value.owner,
    created_at: value.createdAt,
    username: value.username,
    searchable: value.searchable,
    avatar_url: value.avatarUrl,
    chat_status: value.chatStatus,
    birth_date: value.birthDate,
    suspended_at: value.suspended === true ? "yes" : null,
  });
}
