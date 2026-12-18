import { readFileSync } from "node:fs";
import { join } from "node:path";

import { CATEGORIES } from "../community";
import { choicesFor, EDIT_PARTS, filledIn, partFields, PROFILE_SECTIONS, type ProfileField, SENSITIVE, shownFields } from "../profile-fields";

const sql = (name: string) => readFileSync(join(__dirname, `../../../supabase/${name}.sql`), "utf8");
const listIn = (text: string, fn: string) => {
  const from = text.indexOf("array[", text.indexOf(`public.${fn}()`));
  return [...text.slice(from, text.indexOf("];", from)).matchAll(/'([^']+)'/g)].map((m) => m[1]);
};

describe("campos do perfil", () => {
  const keys = PROFILE_SECTIONS.flatMap((s) => s.fields.map((f) => f.key));
  it("são os mesmos do servidor", () => {
    expect([...keys].sort()).toEqual(listIn(sql("perfil"), "profile_fields").sort());
  });
  it("as categorias das comunidades são as mesmas do servidor", () => {
    expect([...CATEGORIES]).toEqual(listIn(sql("comunidades"), "community_categories"));
  });
  it("marca os dados sensíveis", () => {
    expect([...SENSITIVE].sort()).toEqual(["etnia", "orientacao_sexual", "religiao", "visao_politica"]);
  });
  it("mostra só os campos preenchidos, na ordem da seção", () => {
    const rows = shownFields("social", { humor: "seco", relacionamento: "solteiro(a)", titulo: "x" }, "21 de março", 36);
    expect(rows.map((r) => r.label)).toEqual(["relacionamento:", "aniversário:", "idade:", "humor:"]);
  });
});

describe("editar perfil", () => {
  const humor: ProfileField = PROFILE_SECTIONS[0].fields.find((x) => x.key === "humor") ?? { key: "humor", label: "humor" };
  it("mostra o valor escrito à mão junto das opções", () => {
    expect(choicesFor(humor, "pateta")).toBe(humor.options);
    expect(choicesFor(humor, "")).toBe(humor.options);
    expect(choicesFor(humor, "meio bobo")).toEqual([...(humor.options ?? []), "meio bobo"]);
    expect(choicesFor({ key: "cidade", label: "cidade" }, "Piumhi")).toEqual([]);
  });

  const parts = EDIT_PARTS.map((_, i) => partFields(i).map((x) => x.key));
  it("põe cada campo em uma parte, e só em uma", () => {
    const fields = PROFILE_SECTIONS.flatMap((s) => s.fields.map((x) => x.key));
    expect(parts.flat().sort()).toEqual([...fields, "aniversario", "idade"].sort());
    expect(parts.map((p) => p.length)).toEqual(EDIT_PARTS.map((p) => p.keys.length));
  });
  it("mostra poucos campos por vez", () => {
    expect(Math.max(...parts.map((p) => p.length))).toBeLessThanOrEqual(11);
  });
  it("junta os dados sensíveis numa parte só, sem mais nada", () => {
    expect(parts.filter((p) => p.some((k) => SENSITIVE.has(k))).map((p) => [...p].sort())).toEqual([[...SENSITIVE].sort()]);
  });
  it("conta o que já tem resposta", () => {
    expect(filledIn(0, {})).toBe(0);
    expect(filledIn(0, { genero: "feminino", cidade: "  ", aniversario: "8 de dezembro", humor: "seco" })).toBe(2);
    expect(filledIn(99, { genero: "feminino" })).toBe(0);
  });
});
