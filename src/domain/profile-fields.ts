// Campos do perfil. A lista de chaves é a mesma de profile_fields() em supabase/perfil.sql (há teste).

export type Visibility = "all" | "friends" | "me";
export type SectionKey = "social" | "profissional" | "pessoal";
export interface ProfileField {
  key: string;
  label: string;
  /** Opções prontas; a pessoa também pode deixar vazio. */
  options?: readonly string[];
  long?: true;
}

const YES_NO = ["sim", "não", "às vezes"] as const;
const f = (key: string, label: string, options?: readonly string[]): ProfileField => ({ key, label, options });
const long = (key: string, label: string): ProfileField => ({ key, label, long: true });

export const PROFILE_SECTIONS: readonly { key: SectionKey; title: string; fields: readonly ProfileField[] }[] = [
  {
    key: "social",
    title: "social",
    fields: [
      f("genero", "gênero", ["feminino", "masculino", "não binário"]),
      f("cidade", "cidade"),
      f("pais", "país"),
      f("relacionamento", "relacionamento", ["solteiro(a)", "namorando", "noivo(a)", "casado(a)", "relacionamento aberto", "divorciado(a)", "viúvo(a)", "enrolado(a)"]),
      f("interesses", "interesses na rede", ["amigos", "companheiros para atividades", "contatos profissionais", "namoro"]),
      long("quem_sou_eu", "quem sou eu"),
      f("filhos", "filhos", ["não", "sim, moram comigo", "sim, não moram comigo", "quero ter", "não quero ter"]),
      f("etnia", "etnia", ["amarelo(a)", "branco(a)", "indígena", "pardo(a)", "preto(a)", "outra"]),
      f("idiomas", "idiomas"),
      f("religiao", "religião", ["católica", "evangélica", "espírita", "umbanda ou candomblé", "judaica", "islâmica", "budista", "sem religião", "outra"]),
      f("visao_politica", "visão política", ["esquerda", "centro-esquerda", "centro", "centro-direita", "direita", "não me interesso"]),
      f("humor", "humor", ["extrovertido", "seco", "sarcástico", "inteligente", "pateta", "misterioso", "simpático"]),
      f("orientacao_sexual", "orientação sexual", ["heterossexual", "gay", "lésbica", "bissexual", "pansexual", "assexual", "prefiro não dizer"]),
      f("estilo", "estilo", ["alternativo", "casual", "clássico", "contemporâneo", "moderno", "natural", "urbano"]),
      f("fumo", "fumo", YES_NO),
      f("bebo", "bebo", ["não", "socialmente", "às vezes", "sim"]),
      f("animais", "animais de estimação", ["amo meu(s) bicho(s)", "gosto de animais", "prefiro não ter", "não gosto"]),
      f("moro", "moro", ["sozinho(a)", "com meus pais", "com amigos", "com companheiro(a)", "com filhos"]),
      f("cidade_natal", "cidade natal"),
      f("pagina_web", "página web"),
      long("paixoes", "paixões"),
      long("esportes", "esportes"),
      long("atividades", "atividades"),
      long("livros", "livros"),
      long("musicas", "músicas"),
      long("tv", "programas de tv"),
      long("filmes", "filmes"),
      long("cozinhas", "cozinhas"),
    ],
  },
  {
    key: "profissional",
    title: "profissional",
    fields: [
      f("escolaridade", "escolaridade", ["ensino fundamental", "ensino médio", "ensino técnico", "ensino superior", "pós-graduação"]),
      f("escola", "escola"),
      f("faculdade", "faculdade"),
      f("curso", "curso"),
      f("ano", "ano"),
      f("ocupacao", "ocupação", ["estudante", "estagiário(a)", "empregado(a)", "autônomo(a)", "empresário(a)", "servidor(a) público(a)", "aposentado(a)", "procurando emprego"]),
      f("setor", "setor", ["administração", "agronegócio", "comércio", "comunicação", "construção", "educação", "finanças", "indústria", "jurídico", "saúde", "serviços", "serviço público", "tecnologia", "transporte", "turismo e gastronomia", "outro"]),
      f("empresa", "empresa"),
      long("descricao_trabalho", "descrição do trabalho"),
      long("habilidades", "habilidades"),
      long("interesses_profissionais", "interesses profissionais"),
    ],
  },
  {
    key: "pessoal",
    title: "pessoal",
    fields: [
      f("titulo", "título"),
      f("atencao", "o que mais chama atenção em mim", ["olhos", "sorriso", "cabelo", "voz", "mãos", "bom humor"]),
      f("altura", "altura", ["até 1,59 m", "1,60 a 1,69 m", "1,70 a 1,79 m", "1,80 a 1,89 m", "1,90 m ou mais"]),
      f("olhos", "cor dos olhos", ["castanhos", "pretos", "verdes", "azuis", "mel"]),
      f("cabelo", "cor do cabelo", ["preto", "castanho", "loiro", "ruivo", "grisalho", "colorido", "careca"]),
      f("tipo_fisico", "tipo físico", ["magro", "atlético", "na média", "robusto", "cheio de curvas"]),
      f("arte_corpo", "arte no corpo", ["nenhuma", "tatuagem", "piercing", "tatuagem e piercing"]),
      f("aparencia", "aparência", ["na média", "atraente", "muito atraente", "beleza interior", "prefiro não dizer"]),
      long("gosto_em_mim", "do que mais gosto em mim"),
      long("atrai", "o que me atrai"),
      long("nao_suporto", "não suporto"),
      long("primeiro_encontro", "primeiro encontro ideal"),
      long("aprendi", "com os relacionamentos anteriores aprendi"),
      long("cinco_coisas", "cinco coisas sem as quais não consigo viver"),
      long("meu_quarto", "no meu quarto, você encontra"),
      long("par_perfeito", "par perfeito"),
    ],
  },
];

