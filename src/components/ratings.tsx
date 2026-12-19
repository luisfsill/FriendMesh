import { Pressable, StyleSheet, View } from "react-native";

import type { RatingKey, Ratings } from "@/domain/pages";
import { HIT, space, useTheme, useWide } from "@/theme";

import { AppText } from "./app-text";
import { PixIcon } from "./pix-icon";
import type { PixIconName } from "./pix-icons";
import { useStatSlot } from "./stat-line";

const KINDS: readonly { key: RatingKey; label: string; full: PixIconName; empty: PixIconName }[] = [
  { key: "trusty", label: "confiável", full: "confiavel", empty: "confiavel_vazio" },
  { key: "cool", label: "legal", full: "legal", empty: "legal_vazio" },
  { key: "sexy", label: "sexy", full: "sexy", empty: "sexy_vazio" },
];

/** Três ícones preenchidos até `percent`: 50% é um e meio. */
function Meter({ percent, full, empty, size }: { percent: number; full: PixIconName; empty: PixIconName; size: number }) {
  return (
    <View style={styles.icons}>
      {[0, 1, 2].map((i) => {
        const part = Math.min(1, Math.max(0, (percent * 3) / 100 - i));
        return (
          <View key={i} style={{ width: size, height: size }}>
            <PixIcon name={empty} size={size} />
            <View style={[styles.fill, { width: size * part, height: size }]}>
              <PixIcon name={full} size={size} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** Médias de confiável, legal e sexy. Sem voto, os ícones ficam apagados. */
export function RatingsRow({ ratings }: { ratings: Ratings }) {
  const slot = useStatSlot();
  return (
    <>
      {KINDS.map((k) => {
        const percent = ratings[k.key];
        return (
          <View key={k.key} style={slot} accessible accessibilityLabel={percent === null ? `${k.label}: sem votos` : `${k.label}: ${percent}%`}>
            <AppText variant="caption" color="secondaryLabel">
              {k.label}
            </AppText>
            <Meter percent={percent ?? 0} full={k.full} empty={k.empty} size={16} />
          </View>
        );
      })}
    </>
  );
}

interface VoteProps {
  vote: Record<RatingKey, number>;
  onVote: (vote: Record<RatingKey, number>) => void;
}

/** O voto de um amigo: toque no primeiro, segundo ou terceiro ícone; tocar de novo no mesmo tira. */
export function VoteRow({ vote, onVote }: VoteProps) {
  const { colors } = useTheme();
  const wide = useWide();
  return (
    <View style={styles.votes}>
      {KINDS.map((k) => (
        <View key={k.key} style={[styles.vote, { backgroundColor: colors.fill }]}>
          <AppText variant="footnote">{k.label}</AppText>
          <View style={styles.icons}>
            {[1, 2, 3].map((n) => (
              <Pressable
                key={n}
                accessibilityRole="button"
                accessibilityLabel={`${k.label}: ${n} de 3${vote[k.key] === n ? ", toque para tirar" : ""}`}
                accessibilityState={{ selected: vote[k.key] >= n }}
                onPress={() => onVote({ ...vote, [k.key]: vote[k.key] === n ? 0 : n })}
                style={{ minWidth: wide ? 22 : HIT - 10, minHeight: wide ? 22 : HIT - 4, alignItems: "center", justifyContent: "center" }}>
                <PixIcon name={vote[k.key] >= n ? k.full : k.empty} size={wide ? 16 : 22} />
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  icons: { flexDirection: "row", gap: 2 },
  fill: { position: "absolute", left: 0, top: 0, overflow: "hidden" },
  votes: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  vote: { flexDirection: "row", alignItems: "center", gap: space.sm, paddingHorizontal: space.sm, minHeight: 26 },
});
