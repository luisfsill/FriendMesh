import { type CommunityCard, parseCards } from "./community";
import { count, flag, isRow, list, num, numOrNull, oneOf, photoUrl, type Row, row, text, textOrNull, texts } from "./parse";
import { MAX_FRIENDS, parseHead, parsePeople, parsePerson, type Person, type PersonHead } from "./person";
import type { Visibility } from "./profile-fields";

export interface Counts { scraps: number; photos: number; photosWith: number; videos: number; fans: number; friends: number; communities: number; testimonials: number; messages: number }
/** Média em percentual (0 a 100), ou null sem nenhum voto. */
export interface Ratings { trusty: number | null; cool: number | null; sexy: number | null }
export type RatingKey = keyof Ratings;
export interface Testimonial { id: number; body: string; imageUrl: string | null; pending: boolean; createdAt: string; author: Person }
export interface Scrap { id: number; body: string; imageUrl: string | null; friendsOnly: boolean; createdAt: string; author: Person }

export interface ProfilePage {
  head: PersonHead;
  counts: Counts;
  ratings: Ratings;
  details: Record<string, string>;
  birthday: string | null;
  age: number | null;
  mine: { fan: boolean; crush: boolean; trusty: number; cool: number; sexy: number; groups: string[] };
  friends: Person[];
  mutual: { total: number; items: Person[] };
  communities: CommunityCard[];
  testimonials: Testimonial[];
  canRequest: boolean;
  full: boolean;
}

export type UpdateKind = "friend" | "photo" | "video" | "community" | "testimonial" | "avatar" | "post";
export interface Update { id: number; kind: UpdateKind; actor: Person; other: Person | null; data: Row; createdAt: string }

export interface HomePage {
  head: PersonHead;
  counts: Counts;
  ratings: Ratings;
  views: { total: number; week: number; yesterday: number };
  /** null: a pessoa desligou as visitas. */
  visitors: (Person & { at: string })[] | null;
  pending: { requests: number; testimonials: number; scraps: number };
  birthdays: (Person & { day: string })[];
  suggestions: (Person & { mutual: number })[];
  friends: Person[];
  communities: CommunityCard[];
  testimonials: Testimonial[];
  updates: Update[];
}

export interface MyDetails {
  details: Record<string, string>;
  visibility: Record<string, Visibility>;
  scrapsRead: "all" | "friends";
  scrapsWrite: "all" | "friends";
  showVisits: boolean;
  shareUpdates: boolean;
  birthDate: string | null;
}

function parseCounts(v: unknown): Counts {
  const r = row(v);
  return {
    scraps: count(r.scraps), photos: count(r.photos), photosWith: count(r.photos_with), videos: count(r.videos), fans: count(r.fans),
    friends: count(r.friends), communities: count(r.communities), testimonials: count(r.testimonials), messages: count(r.messages),
  };
}

export function parseRatings(v: unknown): Ratings {
  const r = row(v);
  return { trusty: numOrNull(r.trusty), cool: numOrNull(r.cool), sexy: numOrNull(r.sexy) };
}

function parseTestimonial(v: unknown): Testimonial | null {
  const author = isRow(v) ? parsePerson(v.author) : null;
  return isRow(v) && num(v.id) && author ? { id: v.id, body: text(v.body), imageUrl: photoUrl(v.image_url), pending: v.status === "pending", createdAt: text(v.created_at), author } : null;
}

export function parseProfilePage(v: unknown): ProfilePage | null {
  const r = row(v);
  const head = parseHead(r.head);
  if (!head) return null;
  const mine = row(r.mine);
  const counts = parseCounts(r.counts);
  return {
    head,
    counts,
    ratings: parseRatings(r.ratings),
    details: texts(r.details),
    birthday: textOrNull(r.birthday),
    age: numOrNull(r.age),
    mine: {
      fan: flag(mine.fan), crush: flag(mine.crush), trusty: count(mine.trusty), cool: count(mine.cool), sexy: count(mine.sexy),
      groups: list(mine.groups, (g) => (typeof g === "string" ? g : null)),
    },
    friends: parsePeople(r.friends),
    mutual: { total: count(row(r.mutual).total), items: parsePeople(row(r.mutual).items) },
    communities: parseCards(r.communities),
    testimonials: list(r.testimonials, parseTestimonial),
    canRequest: flag(r.can_request),
    full: counts.friends >= MAX_FRIENDS,
  };
}

function withExtra<T>(value: unknown, extra: (r: Row) => T): (Person & T)[] {
  return list(value, (v) => {
    const person = parsePerson(v);
    return person && { ...person, ...extra(row(v)) };
  });
}

const KINDS: readonly string[] = ["friend", "photo", "video", "community", "testimonial", "avatar", "post"];

