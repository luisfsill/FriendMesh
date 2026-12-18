import Svg, { Circle, Path } from "react-native-svg";

import { useTheme } from "@/theme";

const RATIO = 362 / 85;

/** A palavra "kutuko": letras próprias, geométricas, traço grosso de largura única e pontas retas. O mesmo desenho está em public/index.html. */
export function Logo({ height = 24 }: { height?: number }) {
  const { colors } = useTheme();
  return (
    <Svg width={height * RATIO} height={height} viewBox="0 -4 362 85" fill="none" stroke={colors.pink} strokeWidth={16} accessibilityLabel="Kutuko">
      <Path d="M8 0V77M74 23V50a19 19 0 0 0 38 0M112 23V77M147 6V56a13 13 0 0 0 13 13h6M128 31H168M184 23V50a19 19 0 0 0 38 0M222 23V77M246 0V77" />
      <Circle cx={331} cy={50} r={19} />
      <Path d="M16 44 36 23H57L34 48 58 77H37L16 52ZM254 44 274 23H295L272 48 296 77H275L254 52Z" fill={colors.pink} stroke="none" />
    </Svg>
  );
}
