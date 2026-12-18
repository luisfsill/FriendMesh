import { focusOf, focusOn, focusTag } from "../focus";

const face = (x: number, y: number, side = 100) => ({ x, y, width: side, height: side });

describe("corte da miniatura pelo rosto", () => {
  // Foto em pé de 600 por 900: a miniatura 4:3 mostra 600 por 450 e sobram 450 de altura.
  const portrait = { width: 600, height: 900 };

  it("sem rosto não escolhe corte", () => expect(focusOn(portrait, [])).toBeNull());
  it("rosto no alto encosta o corte em cima", () => expect(focusOn(portrait, [face(250, 20)])).toEqual({ x: 50, y: 0 }));
  it("rosto no pé da foto encosta o corte embaixo", () => expect(focusOn(portrait, [face(250, 790)])).toEqual({ x: 50, y: 100 }));
  it("rosto no meio fica um pouco acima do centro", () => expect(focusOn(portrait, [face(250, 400)])).toEqual({ x: 50, y: 58 }));
  it("foto deitada corta dos lados", () => expect(focusOn({ width: 1600, height: 900 }, [face(1450, 300)])).toEqual({ x: 100, y: 50 }));

  it("vários rostos: todos quando cabem, o maior quando não", () => {
    expect(focusOn(portrait, [face(50, 300), face(400, 500)])).toEqual({ x: 50, y: 58 });
    expect(focusOn(portrait, [face(50, 0, 50), face(300, 700, 150)])).toEqual({ x: 50, y: 100 });
  });

  it("vai e volta pelo nome do arquivo", () => {
    const url = `https://x.supabase.co/storage/v1/object/public/photos/conta/abc123${focusTag({ x: 50, y: 7 })}.jpg`;
    expect(focusOf(url)).toEqual({ x: 50, y: 7 });
    // O formato que add_photo aceita em supabase/fotos.sql.
    expect(url).toMatch(/\/[A-Za-z0-9_-]+\.jpg$/);
  });

  it("foto antiga mostra a parte de cima", () => {
    expect(focusTag(null)).toBe("");
    expect(focusOf("https://x.supabase.co/storage/v1/object/public/photos/conta/abc123.jpg")).toEqual({ x: 50, y: 20 });
  });
});
