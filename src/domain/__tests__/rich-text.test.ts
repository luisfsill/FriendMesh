import { parseRich, plainLength, plainText, wrapSelection } from "../rich-text";

const only = (text: string) => parseRich(text).map((n) => [n.text, n.style]);

describe("marcação dos recados", () => {
  it("lê negrito, itálico, sublinhado e cor, um dentro do outro", () => {
    expect(only("[b]oi [i]Ana[/i][/b]!")).toEqual([
      ["oi ", { bold: true }],
      ["Ana", { bold: true, italic: true }],
      ["!", {}],
    ]);
    expect(only("[cor=rosa][u]amo[/u][/cor]")).toEqual([["amo", { color: "rosa", underline: true }]]);
  });

  it("mostra como texto a marcação quebrada ou desconhecida", () => {
    expect(only("[b]sem fechar")).toEqual([["[b]sem fechar", {}]]);
    expect(only("fechou [/b] sem abrir")).toEqual([["fechou [/b] sem abrir", {}]]);
    expect(only("[cor=neon]x[/cor]")).toEqual([["[cor=neon]x[/cor]", {}]]);
    expect(only("[script]x[/script]")).toEqual([["[script]x[/script]", {}]]);
  });

  it("só aceita link http e https", () => {
    expect(only("[link=https://a.com/x]site[/link]")).toEqual([["site", { href: "https://a.com/x" }]]);
    expect(only("[link=javascript:alert(1)]x[/link]")).toEqual([["[link=javascript:alert(1)]x[/link]", {}]]);
    expect(only("veja https://a.com/x.")).toEqual([["veja ", {}], ["https://a.com/x", { href: "https://a.com/x" }], [".", {}]]);
  });

  it("troca os emoticons de texto", () => {
    expect(plainText("oi :) te amo <3")).toBe("oi 🙂 te amo ❤️");
    expect(plainText("https://a.com/:)")).toBe("https://a.com/🙂");
  });

  it("não conta a marcação no tamanho", () => {
    expect(plainLength("[b]abc[/b]")).toBe(3);
    expect(plainLength("[cor=rosa]a[/cor]😀")).toBe(2);
  });

  it("envolve o texto selecionado", () => {
    expect(wrapSelection("oi Ana", { start: 3, end: 6 }, "b")).toEqual({ text: "oi [b]Ana[/b]", cursor: 13 });
    expect(wrapSelection("oi ", { start: 3, end: 3 }, "cor", "rosa")).toEqual({ text: "oi [cor=rosa][/cor]", cursor: 13 });
  });
});
