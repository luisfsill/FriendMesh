import { usePathname } from "expo-router";
import type { ReactNode } from "react";

import type { PersonHead } from "@/domain/person";
import { type PersonPage as Which, usePersonMenu } from "@/state/use-person";
import { useWide } from "@/theme";

import { ErrorLine } from "./load";
import { Page } from "./page";
import { PersonSide } from "./person-side";

interface Props {
  title: string;
  head: PersonHead;
  current: Which | null;
  reload: () => Promise<void>;
  right?: readonly ReactNode[];
  children: ReactNode;
}

/** Página de alguém: a coluna da esquerda da pessoa e o conteúdo. No celular, as minhas páginas sem aba (Início, mensagens, configurações) abrem direto no conteúdo: o meu menu fica em `/menu`. */
export function PersonPage({ title, head, current, reload, right, children }: Props) {
  const { actions, menu, pages, me, error } = usePersonMenu(head, current, reload);
  const wide = useWide();
  const side = wide || !me || pages.some((p) => p.on);
  // No celular, "editar perfil" só aparece no meu perfil: nas outras páginas minhas seria uma linha à toa.
  const path = usePathname();
  const shown = wide || !me || path.startsWith("/perfil/") ? actions : [];
  return (
    <Page title={title} left={side && <PersonSide head={head} actions={shown} menu={menu} pages={pages} />} right={right}>
      <ErrorLine text={error} />
      {children}
    </Page>
  );
}
