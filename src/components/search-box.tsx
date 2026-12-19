import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";

import { HIT, radius, space, useInputType, useTheme } from "@/theme";

import { LineIcon } from "./line-icon";

/** A busca com a lupa ao lado. `full`: na página de pesquisa do celular, na largura toda; sem isso, pequena na barra azul. */
export function SearchBox({ full, initial = "" }: { full?: boolean; initial?: string }) {
  const { colors } = useTheme();
  const type = useInputType();
  const [q, setQ] = useState(initial);
  const go = () => {
    if (q.trim() !== "") router.push({ pathname: "/busca", params: { q: q.trim() } });
  };
  return (
    <View style={[styles.row, full && styles.fullRow]}>
      <TextInput
        value={q}
        onChangeText={setQ}
        onSubmitEditing={go}
        autoFocus={full && initial === ""}
        placeholder={full ? "pessoas, comunidades e tópicos" : "pesquisar"}
        placeholderTextColor={colors.secondaryLabel}
        accessibilityLabel="Pesquisar pessoas, comunidades e tópicos"
        returnKeyType="search"
        inputMode="search"
        style={[type, styles.field, full && styles.fullField, { color: colors.label, backgroundColor: colors.surface, borderColor: full ? colors.edge : colors.barEdge }]}
      />
      <Pressable accessibilityRole="button" accessibilityLabel="Pesquisar" onPress={go} hitSlop={8} style={({ pressed }) => [full ? [styles.fullGlass, { backgroundColor: colors.accent }] : styles.glass, { opacity: pressed ? 0.6 : 1 }]}>
        <LineIcon name="pesquisar" size={full ? 20 : 16} color={colors.onAccent} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 4, flexShrink: 1 },
  fullRow: { gap: space.sm },
  glass: { padding: 2 },
  fullGlass: { width: HIT, height: HIT, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  field: { width: 150, minWidth: 0, flexShrink: 1, minHeight: 24, borderWidth: 1, borderRadius: radius.sm, paddingHorizontal: space.sm, paddingVertical: 3 },
  fullField: { flexGrow: 1, minHeight: HIT },
});
