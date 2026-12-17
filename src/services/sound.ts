import { type AudioPlayer, createAudioPlayer } from "expo-audio";

import { log } from "./log";
import { audioContext, decodeSound } from "./web-audio";

// One player per sound for the whole app: each is short and replays from the start.
const players = new Map<number, AudioPlayer>();
// Configurações > Sons: o app carrega a escolha ao abrir (state/use-prefs.ts).
let effectsOn = true;

export function setEffectSounds(on: boolean): void {
  effectsOn = on;
}

function play(source: number): AudioPlayer | null {
  if (!effectsOn) return null;
  try {
    let player = players.get(source);
    if (!player) {
      player = createAudioPlayer(source);
      players.set(source, player);
    }
    void player.seekTo(0).then(() => player.play());
    return player;
  } catch (error) {
    log.warn("could not play a sound", error);
    return null;
  }
}

// Recordings from Mixkit (free license) and Freesound (CC0), one per animated sticker (src/domain/stickers.ts).
const STICKER_SOUNDS: Record<string, number> = {
  lingua: require("../../assets/sounds/stickers/lingua.mp3") as number,
  festa: require("../../assets/sounds/stickers/festa.mp3") as number,
  apaixonado: require("../../assets/sounds/stickers/apaixonado.mp3") as number,
  beijo: require("../../assets/sounds/stickers/beijo.mp3") as number,
  chorando: require("../../assets/sounds/stickers/chorando.mp3") as number,
  coco: require("../../assets/sounds/stickers/coco.mp3") as number,
  fantasma: require("../../assets/sounds/stickers/fantasma.mp3") as number,
  dormindo: require("../../assets/sounds/stickers/dormindo.mp3") as number,
  palmas: require("../../assets/sounds/stickers/palmas.mp3") as number,
  tchau: require("../../assets/sounds/stickers/tchau.mp3") as number,
  explosao: require("../../assets/sounds/stickers/explosao.mp3") as number,
  gota: require("../../assets/sounds/stickers/gota.mp3") as number,
};
let sticker: { player: AudioPlayer; cut: ReturnType<typeof setTimeout> } | null = null;

/** Mensagens: an animated sticker's sound while it dances, cut after `ms` (some recordings run longer). */
export function playSticker(id: string, ms: number): void {
  if (sticker) {
    clearTimeout(sticker.cut);
    sticker.player.pause();
    sticker = null;
  }
  const source = STICKER_SOUNDS[id];
  const player = source === undefined ? null : play(source);
  if (player) sticker = { player, cut: setTimeout(() => player.pause(), ms) };
}

const NUDGE = require("../../assets/sounds/nudge.mp3") as number;
const MESSAGE = require("../../assets/sounds/message.mp3") as number;
const clips = new Map<number, Promise<AudioBuffer>>();

function clip(audio: AudioContext, source: number): Promise<AudioBuffer> {
  let decoded = clips.get(source);
  if (!decoded) {
    decoded = decodeSound(audio, source);
    clips.set(source, decoded);
  }
  return decoded;
}

/**
 * Web: through Web Audio (web-audio.ts), so it also sounds when it arrives with no touch, as a friend's message does;
 * iOS stays silent for an <audio> element then. The native app uses its expo-audio player.
 */
function playArriving(source: number): void {
  const audio = audioContext();
  if (!audio) return void play(source);
  if (!effectsOn) return;
  void audio.resume().catch(() => undefined);
  clip(audio, source)
    .then((buffer) => {
      const node = audio.createBufferSource();
      node.buffer = buffer;
      node.connect(audio.destination);
      node.start();
    })
    .catch((error: unknown) => {
      clips.delete(source);
      log.warn("could not play a sound", error);
    });
}

// Web: decoded ahead, so the first nudge already sounds with the shake.
const early = typeof window !== "undefined" ? audioContext() : null;
if (early) for (const source of [NUDGE, MESSAGE]) void clip(early, source).catch(() => clips.delete(source));

/** Mensagens: the shake of "chamar atenção" (recording sent by the owner, trimmed and leveled with ffmpeg). */
export function playNudge(): void {
  playArriving(NUDGE);
}

/** Mensagens: a friend's message while the app is open on another screen (recording sent by the owner). */
export function playMessage(): void {
  playArriving(MESSAGE);
}
