import type { Update } from "../pages";
import { updateLine } from "../updates";

const ana = { id: "a", name: "Ana", username: "ana", avatarUrl: null, friends: 1, open: true };
const line = (u: Partial<Update>) =>
  updateLine({ id: 1, kind: "avatar", actor: ana, other: null, data: {}, createdAt: "", ...u })
    .map((p) => (typeof p === "string" ? p : p.label))
    .join("");

describe("atualizações dos amigos", () => {
  it("escreve cada tipo em uma frase", () => {
    expect(line({ kind: "friend", other: { ...ana, id: "b", name: "Bia" } })).toBe("Ana e Bia agora são amigos");
    expect(line({ kind: "photo", data: { count: 1, title: "Férias", album: 3 } })).toBe("Ana adicionou uma foto no álbum Férias");
    expect(line({ kind: "photo", data: { count: 4, title: "Férias", album: 3 } })).toBe("Ana adicionou 4 fotos no álbum Férias");
    expect(line({ kind: "community", data: { name: "Só mais cinco minutinhos", community: 2 } })).toBe("Ana entrou na comunidade Só mais cinco minutinhos");
    expect(line({})).toBe("Ana trocou a foto do perfil");
  });
});
