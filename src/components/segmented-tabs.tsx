import { Pressable, StyleSheet, View } from "react-native";

import { HIT, radius, space, useTheme, useWide } from "@/theme";

import { AppText } from "./app-text";

interface Props<T extends string> {
  /** `dot` põe uma bolinha rosa depois do texto: há novidade naquela aba. */
  options: readonly { value: T; label: string; dot?: boolean }[];
  value: T;
  onChange: (value: T) => void;
}

/** Abas azuis em cima de uma linha, como as de "social, profissional, pessoal". */
export function SegmentedTabs<T extends string>({ options, value, onChange }: Props<T>) {
  const { colors } = useTheme();
  const wide = useWide();
  return (
    <View accessibilityRole="tablist" style={[styles.bar, { borderColor: colors.accent }]}>
      {options.map((option) => {
        const on = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityLabel={option.dot ? `${option.label}, novidades` : option.label}
            accessibilityState={{ selected: on }}
            aria-selected={on}
            onPress={() => !on && onChange(option.value)}
            style={[styles.tab, wide ? styles.wide : styles.phone, { backgroundColor: on ? colors.accent : colors.zebra }]}>
            <AppText variant="footnote" style={[styles.label, { color: on ? colors.onAccent : colors.accentText }]}>
              {option.label}
            </AppText>
            {option.dot && <View style={[styles.dot, { backgroundColor: on ? colors.onAccent : colors.pink }]} />}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", flexWrap: "wrap", gap: 3, borderBottomWidth: 2 },
  tab: { flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  wide: { minHeight: 24, paddingHorizontal: space.md },
  phone: { minHeight: HIT - 4, paddingHorizontal: space.md },
  dot: { width: 7, height: 7, borderRadius: 4 },
  label: { fontWeight: "700" },
});
