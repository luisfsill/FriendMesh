import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { space } from "@/theme";

import { Avatar } from "./avatar";
import { ErrorLine } from "./load";
import { SmallButton } from "./small-button";

interface Props {
  url: string | null;
  /** "library" abre a galeria; null tira a foto e volta para a silhueta. */
  onChange: (choice: "library" | null) => Promise<void>;
}

/** A foto do perfil: enviar ou tirar. Sem foto, fica a silhueta. */
export function PhotoPicker({ url, onChange }: Props) {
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
      <Avatar url={url} size={56} />
      <View style={styles.side}>
        <View style={styles.buttons}>
          <SmallButton label={url ? "trocar foto" : "enviar foto"} strong loading={busy} onPress={() => change("library")} />
          {url && <SmallButton label="tirar foto" disabled={busy} onPress={() => change(null)} />}
        </View>
        <ErrorLine text={error} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: space.lg, alignItems: "center" },
  side: { flexShrink: 1, gap: space.sm },
  buttons: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
});
