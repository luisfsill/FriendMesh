import type { ReactNode } from "react";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";

import { radius as radii, useTheme } from "@/theme";

/** Caixa das janelas sobre a página: branca, com a moldura azul da época. */
export function Glass({ children, style, radius = radii.lg }: { children?: ReactNode; style?: StyleProp<ViewStyle>; radius?: number }) {
  const { colors } = useTheme();
  return <View style={[styles.box, { borderRadius: radius, backgroundColor: colors.surface, borderColor: colors.barTop }, style]}>{children}</View>;
}

const styles = StyleSheet.create({ box: { borderWidth: 3, overflow: "hidden", boxShadow: "0 4px 18px rgba(20,45,85,0.35)" } });
