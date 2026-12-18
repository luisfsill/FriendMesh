import { centered, cropOf, MAX_ZOOM, MIN_ZOOM, moveBy, zoomTo } from "../crop";

const wide = { width: 2000, height: 1000 };
const tall = { width: 900, height: 1800 };
const SIDE = 300;

describe("recorte da foto", () => {
  it("começa centralizada, com o lado menor enchendo a janela", () => {
    expect(centered(wide, SIDE)).toEqual({ zoom: 1, x: -150, y: 0 });
    expect(cropOf(wide, SIDE, centered(wide, SIDE))).toEqual({ originX: 500, originY: 0, width: 1000, height: 1000 });
    expect(cropOf(tall, SIDE, centered(tall, SIDE))).toEqual({ originX: 0, originY: 450, width: 900, height: 900 });
  });

  it("o zoom aproxima sem sair do meio", () => {
    const f = zoomTo(wide, SIDE, centered(wide, SIDE), 2);
    expect(cropOf(wide, SIDE, f)).toEqual({ originX: 750, originY: 250, width: 500, height: 500 });
    expect(zoomTo(wide, SIDE, f, 10).zoom).toBe(MAX_ZOOM);
    expect(zoomTo(wide, SIDE, f, 0.2).zoom).toBe(MIN_ZOOM);
  });

  it("arrastar não deixa borda vazia", () => {
    const start = centered(wide, SIDE);
    expect(cropOf(wide, SIDE, moveBy(wide, SIDE, start, 1000, 50))).toMatchObject({ originX: 0, originY: 0 });
    expect(cropOf(wide, SIDE, moveBy(wide, SIDE, start, -1000, 0))).toMatchObject({ originX: 1000 });
    const near = zoomTo(tall, SIDE, centered(tall, SIDE), 3);
    const down = cropOf(tall, SIDE, moveBy(tall, SIDE, near, 0, -5000));
    expect(down.originY + down.height).toBe(tall.height);
  });
});
