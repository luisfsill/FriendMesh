import { Asset } from "expo-asset";

/**
 * Web: one Web Audio context for the sounds that must play quickly (the tab bar's water) or with no touch behind
 * them (a friend's nudge arriving). iOS Safari refuses an <audio> element's play() that no touch started, while a
 * context unlocked by any earlier touch keeps playing.
 */
let ctx: AudioContext | null = null;

/** The shared context, created on first use; null where Web Audio does not exist (the native app). */
export function audioContext(): AudioContext | null {
  if (ctx || typeof AudioContext === "undefined") return ctx;
  const audio = new AudioContext();
  ctx = audio;
  // iOS starts the context suspended and only resumes it inside a touch's end or a click.
  const unlock = () => void audio.resume().catch(() => undefined);
  for (const type of ["touchend", "pointerup", "click"]) window.addEventListener(type, unlock, { capture: true, passive: true });
  return audio;
}

/** Downloads and decodes one of the app's bundled sounds. */
export function decodeSound(audio: AudioContext, source: number): Promise<AudioBuffer> {
  return fetch(Asset.fromModule(source).uri)
    .then((r) => r.arrayBuffer())
    .then((data) => audio.decodeAudioData(data));
}
