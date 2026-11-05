import { useEffect, useState } from "react";

import { type Message, nudgeToShake } from "@/domain/chat";
import { loadNudgeSeen, saveNudgeSeen } from "@/services/storage";

// shortcut: a chat never opened since nudges shake on opening has no record, so only the last day's nudge shakes; keep a server-side read time if that misses.
const FIRST_OPEN_WINDOW_MS = 24 * 60 * 60_000;

/**
 * Chamar atenção from `peer`: how many times it has shaken this screen. The friend's newest nudge not shaken yet,
 * arriving live or waiting since the chat was last open, shakes once as soon as the chat is on screen (`onScreen`).
 */
export function useNudgeShake(peer: string, messages: readonly Message[], onScreen: boolean): number {
  // When the friend's last nudge shook this chat; undefined while reading it.
  const [seen, setSeen] = useState<string | undefined>(undefined);
  const [shakes, setShakes] = useState(0);

  useEffect(() => {
    let live = true;
    void loadNudgeSeen(peer).then((at) => {
      if (live) setSeen(at ?? new Date(Date.now() - FIRST_OPEN_WINDOW_MS).toISOString());
    });
    return () => {
      live = false;
    };
  }, [peer]);

  const nudge = seen === undefined || !onScreen ? null : nudgeToShake(messages, peer, seen);
  if (nudge) {
    // Set while rendering (state that follows other state): the next render already looks past this nudge.
    setSeen(nudge.createdAt);
    setShakes((n) => n + 1);
  }

  useEffect(() => {
    // Saved as it shakes: opening the chat again must not shake for the same nudge.
    if (shakes > 0 && seen) void saveNudgeSeen(peer, seen);
  }, [peer, seen, shakes]);

  return shakes;
}