/** Aniversário e idade vêm da data de nascimento: na edição só se escolhe quem vê. */
const DATES: readonly ProfileField[] = [f("aniversario", "aniversário"), f("idade", "idade")];

/** As partes da tela "Editar perfil", para mostrar poucos campos por vez. Só organizam a edição: o perfil continua com as três seções. */
export const EDIT_PARTS: readonly { title: string; keys: readonly string[] }[] = [
  { title: "o básico", keys: ["genero", "aniversario", "idade", "relacionamento", "interesses", "cidade", "cidade_natal", "pais", "idiomas", "pagina_web"] },
  { title: "sobre mim", keys: ["quem_sou_eu", "paixoes", "humor", "estilo", "filhos", "moro", "animais", "fumo", "bebo"] },
  { title: "gostos", keys: ["musicas", "filmes", "tv", "livros", "esportes", "atividades", "cozinhas"] },
  { title: "crenças e identidade", keys: ["religiao", "visao_politica", "orientacao_sexual", "etnia"] },
  { title: "estudo e trabalho", keys: ["escolaridade", "escola", "faculdade", "curso", "ano", "ocupacao", "setor", "empresa", "descricao_trabalho", "habilidades", "interesses_profissionais"] },
  { title: "aparência", keys: ["altura", "olhos", "cabelo", "tipo_fisico", "arte_corpo", "aparencia", "atencao", "gosto_em_mim"] },
  { title: "encontros", keys: ["titulo", "atrai", "nao_suporto", "primeiro_encontro", "aprendi", "cinco_coisas", "meu_quarto", "par_perfeito"] },
];

const BY_KEY = new Map([...PROFILE_SECTIONS.flatMap((s) => s.fields), ...DATES].map((x) => [x.key, x]));

/** Os campos de uma parte, na ordem em que aparecem. */
export const partFields = (part: number): ProfileField[] => (EDIT_PARTS[part]?.keys ?? []).flatMap((k) => BY_KEY.get(k) ?? []);

/** Quantos campos de uma parte já têm resposta. */
export const filledIn = (part: number, values: Record<string, string>): number => partFields(part).filter((x) => values[x.key]?.trim()).length;

/** As opções de um campo; um valor antigo, escrito à mão antes de o campo virar de clicar, continua aparecendo marcado. */
export function choicesFor(field: ProfileField, value: string): readonly string[] {
  if (!field.options) return [];
  return value && !field.options.includes(value) ? [...field.options, value] : field.options;
}

/** Dados sensíveis pela LGPD: começam visíveis só para amigos. */
export const SENSITIVE: ReadonlySet<string> = new Set(["etnia", "religiao", "visao_politica", "orientacao_sexual"]);
export const MAX_FIELD = 2000;

/** Quem vê um campo quando a pessoa ainda não escolheu. Igual a field_visibility() no servidor. */
export function defaultVisibility(key: string): Visibility {
  if (key === "idade") return "me";
  return SENSITIVE.has(key) || key === "aniversario" ? "friends" : "all";
}

/** As linhas listradas de uma aba: só o que foi preenchido. Aniversário e idade entram depois do relacionamento. */
export function shownFields(section: SectionKey, details: Record<string, string>, birthday: string | null, age: number | null): { label: string; value: string; key: string }[] {
  const fields = PROFILE_SECTIONS.find((s) => s.key === section)?.fields ?? [];
  const rows: { label: string; value: string; key: string }[] = [];
  for (const field of fields) {
    // Gênero, cidade e país já estão embaixo do nome.
    if (["genero", "cidade", "pais"].includes(field.key)) continue;
    if (details[field.key]) rows.push({ key: field.key, label: `${field.label}:`, value: details[field.key] });
    if (field.key === "relacionamento") {
      if (birthday) rows.push({ key: "aniversario", label: "aniversário:", value: birthday });
      if (age !== null) rows.push({ key: "idade", label: "idade:", value: String(age) });
    }
  }
  return rows;
}
