import { useEffect } from "react";
import { ActivityIndicator, Pressable, StyleSheet } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from "react-native-reanimated";

import { HIT, type Palette, radius, space, useTheme, useWide } from "@/theme";

import { AppText } from "./app-text";
import { Icon } from "./icon";

interface Props {
  label: string;
  onPress: () => void;
  variant?: "filled" | "tinted" | "plain";
  disabled?: boolean;
  accessibilityHint?: string;
  destructive?: boolean;
  /** Mostra um giro e ignora toques. */
  loading?: boolean;
  /** Some um para o botão tremer (um erro). */
  shake?: number;
  /** Antes do texto. */
  icon?: { ios: string; android: string };
  /** Baixo, para linhas de ações. */
  size?: "regular" | "small";
}

function looks(variant: NonNullable<Props["variant"]>, colors: Palette, destructive?: boolean) {
  if (variant === "filled") return { box: { backgroundColor: destructive ? colors.destructive : colors.accent, borderColor: destructive ? "#8F1C16" : colors.barEdge }, text: colors.onAccent };
  const text = destructive ? colors.danger : variant === "plain" ? colors.accentText : colors.label;
  return { box: variant === "plain" ? { borderColor: "transparent" } : { backgroundColor: "#F7F9FC", borderColor: colors.edge }, text };
}

/** Botão de ação: azul (principal), cinza-claro ou só o texto. */
export function PrimaryButton({ label, onPress, variant = "filled", disabled, accessibilityHint, destructive, loading, shake, icon, size = "regular" }: Props) {
  const { colors } = useTheme();
  const wide = useWide();
  const still = useReducedMotion();
  const shift = useSharedValue(0);
  const moved = useAnimatedStyle(() => ({ transform: [{ translateX: shift.get() }] }));
  useEffect(() => {
    if (!shake || still) return;
    const step = (x: number) => withTiming(x, { duration: 50 });
    shift.set(withSequence(step(-8), step(8), step(-5), step(5), step(0)));
  }, [shake, shift, still]);
  const { box, text } = looks(variant, colors, destructive);
  const low = size === "small";
  return (
    <Animated.View style={moved}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled: !!disabled, busy: !!loading }}
        disabled={disabled || loading}
        onPress={onPress}
        hitSlop={low ? 6 : 2}
        style={({ pressed }) => [styles.base, { minHeight: low ? 28 : wide ? 32 : HIT }, low && styles.low, box, { opacity: disabled ? 0.5 : pressed ? 0.75 : 1 }]}>
        {loading ? (
          <ActivityIndicator size="small" color={text} />
        ) : (
          <>
            {icon && <Icon ios={icon.ios} android={icon.android} size={low ? 14 : 18} color={text} />}
            <AppText variant={low ? "footnote" : "headline"} numberOfLines={low ? 1 : undefined} style={[styles.label, { color: text }]}>
              {label}
            </AppText>
          </>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: { flexDirection: "row", gap: space.sm, borderRadius: radius.md, borderWidth: 1, paddingHorizontal: space.lg, paddingVertical: 5, alignItems: "center", justifyContent: "center" },
  low: { paddingHorizontal: space.md, paddingVertical: 3 },
  label: { fontWeight: "700" },
});
