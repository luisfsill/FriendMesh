import { useFocusEffect } from "expo-router";
import { useCallback, useSyncExternalStore } from "react";

import type { Report } from "@/domain/pages";
import { log } from "@/services/log";
import { adminReports } from "@/services/moderation";

// Há denúncia aberta? Guardado fora da tela para o ponto do menu sumir assim que a última é resolvida.
let pending = false;
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
const snapshot = () => pending;

/** Lê as denúncias; as abertas também atualizam o ponto vermelho do menu. */
export async function readReports(st: "open" | "closed"): Promise<Report[]> {
  const list = await adminReports(st);
  if (st === "open") {
    pending = list.length > 0;
    listeners.forEach((l) => l());
  }
  return list;
}

/** Texto do ponto vermelho quando há denúncia aberta. Só lê do servidor para a equipe, a cada página aberta. */
export function useReportAlert(isAdmin: boolean): string | undefined {
  useFocusEffect(
    useCallback(() => {
      if (isAdmin) readReports("open").catch((e: unknown) => log.warn("could not read open reports", e));
    }, [isAdmin]),
  );
  return useSyncExternalStore(subscribe, snapshot) && isAdmin ? "há denúncia aberta" : undefined;
}
