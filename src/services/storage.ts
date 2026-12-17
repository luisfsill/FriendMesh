import AsyncStorage from "@react-native-async-storage/async-storage";

import { parseCachedProfile, type Profile } from "@/domain/access";

import { log } from "./log";

const PREFS_KEY = "habitus:prefs:v1";
/** Dados do antigo app de hábitos, que ficavam no aparelho. */
const OLD_KEYS = ["habitus:data:v1", "habitus:feed-seen:v1", "habitus:login-curtain"];

/** Escolhas deste aparelho. */
export interface Prefs { sounds: boolean }

export async function loadPrefs(): Promise<Prefs> {
  try {
    const raw = await AsyncStorage.getItem(PREFS_KEY);
    const saved: unknown = raw ? JSON.parse(raw) : null;
    return { sounds: !(saved && typeof saved === "object" && "sounds" in saved && saved.sounds === false) };
  } catch (error) {
    log.error("could not read preferences", error);
    return { sounds: true };
  }
}

export async function savePrefs(prefs: Prefs): Promise<void> {
  try {
    await AsyncStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch (error) {
    log.error("could not save preferences", error);
  }
}

/** Tira do aparelho o que o app de hábitos guardava. */
export async function clearOldData(): Promise<void> {
  try {
    await AsyncStorage.multiRemove(OLD_KEYS);
  } catch (error) {
    log.warn("could not clear old data", error);
  }
}

/** Where the Supabase client keeps the login session (localStorage on the web). */
export const authStorage = {
  getItem: (key: string) => AsyncStorage.getItem(key),
  setItem: (key: string, value: string) => AsyncStorage.setItem(key, value),
  removeItem: (key: string) => AsyncStorage.removeItem(key),
};

const PROFILE_KEY = "habitus:profile:v1";

/** Last profile read from the server, so a paid user is not locked out offline. */
export async function loadProfileCache(): Promise<Profile | null> {
  try {
    const raw = await AsyncStorage.getItem(PROFILE_KEY);
    return raw ? parseCachedProfile(JSON.parse(raw)) : null;
  } catch (error) {
    log.error("could not read cached profile", error);
    return null;
  }
}

export async function saveProfileCache(profile: Profile | null): Promise<void> {
  try {
    if (profile) await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    else await AsyncStorage.removeItem(PROFILE_KEY);
  } catch (error) {
    log.error("could not save profile", error);
  }
}

const STICKER_SEEN_KEY = "habitus:sticker-seen:v1";
const NUDGE_SEEN_KEY = "habitus:nudge-seen:v1";

async function seenMap(key: string): Promise<Record<string, string>> {
  const raw = await AsyncStorage.getItem(key);
  const value: unknown = raw ? JSON.parse(raw) : null;
  return value && typeof value === "object" ? (value as Record<string, string>) : {};
}

/** Mensagens: when the last animated sticker danced in the chat with `peer`, or null if none has yet. */
export async function loadStickerSeen(peer: string): Promise<string | null> {
  try {
    const seen = (await seenMap(STICKER_SEEN_KEY))[peer];
    return typeof seen === "string" ? seen : null;
  } catch (error) {
    log.warn("could not read danced stickers", error);
    return null;
  }
}

export async function saveStickerSeen(peer: string, at: string): Promise<void> {
  try {
    await AsyncStorage.setItem(STICKER_SEEN_KEY, JSON.stringify({ ...(await seenMap(STICKER_SEEN_KEY)), [peer]: at }));
  } catch (error) {
    log.warn("could not save danced stickers", error);
  }
}

/** Mensagens: when the friend's last nudge shook the chat with `peer`, or null if none has yet. */
export async function loadNudgeSeen(peer: string): Promise<string | null> {
  try {
    const seen = (await seenMap(NUDGE_SEEN_KEY))[peer];
    return typeof seen === "string" ? seen : null;
  } catch (error) {
    log.warn("could not read shaken nudges", error);
    return null;
  }
}

export async function saveNudgeSeen(peer: string, at: string): Promise<void> {
  try {
    await AsyncStorage.setItem(NUDGE_SEEN_KEY, JSON.stringify({ ...(await seenMap(NUDGE_SEEN_KEY)), [peer]: at }));
  } catch (error) {
    log.warn("could not save shaken nudges", error);
  }
}
