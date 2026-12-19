import { type Href, Link, router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { barFill, HIT, space, useLayout, useTheme } from "@/theme";

import { AppText } from "./app-text";
import { Avatar } from "./avatar";
import { LineIcon, type LineIconName } from "./line-icon";
import { Logo } from "./logo";
import { NewsBadge } from "./news-badge";
import { SearchBox } from "./search-box";
import { TextAction, TextLink } from "./text-link";

/** Um link do menu principal; `news` mostra um número rosa ao lado. */
export interface NavLink {
  label: string;
  icon: LineIconName;
  href: Href;
  news?: number;
}

export const isCurrent = (link: NavLink, path: string): boolean => (link.href === "/" ? path === "/" : path.startsWith(String(link.href).split("/").slice(0, 2).join("/")));

/** O que o leitor de tela diz quando há número; sem número, o próprio texto do link. */
export const newsLabel = ({ label, news }: Pick<NavLink, "label" | "news">): string | undefined => (news ? `${label}, ${news} ${news === 1 ? "novidade" : "novidades"}` : undefined);

interface Props {
  links: readonly NavLink[];
  path: string;
  onSignOut: () => void;
  /** E-mail da conta aberta, ao lado do Sair (só na tela larga: nas outras não cabe). */
  email?: string;
  /** Sem conta aberta: só a logo e os links. */
  bare?: boolean;
  /** Só no celular: mensagens não lidas, a minha foto e o aviso (ponto vermelho) do meu menu. */
  unread?: number;
  avatarUrl?: string | null;
  alert?: string;
}

/** As ações do topo do celular: pesquisar, mensagens e a minha foto, que abre o menu da conta (`/menu`). */
function PhoneTools({ path, unread, avatarUrl, alert }: Pick<Props, "path" | "unread" | "avatarUrl" | "alert">) {
  const { colors } = useTheme();
  const close = () => (router.canGoBack() ? router.back() : router.replace("/"));
  return (
    <View style={styles.tools}>
      <Link href="/busca" asChild>
        <Pressable accessibilityLabel="Pesquisar" style={styles.tool}>
          <LineIcon name="pesquisar" color={colors.accentText} />
        </Pressable>
      </Link>
      <Link href="/mensagens" asChild>
        <Pressable accessibilityLabel={newsLabel({ label: "Mensagens", news: unread }) ?? "Mensagens"} style={styles.tool}>
          <LineIcon name="mensagens" color={colors.accentText} />
          {!!unread && (
            <View style={styles.toolNews}>
              <NewsBadge n={unread} />
            </View>
          )}
        </Pressable>
      </Link>
      {path === "/menu" ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Fechar o menu" onPress={close} style={styles.tool}>
          <LineIcon name="fechar" color={colors.accentText} />
        </Pressable>
      ) : (
        <Link href="/menu" asChild>
          <Pressable accessibilityLabel={alert ? `Meu menu, ${alert}` : "Meu menu"} style={styles.tool}>
            <Avatar url={avatarUrl ?? null} size={30} />
            {alert && <View style={[styles.dot, { backgroundColor: colors.danger }]} />}
          </Pressable>
        </Link>
      )}
    </View>
  );
}

/** A barra de todas as páginas. No celular é uma linha branca; os links ficam embaixo (BottomBar). */
export function TopBar({ links, path, onSignOut, email, bare, ...phoneTools }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const layout = useLayout();
  const phone = layout === "phone";
  const nav = (
    <View role="navigation" aria-label="Principal" style={styles.nav}>
      {links.map((link) => (
        <View key={link.label} style={styles.item}>
          <TextLink href={link.href} color="onAccent" style={[styles.link, isCurrent(link, path) && styles.on]} accessibilityLabel={newsLabel(link)}>
            {link.label}
          </TextLink>
          {!!link.news && <NewsBadge n={link.news} />}
        </View>
      ))}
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
      <View role="banner" style={[styles.phone, styles.edge, { backgroundColor: colors.surface, borderColor: colors.separator, paddingTop: insets.top }]}>
        {logo}
        {!bare && <PhoneTools path={path} {...phoneTools} />}
      </View>
    );
  }
  return (
    <View role="banner" style={[barFill, styles.edge, { borderColor: colors.barEdge, paddingTop: insets.top }]}>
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
        {!bare && <SearchBox />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  edge: { borderBottomWidth: 1 },
  row: { width: "100%", flexDirection: "row", alignItems: "center", gap: space.lg, paddingRight: 10, minHeight: 34 },
  phone: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingLeft: space.lg, paddingRight: space.xs },
  tools: { flexDirection: "row", alignItems: "center" },
  tool: { width: HIT, height: HIT + 8, alignItems: "center", justifyContent: "center" },
  toolNews: { position: "absolute", top: 8, right: 2 },
  dot: { position: "absolute", top: 8, right: 4, width: 11, height: 11, borderRadius: 6, borderWidth: 1.5, borderColor: "#FFFFFF" },
  logoLink: { alignSelf: "stretch", display: "flex", flexShrink: 1 },
  logo: { flex: 1, justifyContent: "center", paddingHorizontal: 10 },
  logoPhone: { paddingHorizontal: 0, minHeight: HIT + 8 },
  nav: { flexGrow: 1, flexShrink: 0, flexDirection: "row", gap: space.lg },
  item: { flexDirection: "row", alignItems: "center", gap: 4 },
  link: { paddingVertical: 6 },
  on: { fontWeight: "700" },
  account: { flexDirection: "row", alignItems: "center", gap: space.md, flexShrink: 1 },
  email: { fontWeight: "700", flexShrink: 1 },
});
