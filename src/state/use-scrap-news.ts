import { useEffect, useSyncExternalStore } from "react";

import type { HomePage } from "@/domain/pages";
import { log } from "@/services/log";
import { homePage } from "@/services/people";

// Os scraps novos da última leitura do Início, para o número da barra seguir o que a tela mostra.
let fresh = 0;
const listeners = new Set<() => void>();
function publish(next: number) {
  fresh = next;
  listeners.forEach((l) => l());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
const snapshot = () => fresh;

/** Lê o Início e guarda quantos scraps novos há. */
export async function readHome(): Promise<HomePage> {
  const page = await homePage();
  publish(page.pending.scraps);
  return page;
}

/** Abri a minha página de scraps: o servidor já marcou todos como lidos. */
export const scrapsSeen = (): void => publish(0);

/** Scraps novos, para o número da barra. `path` é a página em que o app abriu. */
export function useScrapNews(me: string, path: string): number {
  useEffect(() => {
    // A barra monta de novo ao entrar: nunca mostra o número da conta anterior.
    publish(0);
    // O Início já lê sozinho, e abrir a página de scraps marca tudo como lido.
    if (path === "/" || path === `/recados/${me}`) return;
    readHome().catch((e: unknown) => log.warn("could not read new scraps", e));
    // Só ao abrir o app: depois, cada volta ao Início atualiza o número.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me]);
  return useSyncExternalStore(subscribe, snapshot);
}
