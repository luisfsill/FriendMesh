import { StyleSheet, View } from "react-native";

import type { Author, TopicRow as Topic } from "@/domain/community";
import { whenLabel } from "@/domain/when";

import { AppText } from "./app-text";
import { Avatar } from "./avatar";
import { PixIcon } from "./pix-icon";
import { Stripe } from "./rows";
import { TextLink } from "./text-link";

/** Nome de quem escreveu quando não há pessoa para mostrar. */
export const authorName = (a: Author): string => (a.anonymous ? `anônimo${a.mine ? " (você)" : ""}` : (a.person?.name ?? "conta excluída"));

/** Um tópico na lista do fórum. */
export function TopicRow({ topic: t, index }: { topic: Topic; index: number }) {
  return (
    <Stripe index={index}>
      {t.anonymous ? (
        <View style={styles.anon}>
          <PixIcon name="anonimo" size={24} />
        </View>
      ) : (
        <Avatar url={t.person?.avatarUrl ?? null} size={32} />
      )}
      <View style={styles.main}>
        <View style={styles.title}>
          {t.pinned && <PixIcon name="fixado" />}
          {t.locked && <PixIcon name="trancado" />}
          <TextLink href={`/topico/${t.id}`} variant="headline" accessibilityLabel={`${t.title}${t.pinned ? ", fixado" : ""}${t.locked ? ", trancado" : ""}`}>
            {t.title}
          </TextLink>
        </View>
        <AppText variant="footnote" color="secondaryLabel">
          {`${t.replies} ${t.replies === 1 ? "resposta" : "respostas"} · por ${authorName(t)} · última mensagem ${whenLabel(t.lastAt, new Date())}`}
        </AppText>
      </View>
    </Stripe>
  );
}

const styles = StyleSheet.create({
  anon: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  main: { flex: 1, minWidth: 0, gap: 1 },
  title: { flexDirection: "row", alignItems: "center", gap: 5, flexWrap: "wrap" },
});
