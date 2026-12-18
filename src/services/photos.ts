import { type AlbumPage, type AlbumsPage, parseAlbum, parseAlbums, parsePhotoPage, parsePhotosWith, parseVideos, type Photo, type PhotoPage, type PickedImage, type Video } from "@/domain/photos";
import type { PersonHead } from "@/domain/person";

import { findFocus } from "./faces";
import { removeImages, uploadImage } from "./images";
import { call, page } from "./rpc";

export const albumsOf = (uid: string): Promise<AlbumsPage> => page(parseAlbums, "albums_of", { uid });
export const albumPage = (aid: number): Promise<AlbumPage> => page(parseAlbum, "album_page", { aid });
export const photoPage = (pid: number): Promise<PhotoPage> => page(parsePhotoPage, "photo_page", { pid });
export const photosWith = (uid: string): Promise<{ head: PersonHead; photos: Photo[] }> => page(parsePhotosWith, "photos_with", { uid });
export const videosOf = (uid: string): Promise<{ head: PersonHead; items: Video[] }> => page(parseVideos, "videos_of", { uid });

/** Cria (id null) ou edita; devolve o id. */
export async function saveAlbum(aid: number | null, title: string, friendsOnly: boolean): Promise<number> {
  return Number(await call("save_album", { aid, album_title: title, only_friends: friendsOnly }));
}

export async function deleteAlbum(aid: number): Promise<void> {
  const urls = await call("delete_album", { aid });
  if (Array.isArray(urls)) await removeImages(urls);
}

export async function addPhoto(me: string, aid: number, image: PickedImage): Promise<void> {
  const url = await uploadImage("photos", me, image, await findFocus(image.uri));
  try {
    await call("add_photo", { aid, photo_url: url, words: "" });
  } catch (error) {
    await removeImages([url]);
    throw error;
  }
}

export async function editPhoto(pid: number, words: string): Promise<void> {
  await call("edit_photo", { pid, words });
}
export async function deletePhoto(pid: number): Promise<void> {
  await removeImages([await call("delete_photo", { pid })]);
}
export async function commentPhoto(pid: number, words: string): Promise<void> {
  await call("comment_photo", { pid, words });
}
export async function deletePhotoComment(cid: number): Promise<void> {
  await call("delete_photo_comment", { cid });
}
export async function tagPhoto(pid: number, uid: string, on: boolean): Promise<void> {
  await call("tag_photo", { pid, uid, on_tag: on });
}
export async function addVideo(youtube: string, title: string): Promise<void> {
  await call("add_video", { youtube, video_title: title });
}
export async function deleteVideo(vid: number): Promise<void> {
  await call("delete_video", { vid });
}
