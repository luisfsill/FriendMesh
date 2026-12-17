import { type Href, Link } from "expo-router";
import { Image, Pressable, StyleSheet, View } from "react-native";

import { space, useTheme, useWide } from "@/theme";

import { AppText } from "./app-text";

export interface Tile { key: string; href: Href; url: string | null; label: string; detail?: string }

/** Miniaturas em moldura branca: álbuns, fotos e vídeos. */
export function PhotoGrid({ tiles }: { tiles: readonly Tile[] }) {
  const { colors } = useTheme();
  const wide = useWide();
  // O Link com asChild só aceita um estilo simples: nem lista nem função.
  const tile = StyleSheet.flatten([styles.tile, { borderColor: colors.separator }]);
  return (
    <View style={styles.grid}>
      {tiles.map((t) => (
        <View key={t.key} style={{ width: wide ? "25%" : "50%", padding: space.xs }}>
          <Link href={t.href} asChild accessibilityLabel={[t.label, t.detail].filter(Boolean).join(", ") || "Foto"}>
            <Pressable style={tile}>
              <View style={[styles.frame, { backgroundColor: colors.cell }]}>{t.url && <Image source={{ uri: t.url }} style={StyleSheet.absoluteFill} resizeMode="cover" />}</View>
              {t.label !== "" && (
                <AppText variant="footnote" color="accentText" align="center" numberOfLines={2}>
                  {t.label}
                </AppText>
              )}
              {t.detail && (
                <AppText variant="caption" color="secondaryLabel" align="center">
                  {t.detail}
                </AppText>
              )}
            </Pressable>
          </Link>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", margin: -space.xs },
  tile: { borderWidth: 1, padding: 5, gap: 4, backgroundColor: "#FFFFFF" },
  frame: { width: "100%", aspectRatio: 4 / 3, overflow: "hidden" },
});
