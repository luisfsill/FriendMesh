import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { HIT, radius, space, useTheme } from "@/theme";

import { AppText } from "./app-text";

export interface SelectProps<T extends string> {
  /** Nome do campo, para leitores de tela. */
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}

/** Campo de escolher uma opção. Nos apps abre uma lista numa janela; na web é o `<select>` do navegador (select.web.tsx). */
export function Select<T extends string>({ label, value, options, onChange }: SelectProps<T>) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const now = options.find((o) => o.value === value)?.label ?? "";
  const close = () => setOpen(false);
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${now}. Trocar`} onPress={() => setOpen(true)} style={[styles.box, { backgroundColor: colors.surface, borderColor: colors.edge }]}>
        <AppText numberOfLines={1} color={value ? "label" : "secondaryLabel"} style={styles.grow}>
          {now}
        </AppText>
        <AppText color="accentText">▾</AppText>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
        <View style={styles.root}>
          <Pressable style={[StyleSheet.absoluteFill, styles.dim]} onPress={close} accessibilityLabel="Fechar" />
          <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[styles.list, { backgroundColor: colors.surface }]}>
            <ScrollView>
              {options.map((o) => (
                <Pressable
                  key={o.value}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: o.value === value }}
                  onPress={() => {
                    close();
                    onChange(o.value);
                  }}
                  style={[styles.option, { backgroundColor: o.value === value ? colors.zebra : colors.surface, borderColor: colors.separator }]}>
                  <AppText style={o.value === value && styles.bold}>{o.label}</AppText>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  box: { minHeight: HIT, flexDirection: "row", alignItems: "center", gap: space.xs, borderWidth: 1, borderRadius: radius.sm, paddingHorizontal: space.sm },
  grow: { flex: 1 },
  root: { flex: 1, alignItems: "center", justifyContent: "center", padding: space.xl },
  dim: { backgroundColor: "rgba(20,45,85,0.45)" },
  list: { width: "100%", maxWidth: 380, maxHeight: "80%", borderRadius: radius.lg, overflow: "hidden" },
  option: { minHeight: HIT, justifyContent: "center", paddingHorizontal: space.lg, borderBottomWidth: 1 },
  bold: { fontWeight: "700" },
});
