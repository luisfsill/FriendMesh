import { Pressable, StyleSheet, View } from "react-native";

import { displayName, type Profile, roleLabel } from "@/domain/access";
import { radius, space, useTheme } from "@/theme";

import { AppText } from "./app-text";
import { Icon } from "./icon";

export function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
}

/** One account in the team list: who, whether it is staff or suspended, and the way into its page. */
export function AdminUserRow({ profile, onOpen }: { profile: Profile; onOpen: () => void }) {
  const { colors } = useTheme();
  const tag = profile.suspended ? { text: "Suspensa", color: colors.danger, back: "rgba(248,113,113,0.16)" } : profile.role === "admin" ? { text: roleLabel(profile), color: colors.label, back: colors.fill } : null;
  return (
    <View style={styles.row}>
      <Pressable style={styles.who} onPress={onOpen} accessibilityRole="button" accessibilityLabel={`Abrir ${displayName(profile)}`}>
        <AppText variant="headline" numberOfLines={1}>
          {displayName(profile)}
        </AppText>
        <AppText variant="footnote" color="secondaryLabel" numberOfLines={1}>
          {`${profile.email} · desde ${formatDate(profile.createdAt)}`}
        </AppText>
        {tag && (
          <View style={[styles.pill, { backgroundColor: tag.back }]}>
            <AppText variant="caption" style={{ color: tag.color, fontWeight: "700" }}>
              {tag.text}
            </AppText>
          </View>
        )}
      </Pressable>
      <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={`Configurar ${displayName(profile)}`} style={[styles.btn, { backgroundColor: colors.fill }]}>
        <Icon ios="gearshape" android="settings" size={18} color={colors.label} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: space.sm, flexDirection: "row", alignItems: "center" },
  who: { flex: 1, gap: 2 },
  pill: { alignSelf: "flex-start", paddingHorizontal: space.sm, paddingVertical: 2, borderRadius: radius.pill, marginTop: 4 },
  btn: { minWidth: 44, minHeight: 36, paddingHorizontal: space.sm, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
});
