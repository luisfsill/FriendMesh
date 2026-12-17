import { Image, StyleSheet, View } from "react-native";
import { SvgXml } from "react-native-svg";

import type { Presence } from "@/domain/chat";
import { useTheme } from "@/theme";

import { AVATAR_PRESETS } from "./avatar-presets";

const SILHOUETTE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><rect width="60" height="60" fill="#B7CBE6"/><circle cx="30" cy="23" r="11" fill="#EAF1FA"/><path d="M8 60c2-17 12-22 22-22s20 5 22 22z" fill="#EAF1FA"/></svg>`;

/** The drawing behind a `preset:<id>` avatar, or undefined for a photo link or an unknown id. */
export const presetXml = (url: string | null) => (url?.startsWith("preset:") ? AVATAR_PRESETS.find((p) => `preset:${p.id}` === url)?.xml : undefined);

/** Foto quadrada, ou a silhueta de quem ainda não pôs foto. Decorativa: o nome fica ao lado. */
export function Avatar({ url, size }: { url: string | null; size: number | "100%" }) {
  const { colors } = useTheme();
  const xml = presetXml(url);
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.box, { width: size, aspectRatio: 1, backgroundColor: colors.zebra }]}>
      {xml ? (
        <SvgXml xml={xml} width="100%" height="100%" />
      ) : url && !url.startsWith("preset:") ? (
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

/** The avatar inside a frame in the friend's presence colour (green, yellow or red), like MSN. */
export function PresenceAvatar({ url, size, presence }: { url: string | null; size: number; presence: Ring }) {
  const ring = Math.max(2, Math.round(size / 16));
  return (
    <View
      accessible
      accessibilityLabel={PRESENCE_LABELS[presence]}
      style={{ padding: ring, borderRadius: 4, borderWidth: ring, borderColor: PRESENCE_COLORS[presence] }}>
      <Avatar url={url} size={size - ring * 4} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: "center", justifyContent: "center", overflow: "hidden" },
});
