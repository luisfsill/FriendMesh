import { Link, type Href } from "expo-router";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { SvgXml } from "react-native-svg";

import type { CommunityCard } from "@/domain/community";
import type { Person } from "@/domain/person";
import { space, useTheme } from "@/theme";

import { AppText } from "./app-text";
import { Avatar } from "./avatar";

const HOUSE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><rect width="60" height="60" fill="#CFE0F4"/><path d="M30 14L12 30v18h36V30z" fill="#EAF1FA"/><path d="M30 11L8 31h44z" fill="#9DB9DD"/><rect x="25" y="36" width="10" height="12" fill="#9DB9DD"/></svg>`;

/** Foto quadrada de uma comunidade, ou o desenho padrão. Decorativa. */
export function CommunityPhoto({ url, size }: { url: string | null; size: number | "100%" }) {
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={{ width: size, aspectRatio: 1, overflow: "hidden" }}>
      {url ? <Image source={{ uri: url }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : <SvgXml xml={HOUSE} width="100%" height="100%" />}
    </View>
  );
}

export interface Cell {
  key: string;
  /** null: não dá para abrir (pessoa que não aparece para quem vê). */
  href: Href | null;
  label: string;
  detail?: string;
  person?: string | null;
  community?: string | null;
}

/** Quadrinhos de três em três: foto e nome em azul embaixo. */
export function Cells({ cells, columns = 3 }: { cells: readonly Cell[]; columns?: number }) {
  const { colors } = useTheme();
  return (
    <View style={styles.grid}>
      {cells.map((cell) => {
        const body = (
          <>
            {cell.community !== undefined ? <CommunityPhoto url={cell.community} size="100%" /> : <Avatar url={cell.person ?? null} size="100%" />}
            <AppText variant="caption" color={cell.href ? "accentText" : "secondaryLabel"} align="center" numberOfLines={3} style={styles.name}>
              {cell.label}
            </AppText>
            {cell.detail && (
              <AppText variant="caption" color="secondaryLabel" align="center">
                {cell.detail}
              </AppText>
            )}
          </>
        );
        // O Link com asChild só aceita um estilo simples: nem lista nem função.
        const box = StyleSheet.flatten([styles.cell, { backgroundColor: colors.cell }]);
        return (
          <View key={cell.key} style={[styles.slot, { width: `${100 / columns}%` }]}>
            {cell.href ? (
              <Link href={cell.href} asChild accessibilityLabel={cell.detail ? `${cell.label}, ${cell.detail}` : cell.label}>
                <Pressable style={box}>{body}</Pressable>
              </Link>
            ) : (
              <View style={box}>{body}</View>
            )}
          </View>
        );
      })}
    </View>
  );
}

export const personCell = (p: Person): Cell => ({ key: p.id, href: p.open ? `/perfil/${p.id}` : null, label: `${p.name} (${p.friends.toLocaleString("pt-BR")})`, person: p.avatarUrl });
export const communityCell = (c: CommunityCard): Cell => ({ key: String(c.id), href: `/comunidade/${c.id}`, label: `${c.name} (${c.members.toLocaleString("pt-BR")})`, community: c.photoUrl });

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -space.xs / 2, rowGap: space.xs },
  slot: { paddingHorizontal: space.xs / 2 },
  cell: { flex: 1, padding: 5, gap: 3 },
  name: { overflow: "hidden" },
});
