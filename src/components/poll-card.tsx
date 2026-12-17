import { Pressable, StyleSheet, View } from "react-native";

import { type Poll, pollPercents } from "@/domain/community";
import { eventLabel } from "@/domain/when";
import { HIT, space, useTheme, useWide } from "@/theme";

import { AppText } from "./app-text";
import { TextAction } from "./text-link";

interface Props {
  poll: Poll;
  /** Só membros votam; para os outros, as barras aparecem sem toque. */
  canVote: boolean;
  onVote: (option: number) => void;
  /** Quem criou e os moderadores apagam. */
  onDelete?: () => void;
}

/** Enquete: cada opção é uma barra com o percentual. Tocar vota; tocar em outra muda o voto. */
export function PollCard({ poll, canVote, onVote, onDelete }: Props) {
  const { colors } = useTheme();
  const wide = useWide();
  const percents = pollPercents(poll.options);
  const total = poll.options.reduce((sum, o) => sum + o.votes, 0);
  const open = canVote && !poll.closed;
  return (
    <View style={[styles.poll, { borderColor: colors.separator }]}>
      <AppText variant="headline">{poll.question}</AppText>
      {poll.options.map((o, i) => {
        const on = poll.myVote === o.id;
        return (
          <Pressable
            key={o.id}
            disabled={!open}
            onPress={() => onVote(o.id)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on, disabled: !open }}
            aria-checked={on}
            accessibilityLabel={`${o.label}: ${percents[i]}%, ${o.votes} ${o.votes === 1 ? "voto" : "votos"}`}
            style={[styles.option, { minHeight: wide ? 24 : HIT - 6, backgroundColor: colors.fill, borderColor: on ? colors.accent : colors.separator }]}>
            <View style={[styles.bar, { width: `${percents[i]}%`, backgroundColor: on ? "#A9C8EC" : colors.zebra }]} />
            <AppText variant="body" style={[styles.label, on && styles.bold]}>
              {o.label}
            </AppText>
            <AppText variant="footnote" color="secondaryLabel">{`${percents[i]}% (${o.votes})`}</AppText>
          </Pressable>
        );
      })}
      <View style={styles.foot}>
        <AppText variant="footnote" color="secondaryLabel">
          {`${total} ${total === 1 ? "voto" : "votos"}${poll.closed ? " · encerrada" : poll.closesAt ? ` · até ${eventLabel(poll.closesAt)}` : ""}${!canVote ? " · participe para votar" : ""}`}
        </AppText>
        {onDelete && <TextAction label="apagar" variant="footnote" onPress={onDelete} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  poll: { gap: space.xs, paddingVertical: space.md, borderTopWidth: 1 },
  option: { flexDirection: "row", alignItems: "center", gap: space.sm, paddingHorizontal: space.sm, borderWidth: 1, overflow: "hidden" },
  bar: { position: "absolute", left: 0, top: 0, bottom: 0 },
  label: { flex: 1 },
  bold: { fontWeight: "700" },
  foot: { flexDirection: "row", flexWrap: "wrap", gap: space.lg, justifyContent: "space-between" },
});
