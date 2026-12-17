import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { PresenceAvatar } from "@/components/avatar";
import { Card } from "@/components/card";
import { ConversationRow } from "@/components/conversation-row";
import { FriendPickerModal } from "@/components/friend-picker-modal";
import { Empty, ErrorLine } from "@/components/load";
import { MyPage } from "@/components/my-page";
import { Stripe } from "@/components/rows";
import { SmallButton } from "@/components/small-button";
import { StatusMenuModal } from "@/components/status-menu-modal";
import type { ChatStatus } from "@/domain/access";
import { type Message, previewOf } from "@/domain/chat";
import { addDays, dayKey, formatTime, minutesOfDay } from "@/domain/time";
import { setMyChatStatus } from "@/services/online";
import { useAccess } from "@/state/access";
import { useConversations } from "@/state/use-chat";
import { useFriends } from "@/state/use-friends";
import { usePresenceMap } from "@/state/use-online";
import { useAction } from "@/state/use-remote";
import { space } from "@/theme";

const open = (id: string) => router.push(`/mensagens/${id}`);

/** "14:05" hoje, "Ontem" ou "12/10". */
function whenOf(m: Message, now: Date): string {
  const d = new Date(m.createdAt);
  const day = dayKey(d);
  if (day === dayKey(now)) return formatTime(minutesOfDay(d));
  if (day === dayKey(addDays(now, -1))) return "Ontem";
  return `${d.getDate()}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** Minha foto com a moldura do meu status; tocar troca entre Disponível, Ausente e Invisível. */
function MyStatus() {
  const { profile, refresh } = useAccess();
  const [menu, setMenu] = useState(false);
  const action = useAction();
  if (!profile) return null;
  const pick = (status: ChatStatus) =>
    void action
      .run(async () => {
        await setMyChatStatus(status);
        await refresh();
      })
      .then(() => setMenu(false));
  return (
    <>
      <Pressable onPress={() => setMenu(true)} accessibilityRole="button" accessibilityLabel="Meu status" hitSlop={6}>
        <PresenceAvatar url={profile.avatarUrl} size={36} presence={profile.chatStatus} />
      </Pressable>
      <StatusMenuModal visible={menu} current={profile.chatStatus} busy={action.busy} onPick={pick} onClose={() => setMenu(false)} />
    </>
  );
}

export default function MessagesScreen() {
  const me = useAccess().profile?.id ?? "";
  const { conversations, error } = useConversations();
  const { overview } = useFriends();
  const [picking, setPicking] = useState(false);
  const online = usePresenceMap();
  const now = new Date();
  const started = conversations?.filter((c) => c.last) ?? [];
  const presenceOf = (id: string) => online[id.toLowerCase()] ?? "offline";
  return (
    <MyPage title="Mensagens" current="mensagens">
      <Card main>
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
            <Stripe key={c.peer.id} index={i}>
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
          ))}
        </View>
      </Card>
    </MyPage>
  );
}

const styles = StyleSheet.create({ head: { flexDirection: "row", alignItems: "center", gap: space.md, paddingRight: space.xl }, grow: { flex: 1 } });
