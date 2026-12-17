import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { usePageTitle } from "@/state/use-page-title";
import { cardShadow, radius, space, useTheme, useWide } from "@/theme";

import { AppText } from "./app-text";
import { Logo } from "./logo";
import { TextLink } from "./text-link";

const PITCH = [
  ["Reencontre", "os amigos de sempre e deixe um recado na página deles"],
  ["Participe", "de comunidades sobre tudo o que você gosta"],
  ["Guarde", "fotos, vídeos e depoimentos em um lugar só seu"],
] as const;

interface Props {
  title: string;
  /** Cartão da direita: o formulário. */
  children: ReactNode;
  /** Segundo cartão da direita, menor ("Ainda não tem conta?"). */
  aside?: ReactNode;
}

/** Entrada e telas de conta: a marca e três frases de um lado, o formulário do outro. */
export function EntryFrame({ title, children, aside }: Props) {
  const { colors } = useTheme();
  const wide = useWide();
  const insets = useSafeAreaInsets();
  usePageTitle(title);
  const box = [styles.box, cardShadow, { backgroundColor: "#EAF0FA" }];
  const body = (
    <View role="main" style={[styles.page, { paddingTop: insets.top + (wide ? 60 : space.lg), paddingBottom: insets.bottom + space.xl }]}>
      <View style={[styles.columns, wide && styles.row]}>
        <View style={[styles.pitch, cardShadow, wide && styles.pitchWide, { backgroundColor: colors.surface }]}>
          <View style={wide && styles.logo}>
            <Logo height={wide ? 74 : 48} />
          </View>
          {wide &&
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
        <AppText variant="footnote">Kutuko</AppText>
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
  page: { width: "100%", maxWidth: 860, alignSelf: "center", paddingHorizontal: 10, gap: 10 },
  columns: { gap: 10 },
  row: { flexDirection: "row", alignItems: "stretch" },
  pitch: { borderRadius: radius.lg, padding: space.xl, alignItems: "center", justifyContent: "center", gap: space.md },
  pitchWide: { flex: 1, minHeight: 320 },
  side: { gap: 10 },
  sideWide: { width: 290 },
  box: { borderRadius: radius.lg, borderWidth: 2, borderColor: "#FFFFFF", padding: space.lg, gap: space.md },
  footer: { flexDirection: "row", flexWrap: "wrap", gap: space.lg, justifyContent: "center", alignItems: "center", padding: space.sm, borderRadius: radius.md },
});
