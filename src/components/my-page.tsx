import type { ReactNode } from "react";

import type { PersonPage as Which } from "@/state/use-person";
import { useMyHead } from "@/state/use-my-head";

import { Loading } from "./load";
import { PersonPage } from "./person-page";

/** Página só minha (mensagens, paqueras, configurações), com a minha coluna da esquerda. */
export function MyPage({ title, current, right, children }: { title: string; current: Which; right?: readonly ReactNode[]; children: ReactNode }) {
  const { head, error, reload } = useMyHead();
  if (!head) return <Loading error={error} onRetry={() => void reload()} />;
  return (
    <PersonPage title={title} head={head} current={current} reload={reload} right={right}>
      {children}
    </PersonPage>
  );
}
