import type { PhotoSize } from "./crop";

/** Que parte da foto a miniatura mostra quando corta: 0 é a ponta da esquerda (ou de cima), 100 a outra. */
export interface Focus {
  x: number;
  y: number;
}

/** Onde está um rosto, em pixels da foto. */
export interface FaceBox extends PhotoSize {
  x: number;
  y: number;
}

/** Largura dividida pela altura das miniaturas dos álbuns. */
export const THUMB_RATIO = 4 / 3;
/** Altura da miniatura em que o centro do rosto fica: um pouco acima do meio, como em um retrato. */
const FACE_AT = 0.42;
/** Foto sem rosto reconhecido ou antiga: em foto em pé, o rosto quase sempre está na parte de cima. */
const UPPER: Focus = { x: 50, y: 20 };

const centerX = (b: FaceBox) => b.x + b.width / 2;
const centerY = (b: FaceBox) => b.y + b.height / 2;

function around(faces: readonly FaceBox[]): FaceBox {
  const x = Math.min(...faces.map((f) => f.x));
  const y = Math.min(...faces.map((f) => f.y));
  return { x, y, width: Math.max(...faces.map((f) => f.x + f.width)) - x, height: Math.max(...faces.map((f) => f.y + f.height)) - y };
}

/** O corte que deixa os rostos na miniatura: todos, se couberem juntos; senão, o maior. Sem rosto, null. */
export function focusOn(photo: PhotoSize, faces: readonly FaceBox[]): Focus | null {
  if (faces.length === 0) return null;
  const width = Math.min(photo.width, photo.height * THUMB_RATIO);
  const height = width / THUMB_RATIO;
  const all = around(faces);
  const face = all.width <= width && all.height <= height ? all : faces.reduce((a, b) => (b.width * b.height > a.width * a.height ? b : a));
  const place = (start: number, spare: number) => (spare < 1 ? 50 : Math.round(Math.min(1, Math.max(0, start / spare)) * 100));
  return { x: place(centerX(face) - width / 2, photo.width - width), y: place(centerY(face) - height * FACE_AT, photo.height - height) };
}

/** O corte viaja no nome do arquivo ("..._50x12.jpg"): toda lista que tem o endereço da foto sabe enquadrar. */
export const focusTag = (focus: Focus | null): string => (focus ? `_${focus.x}x${focus.y}` : "");

export function focusOf(url: string): Focus {
  const m = /_(\d{1,3})x(\d{1,3})\.jpg$/.exec(url);
  return m ? { x: Math.min(100, Number(m[1])), y: Math.min(100, Number(m[2])) } : UPPER;
}
