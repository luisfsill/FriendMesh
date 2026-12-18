import { type FaceBox, type Focus, focusOn } from "@/domain/focus";

import { log } from "./log";

// O reconhecimento roda no aparelho de quem envia: a foto não vai para nenhum serviço e nada do rosto é guardado, só o
// corte da miniatura. Os arquivos ficam em public/rosto (@vladmandic/face-api 1.7.15, MIT) e só carregam no envio.

interface FaceApi {
  nets: { tinyFaceDetector: { loadFromUri: (folder: string) => Promise<void> } };
  TinyFaceDetectorOptions: new (options: { inputSize: number; scoreThreshold: number }) => object;
  detectAllFaces: (image: HTMLImageElement, options: object) => PromiseLike<{ box: FaceBox }[]>;
}

const FOLDER = "/rosto";
/** Lado da foto que o detector lê, em pixels. Com 416 ele perde rosto pequeno em foto grande; múltiplo de 32. */
const INPUT_SIZE = 608;
/** Passou disto, a foto segue sem o corte pelo rosto: enquadrar nunca segura o envio. */
const PATIENCE_MS = 10_000;

let api: Promise<FaceApi> | null = null;
/** Falhou uma vez: não tenta de novo até recarregar, para não atrasar cada foto do envio. */
let off = false;

async function load(): Promise<FaceApi> {
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `${FOLDER}/face-api.js`;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("face-api did not load"));
    document.head.append(script);
  });
  const { faceapi } = window as unknown as { faceapi: FaceApi };
  await faceapi.nets.tinyFaceDetector.loadFromUri(FOLDER);
  return faceapi;
}

async function detect(uri: string): Promise<Focus | null> {
  const image = new Image();
  image.src = uri;
  const [faceapi] = await Promise.all([(api ??= load()), image.decode()]);
  const found = await faceapi.detectAllFaces(image, new faceapi.TinyFaceDetectorOptions({ inputSize: INPUT_SIZE, scoreThreshold: 0.5 }));
  return focusOn({ width: image.naturalWidth, height: image.naturalHeight }, found.map((f) => f.box));
}

/** O corte da miniatura que deixa o rosto à vista; null sem rosto ou se não deu para procurar. */
export async function findFocus(uri: string): Promise<Focus | null> {
  if (off) return null;
  try {
    return await Promise.race([detect(uri), new Promise<never>((_, reject) => setTimeout(() => reject(new Error("too slow")), PATIENCE_MS))]);
  } catch (error) {
    off = true;
    log.warn("could not look for faces", error);
    return null;
  }
}
