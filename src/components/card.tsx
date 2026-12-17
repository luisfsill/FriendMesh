import type { Href } from "expo-router";
import type { ReactNode } from "react";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";

import { BIG_CORNER, cardShadow, radius, space, useTheme, useWide } from "@/theme";

import { AppText } from "./app-text";
import { TextLink } from "./text-link";

interface Props {
  children?: ReactNode;
  /** Título pequeno em negrito, com o total ao lado. */
  title?: string;
  count?: number;
  /** Link "ver todos" no rodapé do cartão. */
  more?: { label: string; href: Href };
  /** O cartão principal da página, com o canto superior direito bem redondo. */
  main?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Cartão branco. */
export function Card({ children, title, count, more, main, style }: Props) {
  const { colors } = useTheme();
  const wide = useWide();
  return (
    <View style={[styles.card, cardShadow, { backgroundColor: colors.surface }, wide ? styles.wide : styles.phone, main && styles.main, style]}>
      {title !== undefined && (
        <AppText variant="headline" accessibilityRole="header" aria-level={2}>
          {title}
          {count !== undefined && (
            <AppText variant="headline" color="accentText">
              {` (${count.toLocaleString("pt-BR")})`}
            </AppText>
          )}
        </AppText>
      )}
      {children}
      {more && (
        <TextLink href={more.href} variant="footnote" style={styles.more}>
          {more.label}
        </TextLink>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, gap: space.sm },
  wide: { padding: space.md },
  phone: { padding: space.lg },
  main: { borderTopRightRadius: BIG_CORNER, paddingTop: space.lg, paddingHorizontal: space.lg + 2 },
  more: { fontWeight: "700", textDecorationLine: "underline", paddingVertical: 4, alignSelf: "flex-start" },
});
