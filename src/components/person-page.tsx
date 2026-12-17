import type { ReactNode } from "react";

import type { PersonHead } from "@/domain/person";
import { type PersonPage as Which, usePersonMenu } from "@/state/use-person";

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

/** Página de alguém: a coluna da esquerda da pessoa e o conteúdo. */
export function PersonPage({ title, head, current, reload, right, children }: Props) {
  const { actions, menu, error } = usePersonMenu(head, current, reload);
  return (
    <Page title={title} left={<PersonSide head={head} actions={actions} menu={menu} />} right={right}>
      <ErrorLine text={error} />
      {children}
    </Page>
  );
}
