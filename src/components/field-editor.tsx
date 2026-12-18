import type { ReactNode } from "react";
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
  return (
    <FieldRow
      label={field.label}
      inline={inline}
      odd={odd}
      tall={field.long}
      audience={<Select label={`Quem vê ${field.label}`} value={visibility} options={AUDIENCE} onChange={onVisibility} />}>
      <Answer field={field} {...answer} />
    </FieldRow>
  );
}

interface RowProps extends Pick<Props, "inline"> {
  label?: string;
  audience: ReactNode;
  odd?: boolean;
  /** Campo de várias linhas: o nome acompanha a primeira. */
  tall?: boolean;
  children: ReactNode;
}

/** A linha de um item: nome, resposta e quem vê. Estreita, a resposta vai para baixo do nome. */
export function FieldRow({ label, audience, inline, odd, tall, children }: RowProps) {
  const { colors } = useTheme();
  const wide = useWide();
  if (inline) {
    return (
      <View style={[styles.inline, tall && styles.top, odd && { backgroundColor: colors.fill }]}>
        <View style={[styles.label, tall && styles.down]}>
          {!!label && (
            <AppText variant="headline" align="right">
              {label}
            </AppText>
          )}
        </View>
        <View style={styles.answer}>{children}</View>
        <View style={styles.audience}>{audience}</View>
      </View>
    );
  }
  return (
    <View style={[styles.stacked, { borderColor: colors.separator }]}>
      <View style={styles.head}>
        {label ? (
          <AppText variant="headline" style={styles.grow}>
            {label}
          </AppText>
        ) : (
          <View style={styles.grow}>{children}</View>
        )}
        <View style={label && (wide ? styles.audience : styles.audiencePhone)}>{audience}</View>
      </View>
      {!!label && children}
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
