import { router } from "expo-router";

import type { MenuItem } from "@/components/side-menu";
import { type CommunityHead, isMember, isModerator } from "@/domain/community";
import { joinCommunity, leaveCommunity } from "@/services/communities";

import { useAction } from "./use-remote";
import { askReport } from "./use-report";
import { confirm } from "./use-sign-out";

export type CommunityTab = "comunidade" | "forum" | "enquetes" | "eventos" | "membros" | "editar";

/** Os menus da coluna da esquerda de uma comunidade. */
export function useCommunityMenu(head: CommunityHead, current: CommunityTab | null, reload: () => Promise<void>) {
  const action = useAction();
  const { id, name, standing } = head;
  const act = (work: () => Promise<unknown>) => () => {
    void action.run(async () => {
      await work();
      await reload();
    });
  };
  const leave = () => confirm("Sair da comunidade?", `Você deixa de participar de “${name}”.`, "Sair", act(() => leaveCommunity(id)));
  const entry: MenuItem[] =
    standing === ""
      ? [{ label: head.entry === "moderated" ? "pedir para participar" : "participar", icon: "mais_amigo", main: true, onPress: act(() => joinCommunity(id)) }]
      : standing === "pending"
        ? [{ label: "cancelar pedido", icon: "mais_amigo", main: true, onPress: act(() => leaveCommunity(id)) }]
        : [];
  const actions: MenuItem[] = [
    ...entry,
    ...(standing === "owner" ? [{ label: "editar", icon: "editar" as const, main: true, href: `/comunidade/${id}/editar` as const, on: current === "editar" }] : []),
    ...(standing === "member" || standing === "moderator" ? [{ label: "sair", icon: "sair" as const, onPress: leave }] : []),
    ...(standing !== "owner" ? [{ label: "denunciar abuso", icon: "denunciar" as const, onPress: () => askReport("community", id, "esta comunidade") }] : []),
  ];
  const menu: MenuItem[] = [
    { label: "comunidade", icon: "comunidades", href: `/comunidade/${id}`, on: current === "comunidade" },
    { label: "fórum", icon: "forum", href: `/comunidade/${id}/forum`, on: current === "forum" },
    { label: "enquetes", icon: "enquete", href: `/comunidade/${id}/enquetes`, on: current === "enquetes" },
    { label: "eventos", icon: "evento", href: `/comunidade/${id}/eventos`, on: current === "eventos" },
    { label: "membros", icon: "amigos", href: `/comunidade/${id}/membros`, on: current === "membros" },
  ];
  return { actions, menu, error: action.error, member: isMember(standing), moderator: isModerator(standing) };
}

/** O número da rota; endereço estranho volta para as comunidades. */
export function useNumber(raw: string | undefined): number {
  const n = Number(raw);
  if (Number.isInteger(n) && n > 0) return n;
  if (raw !== undefined) router.replace("/comunidades");
  return 0;
}
