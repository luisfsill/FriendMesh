import { Image, StyleSheet, View } from "react-native";
import { SvgXml } from "react-native-svg";

import type { Presence } from "@/domain/chat";
import { useTheme } from "@/theme";

const SILHOUETTE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><rect width="60" height="60" fill="#B7CBE6"/><circle cx="30" cy="23" r="11" fill="#EAF1FA"/><path d="M8 60c2-17 12-22 22-22s20 5 22 22z" fill="#EAF1FA"/></svg>`;

/** Foto quadrada, ou a silhueta de quem ainda não pôs foto. Decorativa: o nome fica ao lado. */
export function Avatar({ url, size }: { url: string | null; size: number | "100%" }) {
  const { colors } = useTheme();
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.box, { width: size, aspectRatio: 1, backgroundColor: colors.zebra }]}>
      {url && !url.startsWith("preset:") ? (
        <Image source={{ uri: url }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : (
        <SvgXml xml={SILHOUETTE} width="100%" height="100%" />
      )}
    </View>
  );
}

/** A presence ring, plus "invisible" for my own ring (friends see me offline, I see light gray). */
type Ring = Presence | "invisible";

// MSN colours: available, away, offline; light gray for invisible.
export const PRESENCE_COLORS: Record<Ring, string> = { online: "#22C55E", away: "#F5B400", offline: "#EF4444", invisible: "#C7C7CC" };
const PRESENCE_LABELS: Record<Ring, string> = { online: "Online", away: "Ausente", offline: "Offline", invisible: "Invisível" };

/** The avatar with a dot in the friend's presence colour (green, yellow or red) at the bottom right corner. */
export function PresenceAvatar({ url, size, presence }: { url: string | null; size: number; presence: Ring }) {
  const dot = Math.max(10, Math.round(size * 0.28));
  return (
    <View accessible accessibilityLabel={PRESENCE_LABELS[presence]} style={{ width: size, height: size }}>
      <Avatar url={url} size={size} />
      <View style={[styles.dot, { width: dot, height: dot, borderRadius: dot / 2, backgroundColor: PRESENCE_COLORS[presence] }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: "center", justifyContent: "center", overflow: "hidden" },
  dot: { position: "absolute", right: -2, bottom: -2, borderWidth: 2, borderColor: "#FFFFFF" },
});
