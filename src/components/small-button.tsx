import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { HIT, radius, space, useTheme, useWide } from "@/theme";

import { AppText } from "./app-text";

interface Props {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  /** Azul: a ação principal do formulário. */
  strong?: boolean;
  danger?: boolean;
  /** No celular, desenho mais baixo, para listas com vários botões. A área de toque continua com 40 px. */
  compact?: boolean;
}

/** Botão baixo e cinza-claro da época. No celular a área de toque tem 44 px. */
export function SmallButton({ label, onPress, disabled, loading, strong, danger, compact }: Props) {
  const { colors } = useTheme();
  const wide = useWide();
  const look = strong
    ? { backgroundColor: colors.accent, borderColor: colors.barEdge }
    : { backgroundColor: "#F7F9FC", borderColor: colors.edge };
  const touch = {
    accessibilityRole: "button",
    accessibilityLabel: label,
    accessibilityState: { disabled: !!disabled, busy: !!loading },
    disabled: disabled || loading,
    onPress,
  } as const;
  const opacity = (pressed: boolean) => ({ opacity: disabled ? 0.5 : pressed ? 0.7 : 1 });
  const content = loading ? (
    <ActivityIndicator size="small" color={strong ? colors.onAccent : colors.accent} />
  ) : (
    <AppText variant="footnote" numberOfLines={1} style={[styles.label, { color: strong ? colors.onAccent : danger ? colors.danger : colors.label }]}>
      {label}
    </AppText>
  );
  if (compact && !wide) {
    return (
      <Pressable {...touch} style={styles.touch}>
        {({ pressed }) => <View style={[styles.button, styles.compact, look, opacity(pressed)]}>{content}</View>}
      </Pressable>
    );
  }
  return (
    <Pressable {...touch} hitSlop={wide ? 4 : 2} style={({ pressed }) => [styles.button, wide ? styles.wide : styles.phone, look, opacity(pressed)]}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { borderWidth: 1, borderRadius: radius.md, alignItems: "center", justifyContent: "center", alignSelf: "flex-start" },
  wide: { minHeight: 24, paddingHorizontal: 10 },
  phone: { minHeight: HIT - 4, paddingHorizontal: 14 },
  compact: { minHeight: 28, paddingHorizontal: space.md },
  // A margem negativa devolve à lista o espaço que a área de toque tem a mais que o desenho.
  touch: { minHeight: HIT - 4, justifyContent: "center", marginVertical: -6 },
  label: { fontWeight: "700" },
});
