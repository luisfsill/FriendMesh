import { serviceError } from "./profile";
import { requireSupabase } from "./supabase";

/** Chama uma função do banco; o erro sai com a mensagem em português do servidor. */
export async function call(name: string, args?: Record<string, unknown>): Promise<unknown> {
  const result = await requireSupabase().rpc(name, args);
  if (result.error) throw serviceError(result.error);
  return result.data as unknown;
}

/** Chama e lê uma página; resposta que o app não entende vira erro, não tela vazia. */
export async function page<T>(parse: (v: unknown) => T | null, name: string, args?: Record<string, unknown>): Promise<T> {
  const value = parse(await call(name, args));
  if (value === null) throw new Error("Não foi possível abrir esta página. Tente de novo.");
  return value;
}
