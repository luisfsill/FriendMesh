import { type MyInvite, parseMyInvite } from "@/domain/invites";

import { page } from "./rpc";

/** O meu link de convite (o servidor cria na primeira vez) e quem já entrou por ele. */
export const myInvite = (): Promise<MyInvite> => page(parseMyInvite, "my_invite");
