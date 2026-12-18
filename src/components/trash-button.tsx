import { Pressable, type PressableStateCallbackType } from "react-native";
import Svg, { Path } from "react-native-svg";

import { radius, useTheme, useWide } from "@/theme";

/** Lixeira vermelha que apaga o item ao lado. Quem usa pergunta antes de apagar. */
export function TrashButton({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useTheme();
  const wide = useWide();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={(state: PressableStateCallbackType & { hovered?: boolean }) => ({
        padding: wide ? 3 : 8,
        borderRadius: radius.sm,
        opacity: state.pressed ? 0.6 : 1,
        backgroundColor: state.hovered ? "rgba(179, 38, 30, 0.1)" : "transparent",
      })}>
      <Svg width={16} height={16} viewBox="0 0 16 16">
        <Path
          d="M2.5 4h11M6 4V2.5h4V4M4 4l.7 9.3a1 1 0 0 0 1 .9h4.6a1 1 0 0 0 1-.9L12 4M6.6 6.5v5M9.4 6.5v5"
          fill="none"
          stroke={colors.danger}
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </Pressable>
  );
}
