import { type Href, Link } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, type StyleProp, StyleSheet, type TextStyle } from "react-native";

import { type Palette, type TextVariant, useTheme, useType, useWide } from "@/theme";

import { AppText } from "./app-text";

interface Props {
  href: Href;
  children: ReactNode;
  variant?: TextVariant;
  color?: keyof Palette;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  accessibilityLabel?: string;
}

/** Link azul de texto. Na web é um `<a>` de verdade; o sublinhado ao passar o mouse vem de public/index.html. */
export function TextLink({ href, children, variant = "body", color = "accentText", style, ...rest }: Props) {
  const { colors } = useTheme();
  const type = useType();
  return (
    <Link href={href} style={[type[variant], { color: colors[color] }, style]} {...rest}>
      {children}
    </Link>
  );
}

/** Texto azul que faz uma ação na própria página (responder, apagar). `inline`: centrado na linha, ao lado de botões. */
export function TextAction({ label, onPress, variant = "body", color = "accentText", style, inline }: { label: string; onPress: () => void; inline?: boolean } & Pick<Props, "variant" | "color" | "style">) {
  const wide = useWide();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={10} style={[inline ? styles.inline : styles.action, !wide && styles.touch]}>
      {/* Na web o Pressable avisa quando o mouse está em cima: o sublinhado é o mesmo dos links. */}
      {(state) => (
        <AppText variant={variant} color={color} style={[style, (state as { hovered?: boolean }).hovered && styles.hover]}>
          {label}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({ action: { alignSelf: "flex-start" }, inline: { alignSelf: "center" }, touch: { minHeight: 36, minWidth: 28, justifyContent: "center" }, hover: { textDecorationLine: "underline" } });
