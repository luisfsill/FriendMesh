// Marcação dos recados: [b], [i], [u], [cor=rosa] e [link=https://...]. O servidor guarda o texto como foi escrito e o app
// nunca o transforma em HTML: cada trecho vira um texto com estilo. Marcação quebrada aparece como está.

export interface RichStyle { bold?: true; italic?: true; underline?: true; color?: string; href?: string }
export interface RichNode { text: string; style: RichStyle }

export const RICH_COLORS = {
  vermelho: "#C62828",
  laranja: "#B45309",
  verde: "#23702F",
  azul: "#1F4FA0",
  roxo: "#6A1B9A",
  rosa: "#B8136F",
} as const;

export const MAX_SCRAP = 1024;
export const EMOJIS = ["🙂", "😀", "😂", "😉", "😍", "😘", "😎", "😜", "😢", "😡", "😱", "😴", "👍", "👏", "🙏", "💪", "❤️", "💔", "🌹", "⭐", "🎂", "🎉", "🎵", "⚽", "☀️", "🍻"] as const;
const FACES: readonly [RegExp, string][] = [
  [/:-?\)/g, "🙂"], [/:-?D/g, "😀"], [/;-?\)/g, "😉"], [/:-?P\b/g, "😜"], [/:-?\(/g, "🙁"], [/:'\(/g, "😢"], [/<3/g, "❤️"],
];

type Tag = "b" | "i" | "u" | "cor" | "link";
const TOKEN = /\[(\/?)(b|i|u|cor|link)(?:=([^\]]*))?\]/g;
const URL_IN_TEXT = /https?:\/\/[^\s[\]]+[^\s[\].,;:!?)'"]/g;
const SAFE_LINK = /^https?:\/\/[^\s"'<>]+$/i;

const faces = (t: string) => FACES.reduce((out, [re, emoji]) => out.replace(re, emoji), t);

function styleOf(tag: Tag, value: string | undefined): RichStyle | null {
  if (tag === "cor") return value && value in RICH_COLORS ? { color: value } : null;
  if (tag === "link") return value && SAFE_LINK.test(value) ? { href: value } : null;
  if (value !== undefined) return null;
  return tag === "b" ? { bold: true } : tag === "i" ? { italic: true } : { underline: true };
}

/** Pares de abertura e fechamento que casam; o resto da marcação é texto. */
function matched(text: string): Map<number, { end: number; style: RichStyle | null }> {
  const open: { tag: Tag; at: number; end: number; style: RichStyle }[] = [];
  const marks = new Map<number, { end: number; style: RichStyle | null }>();
  for (const m of text.matchAll(TOKEN)) {
    const [whole, slash, tag, value] = m;
    const at = m.index;
    if (!slash) {
      const style = styleOf(tag as Tag, value);
      if (style) open.push({ tag: tag as Tag, at, end: at + whole.length, style });
      continue;
    }
    const i = open.map((o) => o.tag).lastIndexOf(tag as Tag);
    if (i < 0) continue;
    const start = open[i];
    // Aberturas no meio que ninguém fechou ficam como texto.
    open.length = i;
    marks.set(start.at, { end: start.end, style: start.style });
    marks.set(at, { end: at + whole.length, style: null });
  }
  return marks;
}

function withLinks(text: string, style: RichStyle): RichNode[] {
  if (style.href) return [{ text, style }];
  const out: RichNode[] = [];
  let from = 0;
  for (const m of text.matchAll(URL_IN_TEXT)) {
    if (m.index > from) out.push({ text: faces(text.slice(from, m.index)), style });
    out.push({ text: m[0], style: { ...style, href: m[0] } });
    from = m.index + m[0].length;
  }
  if (from < text.length) out.push({ text: faces(text.slice(from)), style });
  return out;
}

export function parseRich(text: string): RichNode[] {
  const marks = matched(text);
  const stack: RichStyle[] = [];
  const out: RichNode[] = [];
  let from = 0;
  const flush = (to: number) => {
    if (to > from) out.push(...withLinks(text.slice(from, to), Object.assign({}, ...stack) as RichStyle));
  };
  for (const [at, mark] of [...marks].sort((a, b) => a[0] - b[0])) {
    flush(at);
    if (mark.style) stack.push(mark.style);
    else stack.pop();
    from = mark.end;
  }
  flush(text.length);
  return out;
}

export const plainText = (text: string): string => parseRich(text).map((n) => n.text).join("");

/** Tamanho do que se lê. O servidor conta do mesmo jeito (plain_length em recados.sql). */
export const plainLength = (text: string): number => [...text.replace(TOKEN, "")].length;

export function richProblem(text: string, hasPhoto = false): string | null {
  if (text.trim() === "" && !hasPhoto) return "Escreva alguma coisa.";
  if (plainLength(text) > MAX_SCRAP || text.length > 4000) return `Texto muito longo (máx. ${MAX_SCRAP} caracteres).`;
  return null;
}

/** Botões da barra: põe a marcação em volta da seleção e devolve onde o cursor fica. */
export function wrapSelection(text: string, sel: { start: number; end: number }, tag: Tag, value?: string): { text: string; cursor: number } {
  const before = `[${tag}${value ? `=${value}` : ""}]`;
  const after = `[/${tag}]`;
  const picked = text.slice(sel.start, sel.end);
  const next = `${text.slice(0, sel.start)}${before}${picked}${after}${text.slice(sel.end)}`;
  return { text: next, cursor: sel.start + before.length + (picked ? picked.length + after.length : 0) };
}
