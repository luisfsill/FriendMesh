import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { space, useTheme, useWide } from "@/theme";

import { AppText } from "./app-text";

/** Linhas listradas "rótulo: valor", como as do perfil. No celular o rótulo fica em cima. */
export function FieldRows({ rows }: { rows: readonly { key: string; label: string; value: ReactNode }[] }) {
  const { colors } = useTheme();
  const wide = useWide();
  return (
    <View>
      {rows.map((row, i) => (
        <View key={row.key} style={[wide ? styles.row : styles.stack, { backgroundColor: i % 2 ? colors.fill : colors.zebra }]}>
          <AppText variant={wide ? "body" : "footnote"} color="secondaryLabel" align={wide ? "right" : "left"} style={wide && styles.label}>
            {row.label}
          </AppText>
          <View style={styles.value}>{typeof row.value === "string" ? <AppText variant="body" selectable>{row.value}</AppText> : row.value}</View>
        </View>
      ))}
    </View>
  );
}

/** Uma linha de lista com fundo alternado. */
export function Stripe({ index, children }: { index: number; children: ReactNode }) {
  const { colors } = useTheme();
  return <View style={[styles.stripe, { backgroundColor: index % 2 ? colors.zebra : colors.fill }]}>{children}</View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: space.md, paddingVertical: 3, paddingHorizontal: space.sm },
  stack: { paddingVertical: space.sm, paddingHorizontal: space.md, gap: 1 },
  label: { width: 128 },
  value: { flex: 1, minWidth: 0 },
  stripe: { flexDirection: "row", alignItems: "flex-start", gap: space.md, padding: space.sm },
});
