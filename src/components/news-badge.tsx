import { StyleSheet, View } from "react-native";

import { radius, useTheme } from "@/theme";

import { AppText } from "./app-text";

/** Número rosa de novidades. */
export function NewsBadge({ n }: { n: number }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.news, { backgroundColor: colors.pinkText }]}>
      <AppText variant="caption" style={styles.text}>
        {n > 99 ? "99+" : n}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  news: { minWidth: 16, height: 16, borderRadius: radius.pill, paddingHorizontal: 4, alignItems: "center", justifyContent: "center" },
  text: { color: "#FFFFFF", fontWeight: "700", fontSize: 10, lineHeight: 13 },
});
