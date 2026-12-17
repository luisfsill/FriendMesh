import { useState } from "react";
import { Pressable, StyleSheet, TextInput, type TextInputProps, View } from "react-native";

import { HIT, radius, space, useInputType, useTheme, useWide } from "@/theme";

import { AppText } from "./app-text";
import { Icon } from "./icon";

interface Props extends Pick<TextInputProps, "autoComplete" | "autoCapitalize" | "keyboardType" | "textContentType" | "onSubmitEditing" | "returnKeyType" | "placeholder" | "inputMode" | "maxLength"> {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  /** Senha, com botão de mostrar. */
  secure?: boolean;
  error?: string;
}

/** Campo das telas de conta: nome em cima, erro embaixo. */
export function AuthField({ label, value, onChangeText, secure, error, ...input }: Props) {
  const { colors } = useTheme();
  const type = useInputType();
  const wide = useWide();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  const height = { minHeight: wide ? 30 : HIT };
  return (
    <View style={styles.root}>
      <AppText variant="footnote" color="secondaryLabel">
        {label}
      </AppText>
      <View style={[styles.box, { backgroundColor: colors.surface, borderColor: error ? colors.danger : focused ? colors.accent : colors.edge }]}>
        <TextInput
          autoCapitalize="none"
          {...input}
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          secureTextEntry={secure && hidden}
          autoCorrect={false}
          placeholderTextColor={colors.secondaryLabel}
          style={[type, styles.input, height, { color: colors.label }]}
        />
        {secure && (
          <Pressable accessibilityRole="button" accessibilityLabel={hidden ? "Mostrar senha" : "Ocultar senha"} onPress={() => setHidden((h) => !h)} hitSlop={6} style={[styles.eye, height]}>
            <Icon ios={hidden ? "eye" : "eye.slash"} android={hidden ? "visibility" : "visibility_off"} size={18} color={colors.secondaryLabel} />
          </Pressable>
        )}
      </View>
      {error ? (
        <AppText variant="footnote" color="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: space.xs },
  box: { flexDirection: "row", borderWidth: 1, borderRadius: radius.sm },
  input: { flex: 1, minWidth: 0, paddingHorizontal: space.sm, paddingVertical: 4 },
  eye: { width: 38, alignItems: "center", justifyContent: "center" },
});
