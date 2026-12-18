import {
  identityProblem,
  isSocialPushId,
  normalizeQuery,
  usernameCandidates,
  usernameError,
} from "../username";

describe("usernameError", () => {
  it("aceita formato válido", () => expect(usernameError("joao.silva_2", false)).toBeNull());
  it.each(["jo", "a".repeat(21), ".joao", "joao.", "jo..ao", "joão", "jo ao", "JOAO"])("recusa %s", (u) =>
    expect(usernameError(u, false)).not.toBeNull());
  it.each(["friendmesh", "fr13nd.mesh", "friend_mesh", "linko", "l1nk0", "li.nko", "linko_oficial", "kutuko", "kutuk0", "ku.tu.ko", "meulinko", "habitus", "h4bitus", "ha.bi.tus", "habitus_oficial", "meuhabitus", "admin", "4dm1n", "suporte", "fundador"])(
    "reserva %s para usuário comum", (u) => expect(usernameError(u, false)).toMatch(/reservado/i));
  it("libera reservados para admin", () => expect(usernameError("friendmesh", true)).toBeNull());
  it("não confunde nomes comuns", () => expect(usernameError("rootbeer", false)).toBeNull()); // só igual a "root" é reservado
});
describe("usernameCandidates", () => {
  it("usa primeiro e último nome sem acento", () => expect(usernameCandidates("João da Silva")[0]).toBe("joao.silva"));
  it("acrescenta números depois", () => expect(usernameCandidates("João Silva").slice(1, 3)).toEqual(["joao.silva2", "joao.silva3"]));
  it("corta em 20 contando o número", () => expect(usernameCandidates("Maximiliano Albuquerque").every((u) => u.length <= 20)).toBe(true));
  it("nome vazio ou curto ainda sugere", () => expect(usernameCandidates("")[0]).toBe("usuario"));
  it("pula reservados", () => expect(usernameCandidates("Friend Mesh")[0]).not.toMatch(/mesh/));
  it("devolve 10 sugestões", () => expect(usernameCandidates("João Silva")).toHaveLength(10));
});
describe("identityProblem", () => {
  it("deixa salvar quando o @ é o mesmo ou está livre", () => {
    expect(identityProblem("Ana", "ana.silva", "ana.silva", "taken")).toBeNull();
    expect(identityProblem("Ana", "ana.nova", "ana.silva", "available")).toBeNull();
  });
  it.each(["checking", "taken", "idle", "Esse @ é reservado. Escolha outro."])("não deixa salvar um @ novo com %s", (status) =>
    expect(identityProblem("Ana", "ana.nova", "ana.silva", status)).toMatch(/@/));
  it("não deixa apagar o nome nem o @", () => {
    expect(identityProblem("  ", "ana.silva", "ana.silva", "idle")).toMatch(/nome/);
    expect(identityProblem("Ana", "", "ana.silva", "idle")).toMatch(/@/);
  });
});
describe("normalizeQuery", () => {
  it("remove @ e acento", () => expect(normalizeQuery("  @João ")).toBe("joao"));
  it.each(["", "@", "ab", "@ab", "   "])("curta demais: %s", (q) => expect(normalizeQuery(q)).toBe(""));
});
it("reconhece ids de aviso social", () => {
  expect(isSocialPushId("social:request:abc")).toBe(true);
  expect(isSocialPushId("2026-10-27:trick:1")).toBe(false);
});
