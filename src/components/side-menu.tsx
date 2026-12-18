import { type Href, Link } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { HIT, space, useTheme, useWide } from "@/theme";

import { AppText } from "./app-text";
import { PixIcon } from "./pix-icon";
import type { PixIconName } from "./pix-icons";

export interface MenuItem {
  label: string;
  icon: PixIconName;
  href?: Href;
  onPress?: () => void;
  /** Número rosa ao lado: novidades. */
  news?: number;
  /** Ponto vermelho: algo espera resposta. O texto é lido pelo leitor de tela. */
  alert?: string;
  /** Página atual. */
  on?: boolean;
}

/** Menu com ícones da coluna da esquerda. No celular vira uma faixa com quebra de linha. */
export function SideMenu({ items }: { items: readonly MenuItem[] }) {
  const { colors } = useTheme();
  const wide = useWide();
  return (
    <View role="navigation" aria-label="Menu da página" style={wide ? undefined : styles.grid}>
      {items.map((item) => {
        // O Link com asChild só aceita um estilo simples: nem lista nem função.
        const row = (
          <Pressable
            accessibilityRole={item.href ? undefined : "button"}
            onPress={item.href ? undefined : item.onPress}
            style={StyleSheet.flatten([styles.row, wide ? styles.wide : styles.phone, { backgroundColor: item.on ? colors.zebra : colors.fill }])}>
            {(state) => (
              <>
                <PixIcon name={item.icon} />
                {/* Os links já ganham o sublinhado de public/index.html; as ações são botões. */}
                <AppText variant={wide ? "body" : "footnote"} color="accentText" numberOfLines={1} style={[styles.label, item.on && styles.on, !item.href && (state as { hovered?: boolean }).hovered && styles.hover]}>
                  {item.label}
                </AppText>
                {item.alert && <View role="img" aria-label={item.alert} style={[styles.dot, { backgroundColor: colors.danger }]} />}
                {!!item.news && (
                  <AppText variant="footnote" color="pinkText" style={styles.on}>
                    {item.news}
                  </AppText>
                )}
              </>
            )}
          </Pressable>
        );
        return (
          <View key={item.label} style={wide ? undefined : styles.slot}>
            {item.href ? (
              <Link href={item.href} asChild>
                {row}
              </Link>
            ) : (
              row
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", margin: -2 },
  // Cada item tem a largura do seu nome e divide a sobra da linha: nada fica cortado.
  slot: { flexGrow: 1, padding: 2 },
  row: { flexDirection: "row", alignItems: "center", gap: 7 },
  wide: { minHeight: 25, paddingHorizontal: 6, borderBottomWidth: 1, borderColor: "#FFFFFF" },
  phone: { minHeight: HIT, paddingHorizontal: space.sm },
  label: { flexShrink: 1 },
  dot: { width: 9, height: 9, borderRadius: 5, marginLeft: -4, marginBottom: 9 },
  on: { fontWeight: "700" },
  hover: { textDecorationLine: "underline" },
});
