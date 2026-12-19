import type { ReactNode } from "react";
import { Platform, StyleSheet, View } from "react-native";

import { space, useTheme } from "@/theme";

import { AppText } from "./app-text";
import { TextLink } from "./text-link";

/** Barra em cima, página no meio, rodapé e, no celular, o menu de baixo. Na web o documento rola inteiro, com a barra de cima junto, como era. */
export function AppFrame({ bar, children, footer = true, bottom }: { bar: ReactNode; children: ReactNode; footer?: boolean; bottom?: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={[web ? styles.grow : styles.flex, { backgroundColor: colors.background }]}>
      {bar}
      <View style={web ? styles.grow : styles.flex}>{children}</View>
      {footer && (
        <View role="contentinfo" style={[styles.footer, { backgroundColor: colors.footer }]}>
          <AppText variant="footnote">Friend Mesh</AppText>
          <TextLink color="footerText" href="/legal/terms" variant="footnote">
            Termos de uso
          </TextLink>
          <TextLink color="footerText" href="/legal/privacy" variant="footnote">
            Privacidade
          </TextLink>
        </View>
      )}
      {bottom}
    </View>
  );
}

const web = Platform.OS === "web";

const styles = StyleSheet.create({
  flex: { flex: 1 },
  // Na web a altura é a do conteúdo (no mínimo a da janela): o rodapé fica depois da página, nunca por cima.
  grow: { flexGrow: 1, flexShrink: 0, flexBasis: "auto" },
  footer: { flexDirection: "row", flexWrap: "wrap", gap: space.lg, justifyContent: "center", padding: space.md },
});
