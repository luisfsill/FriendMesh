import type { ReactNode } from "react";
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SITE_URL } from "@/domain/invites";
import { usePageTitle } from "@/state/use-page-title";
import { cardShadow, radius, space, useTheme, useWide } from "@/theme";

import { AppText } from "./app-text";
import { Logo } from "./logo";
import { TextLink } from "./text-link";

const PITCH = [
  ["Reencontre", "os amigos de sempre e deixe um scrap na página deles"],
  ["Participe", "de comunidades sobre tudo o que você gosta"],
  ["Guarde", "fotos, vídeos e depoimentos em um lugar só seu"],
] as const;

/** O mesmo texto e a mesma imagem estão em public/index.html. */
const INTRO = "Recados na página dos amigos, depoimentos, fãs e comunidades, como nas redes sociais de 2008. É gratuito, sem anúncios e para maiores de 18 anos.";
const SCREEN = { uri: `${Platform.OS === "web" ? "" : SITE_URL}/tela.webp` };

interface Props {
  title: string;
  /** Cartão da direita: o formulário. */
  children: ReactNode;
  /** Segundo cartão da direita, menor ("Ainda não tem conta?"). */
  aside?: ReactNode;
  /** Quem chega por convite ainda não conhece o Friend Mesh: conta o que é e mostra uma tela, também no celular. */
  intro?: boolean;
}

/** Entrada e telas de conta: a marca e três frases de um lado, o formulário do outro. */
export function EntryFrame({ title, children, aside, intro = false }: Props) {
  const { colors } = useTheme();
  const wide = useWide();
  const insets = useSafeAreaInsets();
  usePageTitle(title);
  const box = [styles.box, cardShadow, { backgroundColor: "#EAF0FA" }];
  const body = (
    <View role="main" style={[styles.page, { paddingTop: insets.top + space.lg, paddingBottom: insets.bottom + space.xl }]}>
      <View style={[styles.columns, wide && styles.row]}>
        <View style={[styles.pitch, cardShadow, wide && styles.pitchWide, { backgroundColor: colors.surface }]}>
          <View style={wide && styles.logo}>
            <Logo height={wide ? 56 : 36} />
          </View>
          {intro && (
            <>
              <AppText variant="body" align="center">
                {INTRO}
              </AppText>
              <Image source={SCREEN} style={[styles.screen, { borderColor: colors.footer }]} accessibilityLabel="Página inicial do Friend Mesh no computador, com visitantes, depoimentos, amigos e comunidades" />
            </>
          )}
          {wide &&
            !intro &&
            PITCH.map(([strong, rest]) => (
              <AppText key={strong} variant="body" align="center">
                <AppText variant="headline" color="pinkText">
                  {strong}
                </AppText>
                {` ${rest}`}
              </AppText>
            ))}
        </View>
        <View style={[styles.side, wide && styles.sideWide]}>
          <View style={box}>
            <AppText variant="headline" accessibilityRole="header" aria-level={1} align="center">
              {title}
            </AppText>
            {children}
          </View>
          {aside && <View style={box}>{aside}</View>}
        </View>
      </View>
      <View role="contentinfo" style={[styles.footer, { backgroundColor: colors.footer }]}>
        <AppText variant="footnote">Friend Mesh</AppText>
        <TextLink color="footerText" href="/legal/terms" variant="footnote">
          Termos de uso
        </TextLink>
        <TextLink color="footerText" href="/legal/privacy" variant="footnote">
          Privacidade
        </TextLink>
      </View>
    </View>
  );
  if (Platform.OS === "web") return <View style={[styles.grow, { backgroundColor: colors.entry }]}>{body}</View>;
  return (
    <KeyboardAvoidingView style={[styles.flex, { backgroundColor: colors.entry }]} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled">{body}</ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  logo: { marginBottom: 14 },
  flex: { flex: 1 },
  grow: { flexGrow: 1, flexShrink: 0, flexBasis: "auto" },
  page: { flexGrow: 1, width: "100%", paddingHorizontal: 10, gap: 10 },
  columns: { gap: 10 },
  row: { flexGrow: 1, flexDirection: "row", alignItems: "stretch" },
  pitch: { borderRadius: radius.lg, padding: space.xl, alignItems: "center", justifyContent: "center", gap: space.md },
  pitchWide: { flex: 1, minHeight: 320 },
  screen: { width: "100%", maxWidth: 900, aspectRatio: 1200 / 844, borderWidth: 1, borderRadius: radius.md },
  side: { gap: 10 },
  sideWide: { width: 290 },
  box: { borderRadius: radius.lg, borderWidth: 2, borderColor: "#FFFFFF", padding: space.lg, gap: space.md },
  footer: { flexDirection: "row", flexWrap: "wrap", gap: space.lg, justifyContent: "center", alignItems: "center", padding: space.sm, borderRadius: radius.md },
});
