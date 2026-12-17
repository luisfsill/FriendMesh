import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { space, useTheme } from "@/theme";

import { AppText } from "./app-text";
import { Avatar } from "./avatar";
import { AVATAR_PRESETS } from "./avatar-presets";
import { ErrorLine } from "./load";
import { SmallButton } from "./small-button";

interface Props {
  url: string | null;
  /** "library" abre a galeria; "preset:<id>" ou null valem como estão. */
  onChange: (choice: string | null) => Promise<void>;
}

/** A foto do perfil: enviar, tirar ou escolher um desenho pronto. */
export function PhotoPicker({ url, onChange }: Props) {
  const { colors } = useTheme();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const change = (choice: string | null) => {
    setBusy(true);
    setError(null);
    onChange(choice)
      .catch((e: Error) => setError(e.message))
      .finally(() => setBusy(false));
  };
  return (
    <View style={styles.row}>
      <Avatar url={url} size={112} />
      <View style={styles.side}>
        <View style={styles.buttons}>
          <SmallButton label={url ? "trocar foto" : "enviar foto"} strong loading={busy} onPress={() => change("library")} />
          {url && <SmallButton label="tirar foto" disabled={busy} onPress={() => change(null)} />}
        </View>
        <AppText variant="footnote" color="secondaryLabel">
          Ou escolha um desenho:
        </AppText>
        <View style={styles.presets}>
          {AVATAR_PRESETS.map(({ id }, i) => {
            const value = `preset:${id}`;
            const chosen = url === value;
            return (
              <Pressable
                key={id}
                disabled={busy || chosen}
                onPress={() => change(value)}
                accessibilityRole="button"
                accessibilityLabel={`Desenho ${i + 1}`}
                accessibilityState={{ selected: chosen }}
                style={({ pressed }) => [styles.preset, { borderColor: chosen ? colors.pink : "transparent", opacity: pressed ? 0.6 : 1 }]}>
                <Avatar url={value} size={38} />
              </Pressable>
            );
          })}
        </View>
        <ErrorLine text={error} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: space.lg, alignItems: "flex-start" },
  side: { flex: 1, gap: space.sm },
  buttons: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  presets: { flexDirection: "row", flexWrap: "wrap", gap: 2 },
  preset: { borderWidth: 2, padding: 1 },
});
