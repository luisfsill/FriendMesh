import { type Href, Link } from "expo-router";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { space } from "@/theme";

import { AppText } from "./app-text";
import { PixIcon } from "./pix-icon";
import type { PixIconName } from "./pix-icons";

/** Um número do cabeçalho: nome pequeno em cima, ícone e total embaixo. */
export function Stat({ label, icon, value, href }: { label: string; icon: PixIconName; value: number; href: Href }) {
  return (
    <Link href={href} accessibilityLabel={`${label}: ${value}`}>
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
  return <View style={styles.line}>{children}</View>;
}

const styles = StyleSheet.create({
  line: { flexDirection: "row", flexWrap: "wrap", columnGap: space.lg, rowGap: space.sm },
  row: { flexDirection: "row", alignItems: "center", gap: 4 },
});
