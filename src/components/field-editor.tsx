import { StyleSheet, View } from "react-native";

import { choicesFor, MAX_FIELD, type ProfileField, type Visibility } from "@/domain/profile-fields";
import { space, useTheme, useWide } from "@/theme";

import { AppText } from "./app-text";
import { Select } from "./select";
import { TextField } from "./text-field";

const AUDIENCE: readonly { value: Visibility; label: string }[] = [
  { value: "all", label: "todos" },
  { value: "friends", label: "amigos" },
  { value: "me", label: "só eu" },
];

interface Props {
  field: ProfileField;
  value: string;
  /** Texto que não se edita aqui (aniversário e idade vêm da data de nascimento). */
  fixed?: string;
  visibility: Visibility;
  onValue: (text: string) => void;
  onVisibility: (v: Visibility) => void;
  /** Nome, resposta e quem vê lado a lado; sem isso, a resposta fica embaixo. */
  inline: boolean;
  /** Linha de fundo azul-claro. */
  odd: boolean;
}

function Answer({ field, value, fixed, onValue }: Pick<Props, "field" | "value" | "fixed" | "onValue">) {
  if (fixed !== undefined) return <AppText color="secondaryLabel">{fixed}</AppText>;
  if (!field.options) {
    return <TextField bare label={field.label} value={value} onChangeText={(t) => onValue(t.slice(0, field.long ? MAX_FIELD : 120))} multiline={field.long} autoCapitalize="sentences" />;
  }
  const options = [{ value: "", label: value ? "(deixar vazio)" : "escolha" }, ...choicesFor(field, value).map((o) => ({ value: o, label: o }))];
  return <Select label={field.label} value={value} options={options} onChange={onValue} />;
}

/** Um item do perfil: nome, resposta e quem vê. */
export function FieldEditor({ field, visibility, onVisibility, inline, odd, ...answer }: Props) {
  const { colors } = useTheme();
  const wide = useWide();
  const audience = <Select label={`Quem vê ${field.label}`} value={visibility} options={AUDIENCE} onChange={onVisibility} />;
  if (inline) {
    return (
      <View style={[styles.inline, field.long && styles.top, odd && { backgroundColor: colors.fill }]}>
        <AppText variant="headline" align="right" style={[styles.label, field.long && styles.down]}>
          {field.label}
        </AppText>
        <View style={styles.answer}>
          <Answer field={field} {...answer} />
        </View>
        <View style={styles.audience}>{audience}</View>
      </View>
    );
  }
  return (
    <View style={[styles.stacked, { borderColor: colors.separator }]}>
      <View style={styles.head}>
        <AppText variant="headline" style={styles.grow}>
          {field.label}
        </AppText>
        <View style={wide ? styles.audience : styles.audiencePhone}>{audience}</View>
      </View>
      <Answer field={field} {...answer} />
    </View>
  );
}

const styles = StyleSheet.create({
  inline: { flexDirection: "row", alignItems: "center", gap: space.lg, paddingVertical: 6, paddingHorizontal: space.md },
  top: { alignItems: "flex-start" },
  label: { width: 150 },
  // Alinha o nome com a primeira linha do campo grande.
  down: { paddingTop: 6 },
  answer: { flexGrow: 1, flexShrink: 1, flexBasis: 0 },
  audience: { width: 110 },
  audiencePhone: { width: 124 },
  stacked: { gap: 6, paddingVertical: space.md, borderBottomWidth: 1 },
  head: { flexDirection: "row", alignItems: "center", gap: space.md },
  grow: { flex: 1 },
});
