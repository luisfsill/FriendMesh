import type { PersonHead } from "@/domain/person";
import { homePage } from "@/services/people";

import { useRemote } from "./use-remote";

/** Quem sou eu para a coluna da esquerda: a mesma leitura da página inicial, que costuma estar na memória. */
export function useMyHead(): { head: PersonHead | null; error: string | null; reload: () => Promise<void> } {
  const { data, error, reload } = useRemote("home", homePage);
  return { head: data?.head ?? null, error, reload };
}
