import type { PickedImage } from "@/domain/photos";

import { removeImages, uploadImage } from "./images";
import { call } from "./rpc";

/** Publica no feed; a foto vai antes para a pasta "wall" e sai de novo se o post for recusado. */
export async function createPost(me: string, body: string, image: PickedImage | null = null): Promise<void> {
  const url = image ? await uploadImage("wall", me, image) : null;
  try {
    await call("create_post", { post_body: body, post_image: url });
  } catch (error) {
    if (url) await removeImages([url]);
    throw error;
  }
}

export async function deletePost(id: number): Promise<void> {
  const photo = await call("delete_post", { post: id });
  await removeImages([photo]);
}
