import { count, flag, isRow, list, num, numOrNull, oneOf, photoUrl, type Row, row, text, textOrNull } from "./parse";
import { parseHead, parsePeople, parsePerson, type Person, type PersonHead } from "./person";

export type Role = "owner" | "moderator" | "member";
export type Standing = Role | "pending" | "banned" | "";
export interface CommunityCard { id: number; name: string; category: string; photoUrl: string | null; members: number; role?: Role }
/** O que toda página de dentro de uma comunidade sabe sobre ela e sobre quem lê. */
export interface CommunityHead extends CommunityCard { standing: Standing; anonymous: boolean; entry: "open" | "moderated"; content: "all" | "members"; canRead: boolean }
/** Autor de mensagem: pessoa, anônimo ou conta excluída (person null sem anonymous). */
export interface Author { person: Person | null; anonymous: boolean; mine: boolean }
export interface TopicRow extends Author { id: number; title: string; pinned: boolean; locked: boolean; createdAt: string; lastAt: string; replies: number }
export interface Reply extends Author { id: number; body: string; createdAt: string }
export interface Poll { id: number; question: string; closesAt: string | null; closed: boolean; mine: boolean; myVote: number | null; options: { id: number; label: string; votes: number }[] }
export interface CommunityEvent { id: number; title: string; happensAt: string; place: string; body: string; mine: boolean }
export interface Member extends Person { role: Role }
export interface CommunityPage extends CommunityHead {
  description: string;
  city: string;
  createdAt: string;
  owner: Person | null;
  moderators: Person[];
  membersGrid: Person[];
  related: CommunityCard[];
  waiting: number;
  topics: TopicRow[];
  polls: Poll[];
  events: CommunityEvent[];
}

/** A mesma lista de community_categories() em supabase/comunidades.sql (há teste). */
export const CATEGORIES = [
  "Animais", "Artes e Entretenimento", "Atividades", "Automotivo", "Cidades e Bairros", "Computadores e Internet", "Culinária", "Cultura",
  "Escolas e Cursos", "Esportes e Lazer", "Família e Lar", "Games", "Governo e Política", "História e Ciências", "Hobbies", "LGBT",
  "Moda e Beleza", "Música", "Negócios", "Países e Regiões", "Pessoas", "Religiões", "Romances", "Saúde", "Viagens", "Outros",
] as const;

export const ROLE_LABEL: Record<Role, string> = { owner: "dono", moderator: "moderador", member: "membro" };
export const isMember = (s: Standing): boolean => s === "owner" || s === "moderator" || s === "member";
export const isModerator = (s: Standing): boolean => s === "owner" || s === "moderator";
export const PER_PAGE = { members: 30, topics: 20, replies: 20 } as const;

export function parseCard(v: unknown): CommunityCard | null {
  if (!isRow(v) || !num(v.id)) return null;
  const card = { id: v.id, name: text(v.name), category: text(v.category), photoUrl: photoUrl(v.photo_url), members: count(v.members) };
  return typeof v.role === "string" && v.role in ROLE_LABEL ? { ...card, role: v.role as Role } : card;
}
export const parseCards = (v: unknown): CommunityCard[] => list(v, parseCard);

export function parseCommunityHead(v: unknown): CommunityHead | null {
  const card = parseCard(v);
  const r = row(v);
  return (
    card && {
      ...card,
      standing: oneOf(r.role, ["owner", "moderator", "member", "pending", "banned"], "" as Standing),
      anonymous: flag(r.anonymous),
      entry: oneOf(r.entry, ["open", "moderated"], "open"),
      content: oneOf(r.content, ["all", "members"], "all"),
      canRead: flag(r.can_read),
    }
  );
}

const author = (r: Row): Author => ({ person: parsePerson(r.author), anonymous: flag(r.anonymous), mine: flag(r.mine) });

function parseTopic(v: unknown): TopicRow | null {
  if (!isRow(v) || !num(v.id)) return null;
  return { id: v.id, title: text(v.title), pinned: flag(v.pinned), locked: flag(v.locked), createdAt: text(v.created_at), lastAt: text(v.last_at), replies: count(v.replies), ...author(v) };
}

function parsePoll(v: unknown): Poll | null {
  if (!isRow(v) || !num(v.id)) return null;
  const options = list(v.options, (o) => (isRow(o) && num(o.id) ? { id: o.id, label: text(o.label), votes: count(o.votes) } : null));
  return { id: v.id, question: text(v.question), closesAt: textOrNull(v.closes_at), closed: flag(v.closed), mine: flag(v.mine), myVote: numOrNull(v.my_vote), options };
}

function parseEvent(v: unknown): CommunityEvent | null {
  return isRow(v) && num(v.id) ? { id: v.id, title: text(v.title), happensAt: text(v.happens_at), place: text(v.place), body: text(v.body), mine: flag(v.mine) } : null;
}

export function parseCommunityPage(v: unknown): CommunityPage | null {
  const head = parseCommunityHead(v);
  const r = row(v);
  return (
    head && {
      ...head,
      description: text(r.description),
      city: text(r.city),
      createdAt: text(r.created_at),
      owner: parsePerson(r.owner),
      moderators: parsePeople(r.moderators),
      membersGrid: parsePeople(r.members_grid),
      related: parseCards(r.related),
      waiting: count(r.waiting),
      topics: list(r.topics, parseTopic),
      polls: list(r.polls, parsePoll),
      events: list(r.events, parseEvent),
    }
  );
}

function inside<T>(parse: (v: unknown) => T | null) {
  return (v: unknown): { head: CommunityHead; total: number; items: T[] } | null => {
    const r = row(v);
    const head = parseCommunityHead(r.head);
    return head && { head, total: count(r.total), items: list(r.items, parse) };
  };
}
export const parseTopics = inside(parseTopic);
export const parsePolls = inside(parsePoll);
export const parseEvents = inside(parseEvent);
export const parseMembers = inside((v): Member | null => {
  const person = parsePerson(v);
  return person && { ...person, role: oneOf(row(v).role, ["owner", "moderator", "member"], "member") };
});

export interface TopicPage { head: CommunityHead; topic: TopicRow & { body: string }; total: number; items: Reply[] }
export function parseTopicPage(v: unknown): TopicPage | null {
  const r = row(v);
  const head = parseCommunityHead(r.head);
  const topic = parseTopic(r.topic);
  const items = list(r.items, (x): Reply | null => (isRow(x) && num(x.id) ? { id: x.id, body: text(x.body), createdAt: text(x.created_at), ...author(x) } : null));
  return head && topic && { head, topic: { ...topic, body: text(row(r.topic).body) }, total: count(r.total), items };
}

export interface CommunityList { total: number; items: CommunityCard[] }
export const parseCommunityList = (v: unknown): CommunityList => ({ total: count(row(v).total), items: parseCards(row(v).items) });
export function parseCommunitiesOf(v: unknown): (CommunityList & { head: PersonHead }) | null {
  const head = parseHead(row(v).head);
  return head && { head, ...parseCommunityList(v) };
}

/** Percentual de cada opção; sem votos, tudo zero. */
export function pollPercents(options: Poll["options"]): number[] {
  const total = options.reduce((sum, o) => sum + o.votes, 0);
  return options.map((o) => (total === 0 ? 0 : Math.round((o.votes * 100) / total)));
}
