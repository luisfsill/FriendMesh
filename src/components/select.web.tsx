import { StyleSheet, View } from "react-native";

import { HIT, radius, space, useInputType, useTheme, useWide } from "@/theme";

import type { SelectProps } from "./select";

/** O `<select>` do navegador com o contorno do TextField: teclado, leitor de tela e o seletor do celular já vêm prontos. */
export function Select<T extends string>({ label, value, options, onChange }: SelectProps<T>) {
  const { colors } = useTheme();
  const { fontFamily, fontSize, lineHeight } = useInputType();
  const wide = useWide();
  return (
    <View>
      <select
        aria-label={label}
        value={value}
        // As opções são as de `options`: o valor escolhido é sempre um T.
        onChange={(e) => onChange(e.target.value as T)}
        style={{
          appearance: "none",
          boxSizing: "border-box",
          width: "100%",
          margin: 0,
          minHeight: wide ? 28 : HIT,
          padding: `4px ${space.xl + 4}px 4px ${space.sm}px`,
          border: `1px solid ${colors.edge}`,
          borderRadius: radius.sm,
          backgroundColor: colors.surface,
          color: value ? colors.label : colors.secondaryLabel,
          fontFamily,
          fontSize,
          lineHeight: `${lineHeight}px`,
          textOverflow: "ellipsis",
          cursor: "pointer",
        }}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <View aria-hidden style={[styles.arrow, { borderTopColor: colors.accentText }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  // Um triângulo feito de contorno: o "▾" da Verdana sai miúdo demais.
  arrow: { position: "absolute", right: space.md, top: "50%", marginTop: -2, width: 0, height: 0, borderLeftWidth: 4, borderRightWidth: 4, borderTopWidth: 5, borderLeftColor: "transparent", borderRightColor: "transparent", pointerEvents: "none" },
});
