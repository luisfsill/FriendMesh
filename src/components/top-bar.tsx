import { type Href, Link, router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, TextInput, View, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";

import { HIT, radius, space, useInputType, useLayout, useTheme } from "@/theme";

import { AppText } from "./app-text";
import { Logo } from "./logo";
import { TextAction, TextLink } from "./text-link";

interface Props {
  /** Links da barra; `news` mostra um número rosa ao lado. */
  links: readonly { label: string; href: Href; news?: number }[];
  path: string;
  onSignOut: () => void;
  /** E-mail da conta aberta, ao lado do Sair (só na tela larga: nas outras não cabe). */
  email?: string;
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

/** A busca com a lupa ao lado. `onBar`: na barra azul (lupa branca); fora dela, lupa azul. */
function Search({ onBar }: { onBar?: boolean }) {
  const { colors } = useTheme();
  const glass = onBar ? colors.onAccent : colors.accentText;
  const type = useInputType();
  const [q, setQ] = useState("");
  const go = () => {
    if (q.trim() !== "") router.push({ pathname: "/busca", params: { q: q.trim() } });
  };
  return (
    <View style={styles.searchRow}>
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
      <Pressable accessibilityRole="button" accessibilityLabel="Pesquisar" onPress={go} hitSlop={8} style={({ pressed }) => [styles.glass, { opacity: pressed ? 0.6 : 1 }]}>
        <Svg width={16} height={16} viewBox="0 0 16 16">
          <Circle cx={6.5} cy={6.5} r={4.75} stroke={glass} strokeWidth={2} fill="none" />
          <Path d="M10 10l4.5 4.5" stroke={glass} strokeWidth={2.4} strokeLinecap="round" />
        </Svg>
      </Pressable>
    </View>
  );
}

/** A barra azul de todas as páginas. No celular ocupa duas linhas: logo e busca, depois os links. */
export function TopBar({ links, path, onSignOut, email, bare }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const layout = useLayout();
  const phone = layout === "phone";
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
    <Link href="/" accessibilityLabel="Friend Mesh, página inicial" style={styles.logoLink}>
      <View style={[styles.logo, phone && styles.logoPhone, { backgroundColor: colors.surface }]}>
        <Logo height={phone ? 20 : 22} />
      </View>
    </Link>
  );
  if (phone) {
    return (
      <View role="banner" style={{ backgroundColor: colors.surface, paddingTop: insets.top }}>
        <View style={styles.phoneTop}>
          {logo}
          {!bare && (
            <View style={styles.phoneTools}>
              <TextAction label="Sair" onPress={onSignOut} />
              <Search />
            </View>
          )}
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
          <View style={styles.account}>
            {layout === "desktop" && !!email && (
              <AppText variant="footnote" color="barText" numberOfLines={1} style={styles.email}>
                {email}
              </AppText>
            )}
            <TextAction label="Sair" color="onAccent" onPress={onSignOut} />
          </View>
        )}
        {!bare && <Search onBar />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  edge: { borderBottomWidth: 1 },
  row: { width: "100%", flexDirection: "row", alignItems: "center", gap: space.lg, paddingRight: 10, minHeight: 34 },
  phoneTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.lg, paddingHorizontal: 10, minHeight: HIT + 4 },
  phoneTools: { flexDirection: "row", alignItems: "center", gap: space.md, flexShrink: 1 },
  logoLink: { alignSelf: "stretch", display: "flex" },
  logo: { flex: 1, justifyContent: "center", paddingHorizontal: 10 },
  logoPhone: { paddingHorizontal: 0 },
  nav: { flexGrow: 1, flexShrink: 0, flexDirection: "row", gap: space.lg },
  // Com números grandes numa tela de 320 px, o último item desce em vez de sair da tela.
  navPhone: { gap: 0, flexWrap: "wrap", justifyContent: "space-between", paddingHorizontal: space.xs },
  item: { flexDirection: "row", alignItems: "center", gap: 4 },
  itemPhone: { minHeight: HIT - 2, paddingHorizontal: space.xs },
  link: { paddingVertical: 6 },
  on: { fontWeight: "700" },
  news: { minWidth: 16, height: 16, borderRadius: radius.pill, paddingHorizontal: 4, alignItems: "center", justifyContent: "center" },
  newsText: { color: "#FFFFFF", fontWeight: "700", fontSize: 10, lineHeight: 13 },
  account: { flexDirection: "row", alignItems: "center", gap: space.md, flexShrink: 1 },
  email: { fontWeight: "700", flexShrink: 1 },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 4, flexShrink: 1 },
  glass: { padding: 2 },
  search: { width: 150, minWidth: 0, flexShrink: 1, minHeight: 24, borderWidth: 1, borderRadius: radius.sm, paddingHorizontal: space.sm, paddingVertical: 3 },
});
