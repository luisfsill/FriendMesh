import { Link, router } from "expo-router";
import { type ReactNode, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { HIT, space, useTheme } from "@/theme";

import { AppText } from "./app-text";
import { Card } from "./card";
import { type MenuItem, SideMenu } from "./side-menu";
import { SmallButton } from "./small-button";

/** As páginas da pessoa ou da comunidade numa linha só; se não couberem, a linha rola para o lado. */
function PageTabs({ items }: { items: readonly MenuItem[] }) {
  const { colors } = useTheme();
  return (
    <View role="navigation" aria-label="Menu da página" style={[styles.tabs, { borderColor: colors.separator }]}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabRow}>
        {items.map((item) => (
          <Link key={item.label} href={item.href ?? "/"} asChild>
            {/* O Link com asChild só aceita um estilo simples: nem lista nem função. */}
            <Pressable {...{ "aria-current": item.on ? "page" : undefined }} style={StyleSheet.flatten([styles.tab, { borderColor: item.on ? colors.pink : "transparent" }])}>
              <AppText variant="footnote" color={item.on ? "label" : "accentText"} style={item.on && styles.on}>
                {item.label}
              </AppText>
            </Pressable>
          </Link>
        ))}
      </ScrollView>
    </View>
  );
}

/** No celular, o alto das páginas de uma pessoa ou comunidade: foto, nome, a ação principal, "mais" com as outras, e as páginas em abas. */
export function PhoneHead({ photo, name, actions, pages }: { photo: ReactNode; name: ReactNode; actions: readonly MenuItem[]; pages: readonly MenuItem[] }) {
  const [open, setOpen] = useState(false);
  const main = actions.filter((a) => a.main);
  const others = actions.filter((a) => !a.main);
  const more = others.length > 0 && <SmallButton label={open ? "menos" : "mais"} onPress={() => setOpen((o) => !o)} />;
  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        {photo}
        <View style={styles.name}>{name}</View>
        {main.length === 0 && more}
      </View>
      {main.length > 0 && (
        <View style={styles.buttons}>
          {main.map((a, i) => (
            <SmallButton key={a.label} label={a.label} strong={i === 0} onPress={() => (a.href ? router.push(a.href) : a.onPress?.())} />
          ))}
          {more}
        </View>
      )}
      {open && <SideMenu items={others} />}
      <PageTabs items={pages} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { paddingBottom: 0, gap: space.md },
  row: { flexDirection: "row", gap: space.md, alignItems: "center" },
  name: { flex: 1, minWidth: 0 },
  buttons: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  // De ponta a ponta do cartão.
  tabs: { borderTopWidth: 1, marginHorizontal: -space.lg },
  tabRow: { flexGrow: 1, justifyContent: "space-between", paddingHorizontal: space.sm },
  tab: { minHeight: HIT, justifyContent: "center", paddingHorizontal: 4, borderBottomWidth: 3, borderTopWidth: 3, borderTopColor: "transparent" },
  on: { fontWeight: "700" },
});
