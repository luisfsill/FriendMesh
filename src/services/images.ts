import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

import { type Focus, focusTag } from "@/domain/focus";
import type { PickedImage } from "@/domain/photos";

import { log } from "./log";
import { requireSupabase } from "./supabase";

/** "wall": fotos dos recados. "photos": álbuns e comunidades. */
type Bucket = "wall" | "photos" | "avatars";
const BUCKETS: readonly Bucket[] = ["wall", "photos", "avatars"];
/** Lado maior da foto salva, em pixels: nítida no celular e bem abaixo dos 2 MB do bucket. */
const MAX_SIDE = 1440;

/** Fotos da galeria, sem corte; lista vazia quando a pessoa cancela. */
export async function pickImages(limit = 1): Promise<PickedImage[]> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1, allowsMultipleSelection: limit > 1, selectionLimit: limit });
  return result.canceled ? [] : result.assets.slice(0, limit).map((a) => ({ uri: a.uri, width: a.width, height: a.height }));
}

async function smallJpeg({ uri, width, height }: PickedImage): Promise<ArrayBuffer> {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height, 1));
  const context = ImageManipulator.manipulate(uri).resize({ width: Math.round(width * scale), height: Math.round(height * scale) });
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
  context.release();
  image.release();
  return (await fetch(saved.uri)).arrayBuffer();
}

/** Envia para a pasta da pessoa com um nome aleatório, que ninguém adivinha, e devolve o link público. `focus`: o corte da miniatura. */
export async function uploadImage(bucket: Bucket, me: string, image: PickedImage, focus: Focus | null = null): Promise<string> {
  const storage = requireSupabase().storage.from(bucket);
  const path = `${me}/${Date.now().toString(36)}${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}${focusTag(focus)}.jpg`;
  const upload = await storage.upload(path, await smallJpeg(image), { contentType: "image/jpeg" });
  if (upload.error) throw new Error("Não foi possível enviar a foto. Tente de novo.");
  return storage.getPublicUrl(path).data.publicUrl;
}

/** Apaga arquivos pelos links públicos. Se falhar, sobra só um arquivo sem uso: avisa no log e segue. */
export async function removeImages(urls: readonly unknown[]): Promise<void> {
  for (const bucket of BUCKETS) {
    const marker = `/object/public/${bucket}/`;
    const paths = urls.filter((u): u is string => typeof u === "string" && u.includes(marker)).map((u) => u.slice(u.indexOf(marker) + marker.length));
    if (paths.length === 0) continue;
    const { error } = await requireSupabase().storage.from(bucket).remove(paths);
    if (error) log.warn("could not delete files", error);
  }
}

/** Apaga todas as fotos de uma conta, antes de excluí-la (a própria pessoa ou a equipe). */
export async function removeAllImages(owner: string): Promise<void> {
  for (const bucket of BUCKETS) {
    const storage = requireSupabase().storage.from(bucket);
    for (;;) {
      const { data, error } = await storage.list(owner, { limit: 100 });
      if (error) throw new Error("Não foi possível apagar as fotos. Tente de novo.");
      if (data.length === 0) break;
      const removed = await storage.remove(data.map((f) => `${owner}/${f.name}`));
      if (removed.error || removed.data.length === 0) throw new Error("Não foi possível apagar as fotos. Tente de novo.");
    }
  }
}
