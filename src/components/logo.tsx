import Svg, { Circle, Path } from "react-native-svg";

import { useTheme } from "@/theme";

const RATIO = 342 / 85;

/** A palavra "kutuko": letras próprias, geométricas, traço de largura única e pontas retas. O mesmo desenho está em public/index.html. */
export function Logo({ height = 24 }: { height?: number }) {
  const { colors } = useTheme();
  return (
    <Svg width={height * RATIO} height={height} viewBox="0 -4 342 85" fill="none" stroke={colors.pink} strokeWidth={14} accessibilityLabel="Kutuko">
      <Path d="M7 0V77M108 23V77M68 23V50a20 20 0 0 0 40 0M135 6V56a14 14 0 0 0 14 14h6M124 30H153M211 23V77M171 23V50a20 20 0 0 0 40 0M234 0V77" />
      <Circle cx={315} cy={50} r={20} />
      <Path d="M14 45 33 23H50L29 47 52 77H35L14 50ZM241 45l19-22h17l-21 24 23 30h-17l-21-27Z" fill={colors.pink} stroke="none" />
    </Svg>
  );
}
