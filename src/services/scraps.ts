import { parseScraps, parseTestimonials, type ScrapsPage, type TestimonialsPage } from "@/domain/pages";
import type { PickedImage } from "@/domain/photos";

import { removeImages, uploadImage } from "./images";
import { call, page } from "./rpc";

export const scrapsOf = (uid: string, n: number, per: number): Promise<ScrapsPage> => page(parseScraps, "scraps_of", { uid, page: n, per });

export async function postScrap(me: string, target: string, body: string, image: PickedImage | null = null): Promise<void> {
  const url = image ? await uploadImage("wall", me, image) : null;
  try {
    await call("post_scrap", { target, scrap_body: body, scrap_image: url });
  } catch (error) {
    if (url) await removeImages([url]);
    throw error;
  }
}

export async function deleteScraps(ids: readonly number[]): Promise<void> {
  const photos = await call("delete_scraps", { ids });
  if (Array.isArray(photos)) await removeImages(photos);
}

export const testimonialsOf = (uid: string): Promise<TestimonialsPage> => page(parseTestimonials, "testimonials_of", { uid });

export async function writeTestimonial(target: string, words: string): Promise<void> {
  await call("write_testimonial", { target, words });
}
export async function editTestimonial(tid: number, words: string): Promise<void> {
  await call("edit_testimonial", { tid, words });
}
export async function answerTestimonial(tid: number, accept: boolean): Promise<void> {
  await call("answer_testimonial", { tid, accept });
}
export async function deleteTestimonial(tid: number): Promise<void> {
  await call("delete_testimonial", { tid });
}
