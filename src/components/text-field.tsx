import { useState } from "react";
import { type StyleProp, StyleSheet, TextInput, type TextInputProps, View, type ViewStyle } from "react-native";

import { HIT, radius, space, useInputType, useTheme, useWide } from "@/theme";

import { AppText } from "./app-text";

interface Props
  extends Pick<
    TextInputProps,
    "value" | "onChangeText" | "placeholder" | "keyboardType" | "autoCapitalize" | "autoComplete" | "onSubmitEditing" | "editable" | "multiline" | "maxLength" | "returnKeyType" | "inputMode"
  > {
  label: string;
  /** Sem o texto em cima; o nome fica só para leitores de tela. */
  bare?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Campo de texto com contorno fino. */
export function TextField({ label, bare, style, ...input }: Props) {
  const { colors } = useTheme();
  const type = useInputType();
  const wide = useWide();
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.root, style]}>
      {!bare && (
        <AppText variant="footnote" color="secondaryLabel">
          {label}
        </AppText>
      )}
      <TextInput
        autoCorrect={false}
        {...input}
        accessibilityLabel={label}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholderTextColor={colors.secondaryLabel}
        style={[
          type,
          styles.input,
          { minHeight: wide ? 28 : HIT, color: colors.label, backgroundColor: colors.surface, borderColor: focused ? colors.accent : colors.edge },
          input.multiline && styles.multiline,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Em linha divide o espaço com os vizinhos; em coluna fica com a altura dele.
  root: { gap: space.xs, flexGrow: 1, flexShrink: 1, minWidth: 160 },
  input: { borderRadius: radius.sm, borderWidth: 1, paddingHorizontal: space.sm, paddingVertical: 4 },
  multiline: { minHeight: 84, paddingVertical: space.sm, textAlignVertical: "top" },
});
