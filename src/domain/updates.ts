import type { Update } from "./pages";
import { count, photoUrl, text } from "./parse";

export type Piece = string | { label: string; to: string };

const person = (p: { id: string; name: string } | null): Piece => (p ? { label: p.name, to: `/perfil/${p.id}` } : "alguém");

/** "Téo entrou na comunidade X", em pedaços: texto e links. */
export function updateLine(u: Update): Piece[] {
  const who = person(u.actor);
  switch (u.kind) {
    case "friend":
      return [who, " e ", person(u.other), " agora são amigos"];
    case "photo": {
      const n = count(u.data.count) || 1;
      return [who, ` adicionou ${n === 1 ? "uma foto" : `${n} fotos`} no álbum `, { label: text(u.data.title), to: `/album/${count(u.data.album)}` }];
    }
    case "video":
      return [who, " adicionou o vídeo ", { label: text(u.data.title), to: `/videos/${u.actor.id}` }];
    case "community":
      return [who, " entrou na comunidade ", { label: text(u.data.name), to: `/comunidade/${count(u.data.community)}` }];
    case "testimonial":
      return [who, " recebeu um depoimento de ", person(u.other)];
    case "avatar":
      return [who, " trocou a foto do perfil"];
    case "post":
      return [who, " publicou um post"];
  }
}

/** O texto e a foto de um post do feed. */
export const postOf = (u: Update): { body: string; imageUrl: string | null } => ({ body: text(u.data.body), imageUrl: photoUrl(u.data.image_url) });
