import { type Profile, parseProfile } from "@/domain/access";
import { authErrorMessage } from "@/domain/auth-rules";

import { requireSupabase } from "./supabase";

/** Portuguese message for a failed call: our own SQL messages pass through, the rest is translated. */
export function serviceError(error: { code?: string; message?: string; name?: string }): Error {
  return new Error(error.code === "42501" && error.message ? error.message : authErrorMessage(error));
}

export async function fetchMyProfile(userId: string): Promise<Profile> {
  const read = (columns: string) => requireSupabase().from("profiles").select(columns).eq("id", userId).single();
  // Before admin.sql adds free_access the column is unknown: read the profile without it.
  let result = await read("*, free_access");
  if (result.error) result = await read("*");
  if (result.error) throw serviceError(result.error);
  const profile = parseProfile(result.data as unknown);
  if (!profile) throw new Error("Perfil inválido.");
  return profile;
}

/** A conta foi excluída (por exemplo, pela equipe) enquanto estava aberta aqui. Sem rede, a resposta é não. */
export async function accountGone(): Promise<boolean> {
  const { error } = await requireSupabase().auth.getUser();
  return error?.code === "user_not_found";
}

export async function updateMyName(name: string): Promise<void> {
  const { error } = await requireSupabase().rpc("update_my_name", { new_name: name });
  if (error) throw serviceError(error);
}

/** Quem convidou (primeiro nome, ou null para convite da equipe), ou undefined quando o código não vale. */
export async function checkInvite(code: string): Promise<{ from: string | null } | undefined> {
  const result = await requireSupabase().rpc("check_invite", { invite_code: code });
  if (result.error) throw serviceError(result.error);
  const data = result.data as { from?: unknown } | null;
  return data === null ? undefined : { from: typeof data.from === "string" ? data.from : null };
}
