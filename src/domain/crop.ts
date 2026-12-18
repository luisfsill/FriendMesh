/** Tamanho da foto escolhida, em pixels. */
export interface PhotoSize {
  width: number;
  height: number;
}

/** Como a foto está na janela quadrada de recorte: o zoom e onde fica o canto de cima, à esquerda, em pontos. */
export interface Framing {
  zoom: number;
  x: number;
  y: number;
}

/** O pedaço da foto, em pixels dela, que vira o avatar. */
export interface CropRect {
  originX: number;
  originY: number;
  width: number;
  height: number;
}

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;

/** Pontos na tela por pixel da foto. No zoom 1 o lado menor da foto enche a janela. */
const scaleOf = (photo: PhotoSize, side: number, zoom: number) => (side / Math.min(photo.width, photo.height)) * zoom;

const limitZoom = (zoom: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));

/** A foto sempre cobre a janela inteira: nunca sobra borda vazia. */
function fit(photo: PhotoSize, side: number, f: Framing): Framing {
  const zoom = limitZoom(f.zoom);
  const s = scaleOf(photo, side, zoom);
  const keep = (v: number, size: number) => Math.min(0, Math.max(side - size * s, v));
  return { zoom, x: keep(f.x, photo.width), y: keep(f.y, photo.height) };
}

/** Tamanho da foto na janela, em pontos. */
export function shownSize(photo: PhotoSize, side: number, zoom: number): PhotoSize {
  const s = scaleOf(photo, side, zoom);
  return { width: photo.width * s, height: photo.height * s };
}

/** Começa no zoom 1, com a foto centralizada. */
export function centered(photo: PhotoSize, side: number): Framing {
  const s = scaleOf(photo, side, MIN_ZOOM);
  return { zoom: MIN_ZOOM, x: (side - photo.width * s) / 2, y: (side - photo.height * s) / 2 };
}

/** Arrastar a foto. */
export const moveBy = (photo: PhotoSize, side: number, f: Framing, dx: number, dy: number): Framing => fit(photo, side, { ...f, x: f.x + dx, y: f.y + dy });

/** Muda o zoom sem tirar do lugar o que está no meio da janela. */
export function zoomTo(photo: PhotoSize, side: number, f: Framing, zoom: number): Framing {
  const next = limitZoom(zoom);
  const before = scaleOf(photo, side, f.zoom);
  const after = scaleOf(photo, side, next);
  const cx = (side / 2 - f.x) / before;
  const cy = (side / 2 - f.y) / before;
  return fit(photo, side, { zoom: next, x: side / 2 - cx * after, y: side / 2 - cy * after });
}

/** O quadrado da foto que aparece na janela, em pixels inteiros e dentro da foto. */
export function cropOf(photo: PhotoSize, side: number, f: Framing): CropRect {
  const s = scaleOf(photo, side, f.zoom);
  const size = Math.max(1, Math.min(Math.round(side / s), photo.width, photo.height));
  const at = (v: number, total: number) => Math.min(total - size, Math.max(0, Math.round(-v / s)));
  return { originX: at(f.x, photo.width), originY: at(f.y, photo.height), width: size, height: size };
}
