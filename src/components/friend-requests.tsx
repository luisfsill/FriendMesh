import type { Href } from "expo-router";
import { View } from "react-native";

import type { Person } from "@/domain/person";

import { Card } from "./card";
import { ErrorLine } from "./load";
import { PersonRow } from "./person-row";
import { SmallButton } from "./small-button";

interface Props {
  incoming: readonly Person[];
  /** Os que eu mandei e ainda esperam resposta. */
  outgoing?: readonly Person[];
  busy: boolean;
  error: string | null;
  onAnswer: (id: string, accept: boolean) => void;
  onCancel?: (id: string) => void;
  /** Mostra só os primeiros, com um "ver todos" se houver mais. */
  first?: { count: number; all: Href };
}

/** Pedidos de amizade, com aceitar e recusar. Sem pedido, não aparece nada. */
export function FriendRequests({ incoming, outgoing = [], busy, error, onAnswer, onCancel, first }: Props) {
  if (incoming.length + outgoing.length === 0) return null;
  const shown = first ? incoming.slice(0, first.count) : incoming;
  return (
    <Card title="pedidos de amizade" count={incoming.length} more={first && incoming.length > shown.length ? { label: "ver todos", href: first.all } : undefined}>
      <ErrorLine text={error} />
      <View>
        {shown.map((p, i) => (
          <PersonRow key={p.id} person={p} index={i} detail="quer ser seu amigo">
            <SmallButton label="aceitar" strong compact disabled={busy} onPress={() => onAnswer(p.id, true)} />
            <SmallButton label="recusar" compact disabled={busy} onPress={() => onAnswer(p.id, false)} />
          </PersonRow>
        ))}
        {outgoing.map((p, i) => (
          <PersonRow key={p.id} person={p} index={shown.length + i} detail="esperando resposta">
            <SmallButton label="cancelar pedido" compact disabled={busy} onPress={() => onCancel?.(p.id)} />
          </PersonRow>
        ))}
      </View>
    </Card>
  );
}
