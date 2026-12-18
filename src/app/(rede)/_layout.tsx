import { Slot, Stack, usePathname } from "expo-router";
import { useEffect } from "react";
import { Platform } from "react-native";

import { AppFrame } from "@/components/app-frame";
import { ReportDialog } from "@/components/report-dialog";
import { TopBar } from "@/components/top-bar";
import { reportAbuse } from "@/services/moderation";
import { resumeNotices } from "@/services/notices";
import { useAccess } from "@/state/access";
import { useUnreadCount } from "@/state/use-chat";
import { useIncomingCount } from "@/state/use-friends";
import { useOnlineSharing } from "@/state/use-online";
import { useLoadPrefs } from "@/state/use-prefs";
import { useReportHost } from "@/state/use-report";
import { useScrapNews } from "@/state/use-scrap-news";
import { useSignOut } from "@/state/use-sign-out";
import { colors } from "@/theme";

/** Tudo de dentro da rede: a barra azul em cima e a página embaixo. */
export default function NetworkLayout() {
  const { profile } = useAccess();
  const me = profile?.id ?? "";
  const path = usePathname();
  const signOut = useSignOut();
  const requests = useIncomingCount();
  const unread = useUnreadCount();
  const scraps = useScrapNews(me, path);
  const [report, closeReport] = useReportHost();
  useOnlineSharing();
  useLoadPrefs();
  useEffect(() => void resumeNotices(), []);
  useEffect(() => {
    // Na web quem rola é o documento: página nova começa do alto.
    if (Platform.OS === "web") window.scrollTo(0, 0);
  }, [path]);

  const chat = /^\/mensagens\/.+/.test(path);
  const links = [
    { label: "Início", href: "/" as const, news: unread },
    { label: "Scraps", href: `/recados/${me}` as const, news: scraps },
    { label: "Amigos", href: `/amigos/${me}` as const, news: requests },
    { label: "Comunidades", href: "/comunidades" as const },
  ];
  return (
    <AppFrame bar={<TopBar links={links} path={path} email={profile?.email} onSignOut={() => void signOut()} />} footer={Platform.OS === "web" && !chat}>
      {Platform.OS === "web" ? <Slot /> : <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />}
      {report && <ReportDialog key={`${report.kind}:${report.ref}`} what={report.what} onSend={(why) => reportAbuse(report.kind, report.ref, why)} onClose={closeReport} />}
    </AppFrame>
  );
}
