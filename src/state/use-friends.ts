import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

import type { FriendsOverview } from "@/domain/friends";
import { log } from "@/services/log";
import { myFriends } from "@/services/social";

// The last overview read, shared so the tab bar badge follows what the Amigos tab shows.
let shared: FriendsOverview | null = null;
const listeners = new Set<() => void>();
function publish(next: FriendsOverview | null) {
  shared = next;
  listeners.forEach((l) => l());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
const snapshot = () => shared;

/** Pending friend requests, for the tab bar badge. Reads once when the tabs open; the Amigos tab keeps it fresh. */
export function useIncomingCount(): number {
  const overview = useSyncExternalStore(subscribe, snapshot);
  useEffect(() => {
    // The tabs mount again after a sign-in: never show the previous account's friends.
    publish(null);
    myFriends()
      .then(publish)
      .catch((e: unknown) => log.warn("could not read friends", e));
  }, []);
  return overview?.incoming.length ?? 0;
}

/** The friend ids last read (no reload of its own), e.g. to watch who is online. */
export function useFriendIds(): string {
  const overview = useSyncExternalStore(subscribe, snapshot);
  return (overview?.friends ?? []).map((f) => f.id.toLowerCase()).sort().join(",");
}

/** Friends and requests; reloads whenever the tab gains focus. */
export function useFriends() {
  const overview = useSyncExternalStore(subscribe, snapshot);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      publish(await myFriends());
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { overview, loading, error, reload };
}
