import { StyleSheet, View } from "react-native";

import { space, useLayout } from "@/theme";

import { AppText } from "./app-text";
import { FieldRow } from "./field-editor";
import { PhotoPicker } from "./photo-picker";
import { TextField } from "./text-field";
import { UsernameField, type UsernameStatus } from "./username-field";

interface Props {
  hasPhoto: boolean;
  photoNote: string;
  onPhoto: (choice: "library" | null) => Promise<void>;
  name: string;
  onName: (text: string) => void;
  username: string;
  status: UsernameStatus;
  onUsername: (text: string) => void;
}

/** A parte "foto e nome" de Editar perfil. A foto aparece na coluna da esquerda, por isso aqui só há os botões. */
export function IdentityFields({ hasPhoto, photoNote, onPhoto, name, onName, username, status, onUsername }: Props) {
  const inline = useLayout() === "desktop";
  // Foto, nome e @ aparecem para todos: não há o que escolher.
  const all = (
    <AppText color="secondaryLabel" align={inline ? "left" : "right"} style={inline && styles.all}>
      todos
    </AppText>
  );
  return (
    <>
      <FieldRow inline={inline} audience={all}>
        <PhotoPicker has={hasPhoto} note={photoNote} onChange={onPhoto} />
      </FieldRow>
      <FieldRow label="nome" inline={inline} odd audience={all}>
        <TextField bare label="Nome" value={name} onChangeText={(t) => onName(t.slice(0, 80))} autoComplete="name" autoCapitalize="words" />
      </FieldRow>
      <FieldRow label="@ da busca" inline={inline} tall audience={all}>
        <View style={styles.at}>
          <UsernameField value={username} onChange={onUsername} status={status} />
          <AppText variant="footnote" color="secondaryLabel">
            É por ele que seus amigos acham você.
          </AppText>
        </View>
      </FieldRow>
    </>
  );
}

const styles = StyleSheet.create({
  // Alinha com o texto dos menus de "quem vê" das outras partes.
  all: { paddingLeft: space.sm },
  at: { gap: space.xs },
});
