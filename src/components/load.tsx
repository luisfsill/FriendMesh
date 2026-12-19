import type { ComponentProps, ReactNode } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { space, useTheme } from "@/theme";

import { AppText } from "./app-text";
import { Card } from "./card";
import { Page } from "./page";
import { SmallButton } from "./small-button";

/** Enquanto a página não chega: um giro; se falhou, a mensagem e "tentar de novo". */
export function Loading(props: ComponentProps<typeof LoadingCard>) {
  return (
    <Page>
      <LoadingCard {...props} />
    </Page>
  );
}

/** O mesmo, só o cartão, para dentro de uma página. */
export function LoadingCard({ error, onRetry }: { error: string | null; onRetry: () => void }) {
  const { colors } = useTheme();
  return (
    <Card main style={styles.card}>
      {error ? (
        <>
          <AppText variant="body" accessibilityLiveRegion="polite">
            {error}
          </AppText>
          <SmallButton label="tentar de novo" onPress={onRetry} />
        </>
      ) : (
        <View accessibilityLabel="Carregando" accessibilityRole="progressbar">
          <ActivityIndicator color={colors.accent} />
        </View>
      )}
    </Card>
  );
}

/** Aviso amarelo no alto de um cartão: pedidos, depoimentos a aprovar, aniversários. */
export function Notice({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return <View style={[styles.notice, { backgroundColor: colors.warmSoft }]}>{children}</View>;
}

/** Mensagem de erro de uma ação, anunciada por leitores de tela. */
export function ErrorLine({ text }: { text: string | null }) {
  return text ? (
    <AppText variant="footnote" color="danger" accessibilityLiveRegion="polite">
      {text}
    </AppText>
  ) : null;
}

/** "Nada por aqui." em cinza. */
export function Empty({ children }: { children: string }) {
  return (
    <AppText variant="body" color="secondaryLabel" style={styles.empty}>
      {children}
    </AppText>
  );
}

const styles = StyleSheet.create({
  card: { minHeight: 120, justifyContent: "center", gap: space.md },
  notice: { padding: space.sm, gap: 2, borderWidth: 1, borderColor: "#E8D48A" },
  empty: { paddingVertical: space.sm },
});
