import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Card } from "@/components/card";
import { ConversationRow } from "@/components/conversation-row";
import { FriendPickerModal } from "@/components/friend-picker-modal";
import { Empty, ErrorLine } from "@/components/load";
import { MyPage } from "@/components/my-page";
import { Stripe } from "@/components/rows";
import { SmallButton } from "@/components/small-button";
import { STATUS_OPTIONS, StatusMenuModal } from "@/components/status-menu-modal";
import type { ChatStatus } from "@/domain/access";
import { type Message, previewOf } from "@/domain/chat";
import { addDays, dayKey, formatTime, minutesOfDay } from "@/domain/time";
import { setMyChatStatus } from "@/services/online";
import { useAccess } from "@/state/access";
import { useConversations } from "@/state/use-chat";
import { useFriends } from "@/state/use-friends";
import { usePresenceMap } from "@/state/use-online";
import { useAction } from "@/state/use-remote";
import { space, useLayout, useTheme } from "@/theme";

import { ChatPanel } from "./[id]";


/** "14:05" hoje, "Ontem" ou "12/10". */
function whenOf(m: Message, now: Date): string {
  const d = new Date(m.createdAt);
  const day = dayKey(d);
  if (day === dayKey(now)) return formatTime(minutesOfDay(d));
  if (day === dayKey(addDays(now, -1))) return "Ontem";
  return `${d.getDate()}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** Meu status com a bolinha da cor; tocar troca entre Disponível, Ausente e Invisível. */
function MyStatus() {
  const { profile, refresh } = useAccess();
  const [menu, setMenu] = useState(false);
  const action = useAction();
  if (!profile) return null;
  const current = STATUS_OPTIONS.find((o) => o.value === profile.chatStatus) ?? STATUS_OPTIONS[0];
  const pick = (status: ChatStatus) =>
    void action
      .run(async () => {
        await setMyChatStatus(status);
        await refresh();
      })
      .then(() => setMenu(false));
  return (
    <>
      <Pressable onPress={() => setMenu(true)} accessibilityRole="button" accessibilityLabel={`Meu status: ${current.label}. Trocar`} hitSlop={6} style={styles.status}>
        <View style={[styles.dot, { backgroundColor: current.color }]} />
        <AppText variant="footnote" color="accentText">{`${current.label} ▾`}</AppText>
      </Pressable>
      <StatusMenuModal visible={menu} current={profile.chatStatus} busy={action.busy} onPick={pick} onClose={() => setMenu(false)} />
    </>
  );
}

/** No computador, a lista ocupa um terço e a conversa escolhida abre ao lado (?com=id); no celular, abre na tela inteira. */
export default function MessagesScreen() {
  const me = useAccess().profile?.id ?? "";
  const { com } = useLocalSearchParams<{ com?: string }>();
  const desktop = useLayout() === "desktop";
  const { colors } = useTheme();
  const { height } = useWindowDimensions();
  const { conversations, error } = useConversations();
  const { overview } = useFriends();
  const [picking, setPicking] = useState(false);
  const online = usePresenceMap();
  const now = new Date();
  const started = conversations?.filter((c) => c.last) ?? [];
  const presenceOf = (id: string) => online[id.toLowerCase()] ?? "offline";
  const current = desktop && com ? com.toLowerCase() : null;
  const open = (id: string) => (desktop ? router.setParams({ com: id }) : router.push(`/mensagens/${id}`));
  const list = (
    <View style={desktop ? styles.list : undefined}>
      <View style={styles.head}>
        <AppText variant="title1" accessibilityRole="header" aria-level={1} style={styles.grow}>
          Mensagens
        </AppText>
        <MyStatus />
        <SmallButton label="nova conversa" strong onPress={() => setPicking(true)} />
      </View>
      <FriendPickerModal visible={picking} friends={(overview?.friends ?? []).map((f) => ({ ...f, presence: presenceOf(f.id) }))} onPick={open} onClose={() => setPicking(false)} />
      <ErrorLine text={error} />
      {conversations && started.length === 0 && <Empty>{overview?.friends.length ? "Comece uma conversa com um amigo." : "Mensagens são só entre amigos. Adicione alguém primeiro."}</Empty>}
      <View>
        {started.map((c, i) => (
          <View key={c.peer.id} style={c.peer.id.toLowerCase() === current && [styles.picked, { borderColor: colors.accent }]}>
            <Stripe index={i}>
              <ConversationRow
                name={c.peer.name}
                avatarUrl={c.peer.avatarUrl}
                preview={c.last ? previewOf(c.last, me) : ""}
                time={c.last ? whenOf(c.last, now) : undefined}
                unread={c.unread}
                presence={presenceOf(c.peer.id)}
                onPress={() => open(c.peer.id)}
              />
            </Stripe>
          </View>
        ))}
      </View>
    </View>
  );
  return (
    <MyPage title="Mensagens" current="mensagens">
      <Card main>
        {desktop ? (
          <View style={styles.split}>
            {list}
            <View style={[styles.chat, { borderColor: colors.separator, height: Math.max(420, height - 120) }]}>
              {current ? (
                <ChatPanel key={current} id={current} embedded />
              ) : (
                <AppText variant="body" color="secondaryLabel" align="center" style={styles.pick}>
                  Escolha uma conversa para abrir aqui.
                </AppText>
              )}
            </View>
          </View>
        ) : (
          list
        )}
      </Card>
    </MyPage>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: space.md, paddingRight: space.xl, paddingBottom: space.sm },
  split: { flexDirection: "row", gap: space.lg, alignItems: "stretch" },
  list: { width: "33%", minWidth: 280 },
  chat: { flex: 1, borderWidth: 1, borderRadius: 6, overflow: "hidden" },
  picked: { borderLeftWidth: 3 },
  pick: { marginTop: 120 },
  grow: { flex: 1 },
  status: { flexDirection: "row", alignItems: "center", gap: space.xs },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
