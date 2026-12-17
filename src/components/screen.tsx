import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { space } from "@/theme";

import { AppText } from "./app-text";
import { Card } from "./card";
import { Page } from "./page";
import { TextAction } from "./text-link";

interface Props {
  title?: string;
  subtitle?: string;
  children: ReactNode;
  /** Botões no fim da página. */
  footer?: ReactNode;
  /** À direita do título. */
  accessory?: ReactNode;
  /** "‹ Voltar" acima do título. */
  back?: { label: string; onPress: () => void };
  left?: ReactNode;
}

/** Página simples: um cartão principal com título. Usada por configurações, administração, planos e textos legais. */
export function Screen({ title, subtitle, children, footer, accessory, back, left }: Props) {
  return (
    <Page title={title} left={left}>
      <Card main style={styles.card}>
        {back && <TextAction label={`‹ ${back.label}`} variant="footnote" onPress={back.onPress} />}
        {(title || accessory) && (
          <View style={styles.head}>
            <View style={styles.grow}>
              {title && (
                <AppText variant="largeTitle" accessibilityRole="header" aria-level={1}>
                  {title}
                </AppText>
              )}
              {subtitle && (
                <AppText variant="footnote" color="secondaryLabel">
                  {subtitle}
                </AppText>
              )}
            </View>
            {accessory}
          </View>
        )}
        {children}
        {footer}
      </Card>
    </Page>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.lg },
  head: { flexDirection: "row", alignItems: "flex-start", gap: space.md, paddingRight: space.xl },
  grow: { flex: 1, gap: 2 },
});
