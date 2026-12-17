import { isRow, list, str, text } from "./parse";

/** Onde o site está publicado: o link de convite aponta para cá. */
export const SITE_URL = "https://habitushub.vercel.app";

/** Códigos têm 10 letras e números (new_invite_code em supabase/convites.sql). */
export const INVITE_CODE_LENGTH = 10;

export type InviteStatus = "open" | "used" | "expired";

/** Um convite que eu gerei. `person`: quem entrou por ele, se a conta ainda aparece. */
export interface MyInvite {
  code: string;
  createdAt: string;
  expiresAt: string;
  status: InviteStatus;
  usedAt: string | null;
  person: { id: string; name: string; username: string | null } | null;
}

/** A lista da página convidar e o limite de abertos (null: a equipe não tem limite). */
export interface MyInvites {
  limit: number | null;
  items: MyInvite[];
}

/** Letras e números, maiúsculos, do jeito que a pessoa colou ou digitou. */
export function normalizeInviteCode(typed: string): string {
  return typed.replace(/[^a-z0-9]/gi, "").toUpperCase().slice(0, INVITE_CODE_LENGTH);
}

/** O código de um link colado (".../auth/criar?convite=ABC") ou o próprio código. */
export function codeFromPaste(typed: string): string {
  const fromLink = /[?&]convite=([^&#\s]+)/i.exec(typed);
  return normalizeInviteCode(fromLink ? decodeURIComponent(fromLink[1]) : typed);
}

/** O link que a pessoa manda. `origin` é o endereço do site aberto agora (no app nativo, o site publicado). */
export function inviteLink(code: string, origin = SITE_URL): string {
  return `${origin.replace(/\/$/, "")}/auth/criar?convite=${code}`;
}

function brDate(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit" });
}

/** A mensagem pronta para o WhatsApp: escrita por quem convida, com o link e a validade. */
export function inviteMessage(link: string, expiresAt: string): string {
  return [
    "Te chamei para o *Kutuko*: recados, depoimentos, fãs e comunidades, do jeito que as redes sociais eram. 🙂",
    "",
    "Só entra quem é convidado. Crie a sua conta pelo meu link:",
    link,
    "",
    `O link vale até ${brDate(expiresAt)}, para uma pessoa. Quando entrar, a gente já aparece como amigos.`,
  ].join("\n");
}

/** "aberto · vale até 24/12", "usado em 18/12", "venceu em 10/12". */
export function inviteLine(invite: MyInvite): string {
  if (invite.status === "used") return `usado em ${brDate(invite.usedAt ?? invite.createdAt)}`;
  if (invite.status === "expired") return `venceu em ${brDate(invite.expiresAt)}`;
  return `aberto · vale até ${brDate(invite.expiresAt)}`;
}

export const openInvites = (items: readonly MyInvite[]): number => items.filter((i) => i.status === "open").length;

const STATUSES: readonly string[] = ["open", "used", "expired"];

function parseMyInvite(row: unknown): MyInvite | null {
  if (!isRow(row) || !str(row.code) || !str(row.created_at) || !str(row.expires_at) || !STATUSES.includes(row.status as string)) return null;
  const p = row.person;
  return {
    code: row.code,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    status: row.status as InviteStatus,
    usedAt: str(row.used_at) ? row.used_at : null,
    person: isRow(p) && str(p.id) ? { id: p.id, name: text(p.name) || "Alguém", username: str(p.username) ? p.username : null } : null,
  };
}

/** A resposta de my_invites, ou null quando não é uma. */
export function parseMyInvites(value: unknown): MyInvites | null {
  if (!isRow(value)) return null;
  return { limit: typeof value.limit === "number" ? value.limit : null, items: list(value.items, parseMyInvite) };
}
