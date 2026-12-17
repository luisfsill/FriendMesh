import { type Href, Link, router } from "expo-router";
import { useState } from "react";
import { StyleSheet, TextInput, View, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HIT, MAX_WIDTH, radius, space, useInputType, useLayout, useTheme } from "@/theme";

import { AppText } from "./app-text";
import { Logo } from "./logo";
import { TextAction, TextLink } from "./text-link";

interface Props {
  /** Links da barra; `news` mostra um número rosa ao lado. */
  links: readonly { label: string; href: Href; news?: number }[];
  path: string;
  onSignOut: () => void;
  /** Sem conta aberta: só a logo e os links. */
  bare?: boolean;
}

const gradient = (top: string, deep: string) => ({ backgroundColor: deep, experimental_backgroundImage: `linear-gradient(${top}, ${deep})` }) as ViewStyle;

function News({ n }: { n: number }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.news, { backgroundColor: colors.pinkText }]}>
      <AppText variant="caption" style={styles.newsText}>
        {n > 99 ? "99+" : n}
      </AppText>
    </View>
  );
}

function Search() {
  const { colors } = useTheme();
  const type = useInputType();
  const [q, setQ] = useState("");
  const go = () => {
    if (q.trim() !== "") router.push({ pathname: "/busca", params: { q: q.trim() } });
  };
  return (
    <TextInput
      value={q}
      onChangeText={setQ}
      onSubmitEditing={go}
      placeholder="pesquisar"
      placeholderTextColor={colors.secondaryLabel}
      accessibilityLabel="Pesquisar pessoas, comunidades e tópicos"
      returnKeyType="search"
      inputMode="search"
      style={[type, styles.search, { color: colors.label, backgroundColor: colors.surface, borderColor: colors.barEdge }]}
    />
  );
}

/** A barra azul de todas as páginas. No celular ocupa duas linhas: logo e busca, depois os links. */
export function TopBar({ links, path, onSignOut, bare }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const phone = useLayout() === "phone";
  const nav = (
    <View role="navigation" aria-label="Principal" style={[styles.nav, phone && styles.navPhone]}>
      {links.map((link) => {
        const on = link.href === "/" ? path === "/" : path.startsWith(String(link.href).split("/").slice(0, 2).join("/"));
        return (
          <View key={link.label} style={[styles.item, phone && styles.itemPhone]}>
            <TextLink href={link.href} variant={phone ? "footnote" : "body"} color="onAccent" style={[styles.link, on && styles.on]} accessibilityLabel={link.news ? `${link.label}, ${link.news} ${link.news === 1 ? "novidade" : "novidades"}` : undefined}>
              {link.label}
            </TextLink>
            {!!link.news && <News n={link.news} />}
          </View>
        );
      })}
    </View>
  );
  const logo = (
    <Link href="/" accessibilityLabel="Kutuko, página inicial" style={styles.logoLink}>
      <View style={[styles.logo, { backgroundColor: colors.surface }]}>
        <Logo height={phone ? 26 : 22} />
      </View>
    </Link>
  );
  if (phone) {
    return (
      <View role="banner" style={{ backgroundColor: colors.surface, paddingTop: insets.top }}>
        <View style={styles.phoneTop}>
          {logo}
          {!bare && <Search />}
        </View>
        <View style={[gradient(colors.barTop, colors.barDeep), styles.edge, { borderColor: colors.barEdge }]}>{nav}</View>
      </View>
    );
  }
  return (
    <View role="banner" style={[gradient(colors.barTop, colors.barDeep), styles.edge, { borderColor: colors.barEdge, paddingTop: insets.top }]}>
      <View style={styles.row}>
        {logo}
        {nav}
        {!bare && (
          <View>
            <TextAction label="Sair" color="onAccent" onPress={onSignOut} />
          </View>
        )}
        {!bare && <Search />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  edge: { borderBottomWidth: 1 },
  row: { width: "100%", maxWidth: MAX_WIDTH, alignSelf: "center", flexDirection: "row", alignItems: "center", gap: space.lg, paddingHorizontal: 10, minHeight: 34 },
  phoneTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.lg, paddingHorizontal: 10, minHeight: HIT + 4 },
  logoLink: { alignSelf: "stretch", display: "flex" },
  logo: { flex: 1, justifyContent: "center", paddingHorizontal: 10 },
  nav: { flex: 1, flexDirection: "row", gap: space.lg },
  navPhone: { flex: undefined, gap: 0, justifyContent: "space-between", paddingHorizontal: space.xs },
  item: { flexDirection: "row", alignItems: "center", gap: 4 },
  itemPhone: { minHeight: HIT - 2, paddingHorizontal: space.sm },
  link: { paddingVertical: 6 },
  on: { fontWeight: "700" },
  news: { minWidth: 16, height: 16, borderRadius: radius.pill, paddingHorizontal: 4, alignItems: "center", justifyContent: "center" },
  newsText: { color: "#FFFFFF", fontWeight: "700", fontSize: 10, lineHeight: 13 },
  search: { width: 150, minHeight: 24, borderWidth: 1, borderRadius: radius.sm, paddingHorizontal: space.sm, paddingVertical: 3 },
});
