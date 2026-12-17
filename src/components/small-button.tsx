import { ActivityIndicator, Pressable, StyleSheet } from "react-native";

import { HIT, radius, useTheme, useWide } from "@/theme";

import { AppText } from "./app-text";

interface Props {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  /** Azul: a ação principal do formulário. */
  strong?: boolean;
  danger?: boolean;
}

/** Botão baixo e cinza-claro da época. No celular a área de toque tem 44 px. */
export function SmallButton({ label, onPress, disabled, loading, strong, danger }: Props) {
  const { colors } = useTheme();
  const wide = useWide();
  const look = strong
    ? { backgroundColor: colors.accent, borderColor: colors.barEdge }
    : { backgroundColor: "#F7F9FC", borderColor: colors.edge };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      disabled={disabled || loading}
      onPress={onPress}
      hitSlop={wide ? 4 : 2}
      style={({ pressed }) => [styles.button, wide ? styles.wide : styles.phone, look, { opacity: disabled ? 0.5 : pressed ? 0.7 : 1 }]}>
      {loading ? (
        <ActivityIndicator size="small" color={strong ? colors.onAccent : colors.accent} />
      ) : (
        <AppText variant="footnote" numberOfLines={1} style={[styles.label, { color: strong ? colors.onAccent : danger ? colors.danger : colors.label }]}>
          {label}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { borderWidth: 1, borderRadius: radius.md, alignItems: "center", justifyContent: "center", alignSelf: "flex-start" },
  wide: { minHeight: 24, paddingHorizontal: 10 },
  phone: { minHeight: HIT - 4, paddingHorizontal: 14 },
  label: { fontWeight: "700" },
});
