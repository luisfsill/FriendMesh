import { ageOn, birthdayLabel, isAdult, parseBirthDate, parseHead, parsePerson, personLine } from "../person";
import { LUCK, luckOf } from "../luck";
import { pageCount, whenLabel } from "../when";

const raw = { id: "u1", name: "Ana", username: "ana", avatar_url: null, friends: 12, open: true };

describe("pessoa", () => {
  it("calcula a idade no dia do aniversário e em 29 de fevereiro", () => {
    expect(ageOn("2008-12-17", new Date(2026, 11, 17))).toBe(18);
    expect(ageOn("2008-12-18", new Date(2026, 11, 17))).toBe(17);
    expect(ageOn("2008-02-29", new Date(2026, 1, 28))).toBe(17);
    expect(ageOn("2008-02-29", new Date(2026, 2, 1))).toBe(18);
    expect(isAdult("2008-12-17", new Date(2026, 11, 17))).toBe(true);
  });

  it("lê a data digitada e recusa a que não existe", () => {
    const now = new Date(2026, 11, 17);
    expect(parseBirthDate("21/03/1990", now)).toBe("1990-03-21");
    expect(parseBirthDate("30/02/1990", now)).toBeNull();
    expect(parseBirthDate("01/01/2030", now)).toBeNull();
    expect(parseBirthDate("1/1/90", now)).toBeNull();
  });

  it("escreve o aniversário", () => {
    expect(birthdayLabel("03-21")).toBe("21 de março");
    expect(birthdayLabel(null)).toBeNull();
  });

  it("lê a pessoa e recusa linha sem id", () => {
    expect(parsePerson(raw)).toEqual({ id: "u1", name: "Ana", username: "ana", avatarUrl: null, friends: 12, open: true });
    expect(parsePerson({ ...raw, id: 3 })).toBeNull();
  });

  it("monta a linha embaixo do nome", () => {
    const head = parseHead({ ...raw, relation: "friends", is_admin: false, line: { genero: "feminino", relacionamento: "solteiro(a)", cidade: "Piumhi", pais: "Brasil" } });
    expect(head && personLine(head)).toEqual(["feminino, solteiro(a)", "Piumhi, Brasil"]);
    const bare = parseHead({ ...raw, relation: "none", is_admin: false, line: null });
    expect(bare && personLine(bare)).toEqual([]);
  });
});

describe("sorte de hoje", () => {
  it("tem frases de sobra, sem repetir, e fica a mesma o dia todo", () => {
    expect(LUCK.length).toBeGreaterThanOrEqual(150);
    expect(new Set(LUCK).size).toBe(LUCK.length);
    expect(luckOf("u1", new Date(2026, 11, 17, 8))).toBe(luckOf("u1", new Date(2026, 11, 17, 23)));
    const week = new Set([17, 18, 19, 20, 21].map((d) => luckOf("u1", new Date(2026, 11, d))));
    expect(week.size).toBeGreaterThan(3);
  });
});

describe("datas e páginas", () => {
  const now = new Date(2026, 11, 17, 20, 43);
  const at = (y: number, m: number, d: number, h = 12, min = 0) => new Date(y, m, d, h, min).toISOString();
  it("mostra a hora e há quanto tempo", () => {
    expect(whenLabel(at(2026, 11, 17, 20, 34), now)).toBe("20:34 (9 minutos atrás)");
    expect(whenLabel(at(2026, 11, 17, 20, 43), now)).toBe("20:43 (agora)");
    expect(whenLabel(at(2026, 11, 17, 15, 1), now)).toBe("15:01 (5 horas atrás)");
    expect(whenLabel(at(2026, 11, 16, 15, 1), now)).toBe("16 dez (1 dia atrás)");
    expect(whenLabel(at(2026, 10, 2), now)).toBe("2 nov");
    expect(whenLabel(at(2025, 10, 2), now)).toBe("2/11/2025");
  });
  it("conta as páginas", () => {
    expect(pageCount(0, 10)).toBe(1);
    expect(pageCount(21, 10)).toBe(3);
  });
});
