import { router } from "expo-router";

import type { MenuItem } from "@/components/side-menu";
import type { PersonHead } from "@/domain/person";
import { blockUser, cancelFriendRequest, removeFriend, respondFriendRequest, sendFriendRequest } from "@/services/social";

import { useAccess } from "./access";
import { confirm } from "./use-sign-out";
import { useReportAlert } from "./use-open-reports";
import { useAction } from "./use-remote";
import { askReport } from "./use-report";

export type PersonPage = "perfil" | "recados" | "fotos" | "videos" | "depoimentos" | "amigos" | "mensagens" | "paqueras" | "convidar" | "selos" | "configuracoes" | "comunidades" | "fas";

/** Os menus de uma pessoa, com o que cada item faz: as ações, o menu inteiro e, dele, só as páginas dela. `me`: sou eu. */
export function usePersonMenu(head: PersonHead | null, current: PersonPage | null, reload: () => Promise<void>): { actions: MenuItem[]; menu: MenuItem[]; pages: MenuItem[]; me: boolean; error: string | null } {
  const { profile, isAdmin } = useAccess();
  const action = useAction();
  const alert = useReportAlert(isAdmin && profile?.id === head?.id);
  if (!head) return { actions: [], menu: [], pages: [], me: false, error: null };
  const { id, name } = head;
  const me = profile?.id === id;
  const act = (work: () => Promise<unknown>) => () =>
    void action.run(async () => {
      await work();
      await reload();
    });

  const pages: MenuItem[] = [
    { label: "perfil", icon: "perfil", href: `/perfil/${id}`, on: current === "perfil" },
    { label: "scraps", icon: "recados", href: `/recados/${id}`, on: current === "recados" },
    { label: "fotos", icon: "fotos", href: `/fotos/${id}`, on: current === "fotos" },
    { label: "vídeos", icon: "videos", href: `/videos/${id}`, on: current === "videos" },
    { label: "depoimentos", icon: "depoimentos", href: `/depoimentos/${id}`, on: current === "depoimentos" },
  ];
  if (me) {
    return {
      error: action.error,
      me,
      pages,
      actions: [{ label: "editar perfil", icon: "editar", href: "/editar", main: true }],
      menu: [
        ...pages,
        { label: "mensagens", icon: "mensagens", href: "/mensagens", on: current === "mensagens" },
        { label: "paqueras", icon: "paqueras", href: "/paqueras", on: current === "paqueras" },
        { label: "convidar", icon: "mais_amigo", href: "/convidar", on: current === "convidar" },
        { label: "selos", icon: "selos", href: "/selos", on: current === "selos" },
        { label: "configurações", icon: "configuracoes", href: "/configuracoes", on: current === "configuracoes" },
        ...(isAdmin ? [{ label: "equipe", icon: "amigos" as const, href: "/admin" as const, alert }] : []),
      ],
    };
  }

  const friendship: MenuItem[] = {
    none: [{ label: "+ amigo", icon: "mais_amigo" as const, onPress: act(() => sendFriendRequest(id)) }],
    outgoing: [{ label: "cancelar pedido", icon: "mais_amigo" as const, onPress: act(() => cancelFriendRequest(id)) }],
    incoming: [
      { label: "aceitar pedido", icon: "mais_amigo" as const, onPress: act(() => respondFriendRequest(id, true)) },
      { label: "recusar pedido", icon: "bloquear" as const, onPress: act(() => respondFriendRequest(id, false)) },
    ],
    friends: [{ label: "enviar mensagem", icon: "mensagens" as const, href: `/mensagens/${id}` as const }],
  }[head.relation];
  const unfriend: MenuItem = {
    label: "desfazer amizade",
    icon: "amigos",
    onPress: () => confirm("Desfazer amizade?", `${name} sai da sua lista de amigos. O voto de fã e a avaliação dos dois lados somem.`, "Desfazer", act(() => removeFriend(id))),
  };
  return {
    error: action.error,
    me,
    pages,
    actions: [
      ...friendship.map((item) => ({ ...item, main: true })),
      ...(head.relation === "friends" ? [unfriend] : []),
      {
        label: "bloquear",
        icon: "bloquear",
        onPress: () =>
          confirm("Bloquear esta pessoa?", `Você e ${name} deixam de se ver no Friend Mesh, e a amizade é desfeita. Para desbloquear, vá em Configurações.`, "Bloquear", () =>
            void action.run(async () => {
              await blockUser(id);
              router.replace("/");
            }),
          ),
      },
      { label: "denunciar", icon: "denunciar", onPress: () => askReport("profile", id, "este perfil") },
    ],
    menu: pages,
  };
}
