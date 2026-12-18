import { DefaultTheme, type ErrorBoundaryProps, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { Fragment, type ReactNode, useEffect } from "react";
import { Platform, StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { PrimaryButton } from "@/components/primary-button";
import { isAdult } from "@/domain/person";
import { removeEntry } from "@/services/entry-html";
import { log } from "@/services/log";
import { clearOldData } from "@/services/storage";
import { AccessProvider, useAccess } from "@/state/access";
import { AuthProvider, useAuth } from "@/state/auth";
import { clearRemote } from "@/state/use-remote";
import { useConfirmHost } from "@/state/use-sign-out";
import { WebSafeAreaInsets } from "@/state/web-safe-area";
import { colors } from "@/theme";

void SplashScreen.preventAutoHideAsync();

const navigationTheme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, primary: colors.accent, background: colors.background, card: colors.surface, text: colors.label } };

/** Em que parte do app a pessoa pode estar agora. Sem isto, o Expo Router abriria a primeira rota em ordem alfabética. */
function useHome(): { home: "/auth" | "/boas-vindas" | "/"; ready: boolean; offline: boolean } {
  const { session, recovering } = useAuth();
  const { profile, ready, offline } = useAccess();
  // No meio da troca de senha a sessão é temporária: só as telas de conta.
  const signedIn = session !== null && !recovering;
  if (!signedIn) return { home: "/auth", ready: true, offline: false };
  if (!ready || offline || !profile) return { home: "/", ready, offline };
  const blocked = profile.suspended || !profile.birthDate || !isAdult(profile.birthDate, new Date());
  if (blocked) return { home: "/boas-vindas", ready, offline };
  return { home: profile.username === null ? "/boas-vindas" : "/", ready, offline };
}

function Notice({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <View style={styles.notice}>
      <AppText variant="title3" align="center">
        {title}
      </AppText>
      <AppText variant="body" align="center" color="secondaryLabel">
        {text}
      </AppText>
      {children}
    </View>
  );
}

function RootStack() {
  const { home, ready, offline } = useHome();
  const { refresh } = useAccess();

  useEffect(() => {
    if (!ready) return;
    void SplashScreen.hideAsync();
    // Sem conta, quem troca a entrada em HTML é a tela de login, quando estiver pronta para receber o que foi digitado.
    if (home !== "/auth") removeEntry();
  }, [ready, home]);

  if (!ready) return null;
  if (offline) {
    return (
      <Notice title="Sem conexão" text="Conecte-se à internet para abrir o Friend Mesh.">
        <PrimaryButton label="Tentar de novo" onPress={() => void refresh()} />
      </Notice>
    );
  }
  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Protected guard={home === "/auth"} redirectTo={home}>
          <Stack.Screen name="auth" options={{ animation: "fade" }} />
        </Stack.Protected>
        <Stack.Protected guard={home === "/boas-vindas"} redirectTo={home}>
          <Stack.Screen name="boas-vindas" options={{ animation: "fade", gestureEnabled: false }} />
        </Stack.Protected>
        <Stack.Protected guard={home === "/"} redirectTo={home}>
          <Stack.Screen name="(rede)" />
        </Stack.Protected>
        <Stack.Screen name="legal" />
      </Stack>
      {Platform.OS === "web" && <WebConfirm />}
    </ThemeProvider>
  );
}

/** As perguntas feitas com `confirm` na web. */
function WebConfirm() {
  const [ask, close] = useConfirmHost();
  if (!ask) return null;
  return (
    <ConfirmDialog
      title={ask.title}
      message={ask.message}
      action={ask.action}
      onCancel={close}
      onConfirm={() => {
        close();
        ask.onConfirm();
      }}
    />
  );
}

/** Build sem as variáveis do Supabase: um aviso, em vez de um login quebrado. */
function MissingConfig() {
  useEffect(() => {
    void SplashScreen.hideAsync();
    removeEntry();
  }, []);
  return <Notice title="Configuração do servidor ausente" text="Defina EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY e gere o app de novo." />;
}

/** Uma tela quebrou ao desenhar: sem isto, a página inteira some e fica só o fundo azul. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    removeEntry();
    log.error("screen crashed", error);
  }, [error]);
  return (
    <Notice title="Algo deu errado" text="Não foi possível mostrar esta página.">
      <PrimaryButton label="Voltar ao início" onPress={() => void retry()} />
    </Notice>
  );
}

/** Trocar de conta remonta tudo com os dados da conta nova. */
function AccountRoot() {
  const { configured, ready, session, recovering } = useAuth();
  const userId = recovering ? null : (session?.user.id ?? null);
  useEffect(() => clearRemote, [userId]);
  if (!configured) return <MissingConfig />;
  if (!ready) return null;
  return (
    <AccessProvider key={userId ?? "signed-out"} userId={userId}>
      <RootStack />
    </AccessProvider>
  );
}

// O app instalado pela web no iPhone precisa das margens reais para o topo ficar abaixo do relógio.
const SafeArea = Platform.OS === "web" ? WebSafeAreaInsets : Fragment;

export default function RootLayout() {
  useEffect(() => void clearOldData(), []);
  return (
    <SafeArea>
      <AuthProvider>
        <AccountRoot />
      </AuthProvider>
    </SafeArea>
  );
}

const styles = StyleSheet.create({
  notice: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14, padding: 24, backgroundColor: colors.background },
});
