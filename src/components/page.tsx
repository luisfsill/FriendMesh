import { Fragment, type ReactNode } from "react";
import { Platform, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { usePageTitle } from "@/state/use-page-title";
import { MAX_WIDTH, space, useLayout, useTheme } from "@/theme";

interface Props {
  /** Nome da página na aba do navegador. */
  title?: string;
  /** Coluna da esquerda: foto e menu. No celular vem primeiro. */
  left?: ReactNode;
  /** Cartões da coluna da direita: amigos e comunidades. Em telas menores descem para depois do miolo. */
  right?: readonly ReactNode[];
  children: ReactNode;
}

/** Três colunas no computador, duas no tablet, uma no celular. Na web quem rola é o documento. */
export function Page({ title, left, right, children }: Props) {
  const { colors } = useTheme();
  const layout = useLayout();
  const insets = useSafeAreaInsets();

  usePageTitle(title);

  const desktop = layout === "desktop";
  const columns = (
    <View style={[styles.columns, layout === "phone" ? styles.stack : styles.row]}>
      {left && <View style={layout === "phone" ? undefined : styles.left}>{left}</View>}
      <View style={[styles.middle, layout === "phone" && styles.full]}>
        {children}
        {right && !desktop && (
          <View style={[styles.below, layout === "tablet" && styles.belowRow]}>
            {right.filter(Boolean).map((card, i) => (
              <View key={i} style={layout === "tablet" && styles.belowCard}>
                {card}
              </View>
            ))}
            {/* Completa a última linha, para um cartão sozinho não esticar. */}
            {layout === "tablet" && right.filter(Boolean).length === 3 && <View style={styles.belowCard} />}
          </View>
        )}
      </View>
      {right && desktop && (
        <View style={styles.right}>
          {right.map((card, i) => (
            <Fragment key={i}>{card}</Fragment>
          ))}
        </View>
      )}
    </View>
  );
  const body = <View style={[styles.body, { paddingBottom: insets.bottom + space.xxl }]}>{columns}</View>;
  if (Platform.OS === "web") {
    return (
      <View role="main">
        {body}
      </View>
    );
  }
  return (
    <ScrollView style={{ backgroundColor: colors.background }} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
      {body}
    </ScrollView>
  );
}

const GAP = 10;
const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { width: "100%", maxWidth: MAX_WIDTH, alignSelf: "center", padding: GAP },
  columns: { gap: GAP },
  stack: { flexDirection: "column" },
  row: { flexDirection: "row", alignItems: "flex-start" },
  left: { width: 168 },
  middle: { flex: 1, minWidth: 0, gap: GAP },
  full: { flex: undefined, width: "100%" },
  right: { width: 272, gap: GAP },
  below: { gap: GAP },
  belowRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "flex-start" },
  // Dois por linha: com três, os nomes dos quadrinhos quebram no meio da palavra.
  belowCard: { flexGrow: 1, flexBasis: 220 },
});
