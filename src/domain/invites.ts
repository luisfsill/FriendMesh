import { count, isRow, list, str, text } from "./parse";

/** Onde o site está publicado: o link de convite aponta para cá. */
export const SITE_URL = "https://friendmeshhub.vercel.app";

/** Códigos têm 10 letras e números (new_invite_code em supabase/convites.sql). */
export const INVITE_CODE_LENGTH = 10;

/** Quem entrou pelo meu convite (só as contas que ainda aparecem). */
export interface Joined {
  id: string;
  name: string;
  username: string | null;
}

/** O meu convite: o link (null quando as vagas acabaram), quantas pessoas já entraram, o limite (null: a equipe, sem limite) e quem entrou. */
export interface MyInvite {
  code: string | null;
  used: number;
  limit: number | null;
  people: Joined[];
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

/** A mensagem pronta para o WhatsApp, escrita por quem convida. */
export function inviteMessage(link: string): string {
  return [
    "Te chamei para o *Friend Mesh*: scraps, depoimentos, fãs e comunidades, do jeito que as redes sociais eram. ☺️",
    "",
    "Só entra quem é convidado, e cada pessoa só convida 3. Crie a sua conta pelo meu link:",
    link,
    "",
    "Quando entrar, a gente já aparece como amigos.",
  ].join("\n");
}

/** "Você ainda pode convidar 2 de 3 pessoas." ou, sem vaga, "Você já convidou 3 pessoas. Seus convites acabaram." */
export function inviteStatus(invite: MyInvite): string {
  if (invite.limit === null) return "Você é da equipe: pode convidar quantas pessoas quiser.";
  const people = invite.limit === 1 ? "pessoa" : "pessoas";
  const left = Math.max(0, invite.limit - invite.used);
  if (left === 0) return `Você já convidou ${invite.limit} ${people}. Seus convites acabaram.`;
  return `Você ainda pode convidar ${left} de ${invite.limit} ${people}.`;
}

function parseJoined(p: unknown): Joined | null {
  return isRow(p) && str(p.id) ? { id: p.id, name: text(p.name) || "Alguém", username: str(p.username) ? p.username : null } : null;
}

/** A resposta de my_invite, ou null quando não é uma. */
export function parseMyInvite(value: unknown): MyInvite | null {
  if (!isRow(value) || (value.limit !== null && count(value.limit) < 1)) return null;
  return { code: str(value.code) ? value.code : null, used: count(value.used), limit: value.limit === null ? null : count(value.limit), people: list(value.people, parseJoined) };
}
