import { type MyBadge, type MyBadges, parseMyBadges } from "@/domain/badges";

import { call, page } from "./rpc";

export const myBadges = (): Promise<MyBadges> => page(parseMyBadges, "my_badges");

/** Resgata o maior nível já alcançado; o servidor confere o requisito. */
export async function claimBadge(badge: MyBadge["badge"]): Promise<void> {
  await call("claim_badge", { which: badge });
}

export async function showBadge(badge: MyBadge["badge"], visible: boolean): Promise<void> {
  await call("show_badge", { which: badge, visible });
}
