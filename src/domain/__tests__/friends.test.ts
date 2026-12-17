import { parseFriendsOverview } from "../friends";
import { parseHomePage, parseMyDetails, parseProfilePage, parseScraps } from "../pages";

const person = { id: "u1", name: "Ana", username: "ana", avatar_url: "preset:a", friends: 2, open: true };
const head = { ...person, relation: "incoming", is_admin: false, line: {} };

describe("amigos", () => {
  it("lê amigos e pedidos e descarta linhas quebradas", () => {
    const data = parseFriendsOverview({ friends: [{ ...person, active: true, level: 3 }, { name: "sem id" }], incoming: [head], outgoing: null });
    expect(data.friends).toHaveLength(1);
    expect(data.friends[0]).toMatchObject({ active: true, open: true, avatarUrl: "preset:a" });
    expect(data.incoming[0].relation).toBe("incoming");
    expect(data.outgoing).toEqual([]);
    expect(parseFriendsOverview(null)).toEqual({ friends: [], incoming: [], outgoing: [] });
  });
});

describe("páginas do servidor", () => {
  it("perfil: campos que faltam viram vazio e a lista lotada é percebida", () => {
    const page = parseProfilePage({ head, counts: { friends: 1000 }, ratings: { trusty: 67, cool: null }, mine: { fan: true, groups: ["escola", 3] } });
    expect(page).toMatchObject({ full: true, ratings: { trusty: 67, cool: null, sexy: null }, mine: { fan: true, crush: false, groups: ["escola"] }, testimonials: [] });
    expect(parseProfilePage({ counts: {} })).toBeNull();
  });
  it("início: visitantes desligados são diferentes de nenhum visitante", () => {
    expect(parseHomePage({ head, visitors: null })?.visitors).toBeNull();
    expect(parseHomePage({ head, visitors: [{ ...person, at: "2026-12-17T10:00:00Z" }] })?.visitors).toHaveLength(1);
    expect(parseHomePage({ head, updates: [{ id: 1, kind: "invented", actor: person }] })?.updates).toEqual([]);
  });
  it("recados: foto fora de https não entra", () => {
    const item = { id: 1, body: "oi", image_url: "javascript:alert(1)", created_at: "x", author: person };
    expect(parseScraps({ head, total: 1, items: [item] })?.items[0].imageUrl).toBeNull();
  });
  it("meus dados: padrão aberto e valor estranho de visibilidade vira só eu", () => {
    expect(parseMyDetails({ visibility: { humor: "todos" } })).toMatchObject({ scrapsRead: "all", showVisits: true, visibility: { humor: "me" } });
  });
});
