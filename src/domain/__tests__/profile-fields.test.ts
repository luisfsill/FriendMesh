import { readFileSync } from "node:fs";
import { join } from "node:path";

import { CATEGORIES } from "../community";
import { choicesFor, columnsFor, PROFILE_SECTIONS, type ProfileField, SENSITIVE, shownFields } from "../profile-fields";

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

  it("divide em colunas pela largura", () => {
    expect(columnsFor(0, false)).toBe(1);
    expect(columnsFor(360, false)).toBe(1);
    expect(columnsFor(800, false)).toBe(2);
    expect(columnsFor(1400, false)).toBe(4);
    expect(columnsFor(800, true)).toBe(1);
    expect(columnsFor(1400, true)).toBe(3);
  });
});
