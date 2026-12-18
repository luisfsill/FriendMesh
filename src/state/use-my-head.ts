import type { PersonHead } from "@/domain/person";

import { useRemote } from "./use-remote";
import { readHome } from "./use-scrap-news";

/** Quem sou eu para a coluna da esquerda: a mesma leitura da página inicial, que costuma estar na memória. */
export function useMyHead(): { head: PersonHead | null; error: string | null; reload: () => Promise<void> } {
  const { data, error, reload } = useRemote("home", readHome);
  return { head: data?.head ?? null, error, reload };
}
