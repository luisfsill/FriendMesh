import { Linking } from "react-native";

import { parseRich, RICH_COLORS, type RichStyle } from "@/domain/rich-text";
import { useTheme } from "@/theme";

import { AppText } from "./app-text";

/** Texto com a marcação dos recados. Links abrem em outra aba e só aceitam http e https (src/domain/rich-text.ts). */
export function RichView({ text }: { text: string }) {
  const { colors } = useTheme();
  const look = (s: RichStyle) => ({
    fontWeight: s.bold ? ("700" as const) : undefined,
    fontStyle: s.italic ? ("italic" as const) : undefined,
    textDecorationLine: s.underline || s.href ? ("underline" as const) : undefined,
    color: s.href ? colors.accentText : s.color ? RICH_COLORS[s.color as keyof typeof RICH_COLORS] : colors.label,
  });
  return (
    <AppText variant="body" selectable>
      {parseRich(text).map((node, i) => {
        const { href } = node.style;
        return (
          <AppText key={i} variant="body" style={look(node.style)} {...(href ? { accessibilityRole: "link" as const, onPress: () => void Linking.openURL(href) } : null)}>
            {node.text}
          </AppText>
        );
      })}
    </AppText>
  );
}
