import { View } from "react-native";
import Svg, { Path } from "react-native-svg";

// Traços próprios, de uma cor só, para a barra do celular: os ícones coloridos de 16 px somem sobre o azul.
const PATHS = {
  inicio: "M3 11l9-8 9 8M5.5 9.5V21h4.5v-6h4v6h4.5V9.5",
  scraps: "M5 3h14v18H5zM8.5 8h7M8.5 12h7M8.5 16h4",
  amigos: "M9 4.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7M2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M15.5 4.800a3.5 3.5 0 0 1 0 6.400M18 14.5c2.200.8 3.5 2.700 3.5 5.5",
  comunidades: "M2 21h20M3.5 21V10h7M10.5 21V3h10v18M6.5 14h1M6.5 17.5h1M14 7.5h3M14 12h3M14 16.5h3",
  pesquisar: "M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M15.5 15.5L21 21",
  mensagens: "M3 5.5h18v13H3zM3.5 6.5l8.5 7 8.5-7",
  fechar: "M5 5l14 14M19 5L5 19",
} as const;

export type LineIconName = keyof typeof PATHS;

/** Ícone de traço. Decorativo: quem usa dá o nome ao link. */
export function LineIcon({ name, color, size = 22 }: { name: LineIconName; color: string; size?: number }) {
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d={PATHS[name]} stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </Svg>
    </View>
  );
}
