import { View } from "react-native";
import { SvgXml } from "react-native-svg";

import { PIX_ICONS, type PixIconName } from "./pix-icons";

/** Ícone colorido de 16 px. Decorativo: o texto ao lado diz o que é. */
export function PixIcon({ name, size = 16 }: { name: PixIconName; size?: number }) {
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden style={{ width: size, height: size }}>
      <SvgXml xml={PIX_ICONS[name]} width={size} height={size} />
    </View>
  );
}
