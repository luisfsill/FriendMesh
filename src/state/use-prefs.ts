import { useEffect, useState, useSyncExternalStore } from "react";

import { setEffectSounds } from "@/services/sound";
import { loadPrefs, type Prefs, savePrefs } from "@/services/storage";

let prefs: Prefs = { sounds: true };
const listeners = new Set<() => void>();
function publish(next: Prefs) {
  prefs = next;
  setEffectSounds(next.sounds);
  listeners.forEach((l) => l());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Lê as escolhas guardadas no aparelho, uma vez, na abertura. */
export function useLoadPrefs(): void {
  useEffect(() => void loadPrefs().then(publish), []);
}

export function usePrefs(): [Prefs, (patch: Partial<Prefs>) => void] {
  const value = useSyncExternalStore(subscribe, () => prefs, () => prefs);
  const [set] = useState(() => (patch: Partial<Prefs>) => {
    const next = { ...prefs, ...patch };
    publish(next);
    void savePrefs(next);
  });
  return [value, set];
}
