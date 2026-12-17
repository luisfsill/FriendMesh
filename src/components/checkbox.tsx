import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { HIT, space, useTheme, useWide } from "@/theme";

import { AppText } from "./app-text";
import { Icon } from "./icon";

interface Props {
  checked: boolean;
  onToggle: () => void;
  /** Lido pelo leitor de tela; aparece ao lado quando não há `children`. */
  label: string;
  /** Texto com links, no lugar do rótulo. */
  children?: ReactNode;
  /** Só a caixa: o rótulo fica para leitores de tela. */
  bare?: boolean;
  /** Bolinha em vez de quadrado: uma escolha entre várias. */
  round?: boolean;
}

/** Caixa de marcar. */
export function Checkbox({ checked, onToggle, label, children, bare, round }: Props) {
  const { colors } = useTheme();
  const wide = useWide();
  const tap = { minHeight: wide ? 24 : bare ? 32 : HIT, minWidth: wide || !bare ? undefined : 32 };
  const box = (
    <View style={[styles.box, round && styles.round, { borderColor: checked ? colors.accent : colors.switchOff, backgroundColor: checked ? colors.accent : colors.surface }]}>
      {checked && (round ? <View style={styles.dot} /> : <Icon ios="checkmark" android="check" size={12} color={colors.onAccent} />)}
    </View>
  );
  return (
    <View style={styles.row}>
      <Pressable accessibilityRole={round ? "radio" : "checkbox"} accessibilityState={{ checked }} aria-checked={checked} accessibilityLabel={label} onPress={onToggle} hitSlop={12} style={[styles.press, tap]}>
        {box}
        {!children && !bare && <AppText variant="body">{label}</AppText>}
      </Pressable>
      {children && <View style={styles.grow}>{children}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.sm },
  press: { flexDirection: "row", alignItems: "center", gap: space.sm, flexShrink: 1 },
  grow: { flex: 1 },
  box: { width: 16, height: 16, borderWidth: 1.5, borderRadius: 3, alignItems: "center", justifyContent: "center" },
  round: { borderRadius: 8 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#FFFFFF" },
});
