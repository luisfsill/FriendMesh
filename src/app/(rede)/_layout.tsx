import { Slot, Stack, usePathname } from "expo-router";
import { useEffect } from "react";
import { Platform } from "react-native";

import { AppFrame } from "@/components/app-frame";
import { BottomBar } from "@/components/bottom-bar";
import { ReportDialog } from "@/components/report-dialog";
import { type NavLink, TopBar } from "@/components/top-bar";
import { reportAbuse } from "@/services/moderation";
import { resumeNotices } from "@/services/notices";
import { useAccess } from "@/state/access";
import { useUnreadCount } from "@/state/use-chat";
import { useIncomingCount } from "@/state/use-friends";
import { useKeyboard } from "@/state/use-keyboard";
import { useOnlineSharing } from "@/state/use-online";
import { useReportAlert } from "@/state/use-open-reports";
import { useLoadPrefs } from "@/state/use-prefs";
import { useReportHost } from "@/state/use-report";
import { useScrapNews } from "@/state/use-scrap-news";
import { useSignOut } from "@/state/use-sign-out";
import { colors, useLayout } from "@/theme";

/** Tudo de dentro da rede: a barra em cima, a página e, no celular, o menu embaixo. */
export default function NetworkLayout() {
  const { profile, isAdmin } = useAccess();
  const me = profile?.id ?? "";
  const path = usePathname();
  const signOut = useSignOut();
  const requests = useIncomingCount();
  const unread = useUnreadCount();
  const scraps = useScrapNews(me, path);
  const [report, closeReport] = useReportHost();
  const alert = useReportAlert(isAdmin);
  const phone = useLayout() === "phone";
  const keyboard = useKeyboard();
  useOnlineSharing();
  useLoadPrefs();
  useEffect(() => void resumeNotices(), []);
  useEffect(() => {
    // Na web quem rola é o documento: página nova começa do alto.
    if (Platform.OS === "web") window.scrollTo(0, 0);
  }, [path]);

  const chat = /^\/mensagens\/.+/.test(path);
  // No celular as mensagens têm ícone próprio no topo; na tela larga, o número delas fica no Início.
  const links: NavLink[] = [
    { label: "Início", icon: "inicio", href: "/", news: phone ? 0 : unread },
    { label: "Scraps", icon: "scraps", href: `/recados/${me}`, news: scraps },
    { label: "Amigos", icon: "amigos", href: `/amigos/${me}`, news: requests },
    { label: "Comunidades", icon: "comunidades", href: "/comunidades" },
  ];
  const bar = <TopBar links={links} path={path} email={profile?.email} onSignOut={() => void signOut()} unread={unread} avatarUrl={profile?.avatarUrl} alert={alert} />;
  return (
    // Na conversa e com o teclado aberto o menu de baixo sai: o espaço é do que se escreve.
    <AppFrame bar={bar} footer={Platform.OS === "web" && !chat} bottom={phone && !chat && !keyboard.shown && <BottomBar links={links} path={path} />}>
      {Platform.OS === "web" ? <Slot /> : <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />}
      {report && <ReportDialog key={`${report.kind}:${report.ref}`} what={report.what} onSend={(why) => reportAbuse(report.kind, report.ref, why)} onClose={closeReport} />}
    </AppFrame>
  );
}
