import type { Href } from "expo-router";
import { View } from "react-native";

import type { Testimonial } from "@/domain/pages";
import { askReport } from "@/state/use-report";
import { confirm } from "@/state/use-sign-out";

import { AppText } from "./app-text";
import { Card } from "./card";
import { ErrorLine } from "./load";
import { PostRow } from "./post-row";
import { SmallButton } from "./small-button";
import { TextAction } from "./text-link";

interface Props {
  items: readonly Testimonial[];
  busy: boolean;
  error?: string | null;
  onAnswer: (id: number, accept: boolean) => void;
  /** Mostra só os primeiros, com um "ver todos" se houver mais. */
  first?: { count: number; all: Href };
}

/** Depoimentos que esperam a minha aprovação. Sem nenhum, não aparece nada. */
export function PendingTestimonials({ items, busy, error = null, onAnswer, first }: Props) {
  if (items.length === 0) return null;
  const shown = first ? items.slice(0, first.count) : items;
  return (
    <Card title="depoimentos esperando a sua aprovação" count={items.length} more={first && items.length > shown.length ? { label: "ver todos", href: first.all } : undefined}>
      <AppText variant="footnote" color="secondaryLabel">
        Só você lê estes depoimentos até aceitar.
      </AppText>
      <ErrorLine text={error} />
      <View>
        {shown.map((t, i) => (
          <PostRow
            key={t.id}
            index={i}
            author={t.author}
            body={t.body}
            imageUrl={t.imageUrl}
            createdAt={t.createdAt}
            actions={
              <>
                <SmallButton label="aceitar" strong compact disabled={busy} onPress={() => onAnswer(t.id, true)} />
                <SmallButton label="recusar" compact disabled={busy} onPress={() => confirm("Recusar o depoimento?", `${t.author.name} não fica sabendo. O texto é apagado.`, "Recusar", () => onAnswer(t.id, false))} />
                <TextAction label="denunciar" variant="footnote" color="secondaryLabel" onPress={() => askReport("testimonial", t.id, "este depoimento")} />
              </>
            }
          />
        ))}
      </View>
    </Card>
  );
}
