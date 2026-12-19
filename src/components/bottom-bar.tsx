import { Link } from "expo-router";
import { Platform, Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BOTTOM_BAR, barFill, useTheme } from "@/theme";

import { AppText } from "./app-text";
import { LineIcon } from "./line-icon";
import { NewsBadge } from "./news-badge";
import { isCurrent, type NavLink, newsLabel } from "./top-bar";

/** O menu principal do celular, ao alcance do polegar. Na web fica grudado embaixo da janela enquanto o documento rola. */
export function BottomBar({ links, path }: { links: readonly NavLink[]; path: string }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View role="navigation" aria-label="Principal" style={[barFill, styles.bar, Platform.OS === "web" && STICKY, { borderColor: colors.barEdge, paddingBottom: insets.bottom }]}>
      {links.map((link) => {
        const on = isCurrent(link, path);
        return (
          <Link key={link.label} href={link.href} asChild>
            {/* O Link com asChild só aceita um estilo simples: nem lista nem função. */}
            <Pressable accessibilityLabel={newsLabel(link)} {...{ "aria-current": on ? "page" : undefined }} style={StyleSheet.flatten([styles.item, { backgroundColor: on ? colors.barEdge : "transparent" }])}>
              <View>
                <LineIcon name={link.icon} color={colors.onAccent} />
                {!!link.news && (
                  <View style={styles.news}>
                    <NewsBadge n={link.news} />
                  </View>
                )}
              </View>
              <AppText color="onAccent" numberOfLines={1} maxFontSizeMultiplier={1.2} style={[styles.label, on && styles.on]}>
                {link.label}
              </AppText>
            </Pressable>
          </Link>
        );
      })}
    </View>
  );
}

const STICKY = { position: "sticky", bottom: 0 } as unknown as ViewStyle;

const styles = StyleSheet.create({
  bar: { flexDirection: "row", borderTopWidth: 1 },
  item: { flex: 1, height: BOTTOM_BAR, alignItems: "center", justifyContent: "center", gap: 2 },
  label: { fontSize: 11, lineHeight: 15 },
  on: { fontWeight: "700" },
  news: { position: "absolute", left: 14, top: -5 },
});
