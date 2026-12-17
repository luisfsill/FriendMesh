import { count, flag, isRow, list, num, numOrNull, photoUrl, row, str, text } from "./parse";
import { parseHead, parsePeople, parsePerson, type Person, type PersonHead } from "./person";

export interface Album { id: number; title: string; friendsOnly: boolean; photos: number; cover: string | null }
export interface AlbumsPage { head: PersonHead; limit: number; used: number | null; withCount: number; items: Album[] }
export interface Photo { id: number; url: string; caption: string }
export interface AlbumPage { id: number; title: string; friendsOnly: boolean; head: PersonHead; photos: Photo[] }
export interface PhotoComment { id: number; body: string; createdAt: string; author: Person }
export interface PhotoPage extends Photo {
  head: PersonHead;
  album: { id: number; title: string };
  position: number;
  total: number;
  prev: number | null;
  next: number | null;
  tags: Person[];
  comments: PhotoComment[];
}
export interface Video { id: number; youtubeId: string; title: string }
/** Foto escolhida no aparelho, antes do envio. */
export interface PickedImage { uri: string; width: number; height: number }

function parsePhoto(v: unknown): Photo | null {
  const url = isRow(v) ? photoUrl(v.url) : null;
  return isRow(v) && num(v.id) && url ? { id: v.id, url, caption: text(v.caption) } : null;
}

export function parseAlbums(v: unknown): AlbumsPage | null {
  const r = row(v);
  const head = parseHead(r.head);
  if (!head) return null;
  const items = list(r.items, (a): Album | null =>
    isRow(a) && num(a.id) ? { id: a.id, title: text(a.title), friendsOnly: flag(a.friends_only), photos: count(a.photos), cover: photoUrl(a.cover) } : null,
  );
  return { head, limit: count(r.limit), used: numOrNull(r.used), withCount: count(r.with_count), items };
}

export function parseAlbum(v: unknown): AlbumPage | null {
  const r = row(v);
  const head = parseHead(r.head);
  return head && num(r.id) ? { id: r.id, title: text(r.title), friendsOnly: flag(r.friends_only), head, photos: list(r.photos, parsePhoto) } : null;
}

export function parsePhotoPage(v: unknown): PhotoPage | null {
  const r = row(v);
  const photo = parsePhoto(v);
  const head = parseHead(r.head);
  const album = row(r.album);
  if (!photo || !head || !num(album.id)) return null;
  const comments = list(r.comments, (c): PhotoComment | null => {
    const author = isRow(c) ? parsePerson(c.author) : null;
    return isRow(c) && num(c.id) && author ? { id: c.id, body: text(c.body), createdAt: text(c.created_at), author } : null;
  });
  return {
    ...photo,
    head,
    album: { id: album.id, title: text(album.title) },
    position: count(r.position),
    total: count(r.total),
    prev: numOrNull(r.prev),
    next: numOrNull(r.next),
    tags: parsePeople(r.tags),
    comments,
  };
}

export function parsePhotosWith(v: unknown): { head: PersonHead; photos: Photo[] } | null {
  const r = row(v);
  const head = parseHead(r.head);
  return head && { head, photos: list(r.photos, parsePhoto) };
}

export function parseVideos(v: unknown): { head: PersonHead; items: Video[] } | null {
  const r = row(v);
  const head = parseHead(r.head);
  const items = list(r.items, (x): Video | null => (isRow(x) && num(x.id) && str(x.youtube_id) ? { id: x.id, youtubeId: x.youtube_id, title: text(x.title) } : null));
  return head && { head, items };
}

/** O código do vídeo em um link do YouTube (normal, curto, Shorts ou embed), ou null. */
export function youtubeId(link: string): string | null {
  const m = /^(?:https?:\/\/)?(?:(?:www|m|music)\.)?(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/))([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/.exec(link.trim());
  return m ? m[1] : null;
}
