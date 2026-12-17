import { Text, type TextProps } from "react-native";

import { type Palette, type TextVariant, useTheme, useType } from "@/theme";

interface Props extends TextProps {
  variant?: TextVariant;
  color?: keyof Palette;
  align?: "left" | "center" | "right";
}

export function AppText({ variant = "body", color = "label", align, style, ...rest }: Props) {
  const { colors } = useTheme();
  const type = useType();
  return <Text maxFontSizeMultiplier={variant === "largeTitle" || variant === "title1" ? 1.6 : 2} style={[type[variant], { color: colors[color], textAlign: align }, style]} {...rest} />;
}
