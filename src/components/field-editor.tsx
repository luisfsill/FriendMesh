import { Pressable, StyleSheet, View, type ViewStyle } from "react-native";

import { choicesFor, MAX_FIELD, type ProfileField, SENSITIVE, type Visibility } from "@/domain/profile-fields";
import { radius, space, useTheme, useWide } from "@/theme";

import { AppText } from "./app-text";
import { TextField } from "./text-field";

const AUDIENCE: readonly { value: Visibility; label: string }[] = [
  { value: "all", label: "todos" },
  { value: "friends", label: "amigos" },
  { value: "me", label: "só eu" },
];

/** Quem vê: todos, amigos ou só eu. */
export function AudiencePicker({ label, value, onChange }: { label: string; value: Visibility; onChange: (v: Visibility) => void }) {
  const { colors } = useTheme();
  const wide = useWide();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={`Quem vê ${label}`} style={styles.audience}>
      {AUDIENCE.map((a) => {
        const on = a.value === value;
        return (
          <Pressable
            key={a.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            aria-checked={on}
            accessibilityLabel={`${label}: ${a.label}`}
            onPress={() => onChange(a.value)}
            hitSlop={wide ? 2 : 8}
            style={[styles.option, { minHeight: wide ? 20 : 30, backgroundColor: on ? colors.accent : colors.surface, borderColor: on ? colors.accent : colors.edge }]}>
            <AppText variant="caption" style={{ color: on ? colors.onAccent : colors.accentText }}>
              {a.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

interface Props {
  field: ProfileField;
  value: string;
  visibility: Visibility;
  onValue: (text: string) => void;
  onVisibility: (v: Visibility) => void;
  /** A largura da coluna em que o campo fica. */
  style?: ViewStyle;
}

/** Um campo do perfil: opções prontas (tocar de novo desmarca) ou texto, e quem vê. */
export function FieldEditor({ field, value, visibility, onValue, onVisibility, style }: Props) {
  const { colors } = useTheme();
  const wide = useWide();
  return (
    <View style={[styles.field, { borderColor: colors.separator }, style]}>
      <View style={styles.head}>
        <AppText variant="headline" style={styles.grow}>
          {field.label}
        </AppText>
        <AudiencePicker label={field.label} value={visibility} onChange={onVisibility} />
      </View>
      {field.options ? (
        <View style={styles.options}>
          {choicesFor(field, value).map((o) => {
            const on = o === value;
            return (
              <Pressable
                key={o}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                aria-checked={on}
                accessibilityLabel={`${field.label}: ${o}`}
                onPress={() => onValue(on ? "" : o)}
                style={[styles.option, { minHeight: wide ? 24 : 38, backgroundColor: on ? colors.zebra : colors.surface, borderColor: on ? colors.accent : colors.separator }]}>
                <AppText variant="footnote" style={on && styles.bold}>
                  {o}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <TextField bare label={field.label} value={value} onChangeText={(t) => onValue(t.slice(0, field.long ? MAX_FIELD : 120))} multiline={field.long} autoCapitalize="sentences" />
      )}
      {SENSITIVE.has(field.key) && (
        <AppText variant="caption" color="secondaryLabel">
          Dado sensível: só preencha se quiser. Começa visível só para amigos.
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: space.xs + 1, paddingVertical: space.md, borderTopWidth: 1 },
  head: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: space.sm },
  grow: { flexGrow: 1 },
  audience: { flexDirection: "row", gap: 3 },
  options: { flexDirection: "row", flexWrap: "wrap", gap: space.xs },
  option: { borderWidth: 1, borderRadius: radius.md, paddingHorizontal: space.sm, alignItems: "center", justifyContent: "center" },
  bold: { fontWeight: "700" },
});
