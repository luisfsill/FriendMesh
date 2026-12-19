import { type Href, Link } from "expo-router";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { space, useWide } from "@/theme";

import { AppText } from "./app-text";
import { PixIcon } from "./pix-icon";
import type { PixIconName } from "./pix-icons";

/** No celular os números ficam em quatro colunas iguais; na tela larga, um ao lado do outro. */
export const useStatSlot = () => (useWide() ? undefined : styles.slot);

/** Um número do cabeçalho: nome pequeno em cima, ícone e total embaixo. */
export function Stat({ label, icon, value, href }: { label: string; icon: PixIconName; value: number; href: Href }) {
  const slot = useStatSlot();
  return (
    <Link href={href} style={slot} accessibilityLabel={`${label}: ${value}`}>
      <View>
        <AppText variant="caption" color="secondaryLabel">
          {label}
        </AppText>
        <View style={styles.row}>
          <PixIcon name={icon} />
          <AppText variant="body">{value.toLocaleString("pt-BR")}</AppText>
        </View>
      </View>
    </Link>
  );
}

export function StatLine({ children }: { children: ReactNode }) {
  const wide = useWide();
  return <View style={[styles.line, !wide && styles.phone]}>{children}</View>;
}

const styles = StyleSheet.create({
  line: { flexDirection: "row", flexWrap: "wrap", columnGap: space.lg, rowGap: space.sm },
  phone: { columnGap: 0 },
  slot: { width: "25%" },
  row: { flexDirection: "row", alignItems: "center", gap: 4 },
});