export function parseHomePage(v: unknown): HomePage | null {
  const r = row(v);
  const head = parseHead(r.head);
  if (!head) return null;
  const [views, pending] = [row(r.views), row(r.pending)];
  return {
    head,
    counts: parseCounts(r.counts),
    ratings: parseRatings(r.ratings),
    views: { total: count(views.total), week: count(views.week), yesterday: count(views.yesterday) },
    visitors: Array.isArray(r.visitors) ? withExtra(r.visitors, (x) => ({ at: text(x.at) })) : null,
    pending: { requests: count(pending.requests), testimonials: count(pending.testimonials), scraps: count(pending.scraps) },
    birthdays: withExtra(r.birthdays, (x) => ({ day: text(x.day) })),
    suggestions: withExtra(r.suggestions, (x) => ({ mutual: count(x.mutual) })),
    friends: parsePeople(r.friends),
    communities: parseCards(r.communities),
    testimonials: list(r.testimonials, parseTestimonial),
    updates: list(r.updates, (x): Update | null => {
      const actor = isRow(x) ? parsePerson(x.actor) : null;
      if (!isRow(x) || !num(x.id) || !actor || !KINDS.includes(x.kind as string)) return null;
      return { id: x.id, kind: x.kind as UpdateKind, actor, other: parsePerson(x.other), data: row(x.data), createdAt: text(x.created_at) };
    }),
  };
}

export interface ScrapsPage { head: PersonHead; canRead: boolean; canWrite: boolean; total: number; items: Scrap[] }
export function parseScraps(v: unknown): ScrapsPage | null {
  const r = row(v);
  const head = parseHead(r.head);
  const items = list(r.items, (x): Scrap | null => {
    const author = isRow(x) ? parsePerson(x.author) : null;
    return isRow(x) && num(x.id) && author ? { id: x.id, body: text(x.body), imageUrl: photoUrl(x.image_url), friendsOnly: flag(x.friends_only), createdAt: text(x.created_at), author } : null;
  });
  return head && { head, canRead: flag(r.can_read), canWrite: flag(r.can_write), total: count(r.total), items };
}

export interface TestimonialsPage { head: PersonHead; canWrite: boolean; items: Testimonial[]; pending: Testimonial[]; mine: Testimonial[] }
export function parseTestimonials(v: unknown): TestimonialsPage | null {
  const r = row(v);
  const head = parseHead(r.head);
  return head && { head, canWrite: flag(r.can_write), items: list(r.items, parseTestimonial), pending: list(r.pending, parseTestimonial), mine: list(r.mine, parseTestimonial) };
}

export interface PeoplePage { head: PersonHead; total: number; items: Person[] }
export function parsePeoplePage(v: unknown): PeoplePage | null {
  const r = row(v);
  const head = parseHead(r.head);
  const items = parsePeople(r.items);
  return head && { head, total: num(r.total) ? r.total : items.length, items };
}

export function parseMyDetails(v: unknown): MyDetails {
  const r = row(v);
  const audience = ["all", "friends"] as const;
  const visibility = Object.entries(texts(r.visibility)).map(([k, x]) => [k, oneOf(x, ["all", "friends", "me"], "me")] as const);
  return {
    details: texts(r.details),
    visibility: Object.fromEntries(visibility),
    scrapsRead: oneOf(r.scraps_read, audience, "all"),
    scrapsWrite: oneOf(r.scraps_write, audience, "all"),
    showVisits: r.show_visits !== false,
    shareUpdates: r.share_updates !== false,
    birthDate: textOrNull(r.birth_date),
  };
}

export interface SearchResults { listed: boolean; people: PersonHead[]; communities: CommunityCard[]; topics: { id: number; title: string; community: string; lastAt: string }[] }
export function parseSearch(v: unknown): SearchResults {
  const r = row(v);
  return {
    listed: flag(r.listed),
    people: list(r.people, parseHead),
    communities: parseCards(r.communities),
    topics: list(r.topics, (t) => (isRow(t) && num(t.id) ? { id: t.id, title: text(t.title), community: text(t.community), lastAt: text(t.last_at) } : null)),
  };
}

export const REPORT_REASONS = ["Spam ou golpe", "Ofensa ou assédio", "Nudez ou conteúdo sexual", "Violência ou ódio", "Perfil falso", "Menor de idade", "Outro motivo"] as const;
export type ReportKind = "profile" | "scrap" | "testimonial" | "photo" | "photo_comment" | "community" | "topic" | "reply" | "message" | "post";
export interface Report {
  id: number;
  kind: ReportKind;
  ref: string;
  reason: string;
  excerpt: string;
  image: string | null;
  exists: boolean;
  createdAt: string;
  target: { id: string; name: string; suspended: boolean } | null;
  reporter: string;
}
export function parseReports(v: unknown): Report[] {
  return list(v, (x): Report | null => {
    if (!isRow(x) || !num(x.id)) return null;
    const target = row(x.target);
    return {
      id: x.id, kind: x.kind as ReportKind, ref: text(x.ref), reason: text(x.reason), excerpt: text(x.excerpt), image: photoUrl(x.image), exists: flag(x.exists),
      createdAt: text(x.created_at), reporter: text(row(x.reporter).name),
      target: typeof target.id === "string" ? { id: target.id, name: text(target.name), suspended: flag(target.suspended) } : null,
    };
  });
}
