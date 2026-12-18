import { count, flag, isRow, list, str } from "./parse";

// Selos ao lado do nome. As metas são as de badge_goals() em supabase/selos.sql (há teste).

export type BadgeKey = "staff" | "convites" | "amigos" | "scraps" | "depoimentos" | "fas" | "comunidades" | "fotos" | "forum" | "visitas" | "tempo";

/** Um selo à mostra: qual e o nível (selos que evoluem têm mais de um). */
export interface ShownBadge {
  badge: BadgeKey;
  level: number;
}

/** O nome de cada selo, as metas de cada nível e o que ele diz com o mouse em cima. */
export const BADGES: Record<BadgeKey, { name: string; goals: readonly number[]; hint: (goal: number) => string; task: (goal: number) => string }> = {
  staff: { name: "Fundador", goals: [], hint: () => "Fundador do Friend Mesh", task: () => "Você é fundador do Friend Mesh. Este selo aparece sempre." },
  convites: { name: "Trouxe a turma", goals: [3], hint: (g) => `Convidou ${g} amigos para o Friend Mesh`, task: (g) => `Convide ${g} pessoas que criem conta pelo seu link.` },
  amigos: { name: "Turma grande", goals: [100, 500, 1000], hint: (g) => `Tem ${num(g)} amigos`, task: (g) => `Tenha ${num(g)} amigos.` },
  scraps: { name: "Caixa cheia", goals: [100, 1000, 10000], hint: (g) => `Recebeu ${num(g)} scraps`, task: (g) => `Receba ${num(g)} scraps de outras pessoas.` },
  depoimentos: { name: "Querido(a)", goals: [5, 20, 50], hint: (g) => `Recebeu ${num(g)} depoimentos`, task: (g) => `Receba ${num(g)} depoimentos aprovados.` },
  fas: { name: "Fã-clube", goals: [10, 50, 200], hint: (g) => `Tem ${num(g)} fãs`, task: (g) => `Tenha ${num(g)} fãs.` },
  comunidades: { name: "Comunitário(a)", goals: [10, 50, 100], hint: (g) => `Participa de ${num(g)} comunidades`, task: (g) => `Participe de ${num(g)} comunidades.` },
  fotos: { name: "Fotógrafo(a)", goals: [10, 100, 500], hint: (g) => `Enviou ${num(g)} fotos`, task: (g) => `Envie ${num(g)} fotos aos seus álbuns.` },
  forum: { name: "Boa de papo", goals: [10, 100, 1000], hint: (g) => `Escreveu ${num(g)} vezes nos fóruns`, task: (g) => `Escreva ${num(g)} tópicos ou respostas nos fóruns das comunidades.` },
  visitas: { name: "Popular", goals: [100, 1000, 10000], hint: (g) => `Teve ${num(g)} visitas no perfil`, task: (g) => `Receba ${num(g)} visitas no perfil (uma por pessoa por dia).` },
  tempo: { name: "Da casa", goals: [30, 180, 365], hint: (g) => `Está no Friend Mesh há ${num(g)} dias`, task: (g) => `Esteja no Friend Mesh há ${num(g)} dias.` },
};

/** Os selos que evoluem: o nome de cada nível. */
export const TIERS = ["bronze", "prata", "ouro"] as const;

function num(n: number): string {
  return n.toLocaleString("pt-BR");
}

const KEYS: readonly string[] = Object.keys(BADGES);

/** O que o selo diz com o mouse em cima, no nível dele. */
export function badgeHint({ badge, level }: ShownBadge): string {
  const { goals, hint } = BADGES[badge];
  const tier = goals.length > 1 ? ` (${TIERS[level - 1] ?? TIERS[TIERS.length - 1]})` : "";
  return hint(goals[Math.min(level, goals.length) - 1] ?? 0) + tier;
}

export function parseShownBadge(value: unknown): ShownBadge | null {
  if (!isRow(value) || !KEYS.includes(value.badge as string) || value.badge === "staff") return null;
  return { badge: value.badge as BadgeKey, level: Math.max(1, count(value.level)) };
}

/** Os selos ao lado do nome: o da staff primeiro, depois os resgatados, na ordem em que vieram. */
export const badgesOf = (person: { isAdmin: boolean; badges: readonly ShownBadge[] }): ShownBadge[] =>
  person.isAdmin ? [{ badge: "staff", level: 1 }, ...person.badges] : [...person.badges];

/** Um selo na página "selos": metas, progresso, nível resgatado e se aparece. */
export interface MyBadge {
  badge: Exclude<BadgeKey, "staff">;
  goals: number[];
  progress: number;
  level: number;
  shown: boolean;
}

export interface MyBadges {
  staff: boolean;
  items: MyBadge[];
}

/** O nível que dá para resgatar agora: mais alto que o resgatado. */
export const reachable = (b: MyBadge): number => b.goals.filter((g) => g <= b.progress).length;
export const canClaim = (b: MyBadge): boolean => reachable(b) > b.level;
/** A próxima meta, ou null quando já chegou ao último nível. */
export const nextGoal = (b: MyBadge): number | null => b.goals[b.level] ?? null;

function parseMyBadge(value: unknown): MyBadge | null {
  if (!isRow(value) || !str(value.badge) || value.badge === "staff" || !KEYS.includes(value.badge)) return null;
  const goals = list(value.goals, (g) => (typeof g === "number" ? g : null));
  return { badge: value.badge as MyBadge["badge"], goals, progress: count(value.progress), level: count(value.level), shown: flag(value.shown) };
}

export function parseMyBadges(value: unknown): MyBadges | null {
  if (!isRow(value)) return null;
  return { staff: flag(value.staff), items: list(value.items, parseMyBadge) };
}
