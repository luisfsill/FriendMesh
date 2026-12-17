import { type MyInvite, type MyInvites, parseMyInvites } from "@/domain/invites";

import { call, page } from "./rpc";

/** Um link novo, de uso único. O servidor recusa quando a pessoa já tem o máximo de abertos. */
export async function createInvite(): Promise<MyInvite> {
  const made = (await call("create_invite")) as { code: string; created_at: string; expires_at: string };
  return { code: made.code, createdAt: made.created_at, expiresAt: made.expires_at, status: "open", usedAt: null, person: null };
}

export const myInvites = (): Promise<MyInvites> => page(parseMyInvites, "my_invites");

export async function cancelInvite(code: string): Promise<void> {
  await call("cancel_invite", { invite_code: code });
}
