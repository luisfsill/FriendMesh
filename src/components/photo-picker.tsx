import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { space } from "@/theme";

import { AppText } from "./app-text";
import { ErrorLine } from "./load";
import { SmallButton } from "./small-button";

interface Props {
  /** Já tem foto: troca ou tira. Sem foto, só envia. */
  has: boolean;
  /** O que acabou de acontecer ("Foto trocada."): a foto em si fica na coluna da esquerda. */
  note: string;
  /** "library" abre a galeria; null tira a foto e volta para a silhueta. */
  onChange: (choice: "library" | null) => Promise<void>;
}

/** Os botões da foto do perfil. Valem na hora, sem salvar. */
export function PhotoPicker({ has, note, onChange }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const change = (choice: "library" | null) => {
    setBusy(true);
    setError(null);
    onChange(choice)
      .catch((e: Error) => setError(e.message))
      .finally(() => setBusy(false));
  };
  return (
    <View style={styles.row}>
      <SmallButton label={has ? "trocar foto" : "enviar foto"} loading={busy} onPress={() => change("library")} />
      {has && <SmallButton label="tirar foto" disabled={busy} onPress={() => change(null)} />}
      <AppText variant="footnote" color="successText" accessibilityLiveRegion="polite">
        {error ? "" : note}
      </AppText>
      <ErrorLine text={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: space.sm },
});
