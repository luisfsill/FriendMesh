import { Redirect, router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { type ComponentProps, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { Easing, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/app-text";
import { Avatar } from "@/components/avatar";
import { ChatBubble } from "@/components/chat-bubble";
import { ChatComposer } from "@/components/chat-composer";
import { ShakeView } from "@/components/shake-view";
import { DANCE_MS, StickerDance } from "@/components/sticker-dance";
import { SwipeToReply } from "@/components/swipe-to-reply";
import { groupByDay, type Message, nudgeWaitMs, quoteOf, seenMessageId } from "@/domain/chat";
import { playNudge } from "@/services/sound";
import { useAccess } from "@/state/access";
import { useConversation, useConversations } from "@/state/use-chat";
import { useFriends } from "@/state/use-friends";
import { useKeyboard } from "@/state/use-keyboard";
import { useNudgeShake } from "@/state/use-nudge-shake";
import { usePageTitle } from "@/state/use-page-title";
import { useStickerDance } from "@/state/use-sticker-dance";
import { askReport } from "@/state/use-report";
import { Icon } from "@/components/icon";
import { HIT, pinned, space, useLayout, useTheme, useWide } from "@/theme";

const web = Platform.OS === "web";
/** Altura da barra azul: no computador a conversa abre embaixo dela; no celular, por cima de tudo. */
const BAR = 36;

type Row = { key: string; day: string } | { key: string; message: Message };
type Quote = { name: string; text: string };

// A new message slides up from under the composer (the list is inverted, so "down" starts below).
const ENTER = FadeInDown.duration(220).easing(Easing.out(Easing.cubic));

/** Oldest first, as day headers and messages, reversed for the inverted list (newest at the bottom). */
function rowsOf(messages: Message[]): Row[] {
  const rows: Row[] = [];
  for (const g of groupByDay(messages, new Date())) {
    rows.push({ key: `day:${g.day}`, day: g.label });
    for (const m of g.messages) rows.push({ key: m.id, message: m });
  }
  return rows.reverse();
}

const goBack = () => (router.canGoBack() ? router.back() : router.replace("/mensagens"));

/** The chat's own top bar, like a direct message: back to the list (not beside it, on the computer), then the friend. */
function ChatHeader({ id, peer, embedded }: { id: string; peer: { name: string; avatarUrl: string | null } | undefined; embedded: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.header, { backgroundColor: colors.barDeep }, embedded && styles.embeddedHeader]}>
      {!embedded && <Pressable onPress={goBack} accessibilityRole="button" accessibilityLabel="Voltar para Mensagens" hitSlop={8} style={({ pressed }) => [styles.back, { opacity: pressed ? 0.6 : 1 }]}>
        <Icon ios="chevron.left" android="chevron_left" size={24} color={colors.onAccent} />
      </Pressable>}
      <PeerTitle id={id} peer={peer} />
    </View>
  );
}

/** Photo and name (opens the profile). */
function PeerTitle({ id, peer }: { id: string; peer: { name: string; avatarUrl: string | null } | undefined }) {
  return (
    <Pressable
      onPress={() => router.push(`/perfil/${id}`)}
      accessibilityRole="link"
      accessibilityLabel={`${peer?.name ?? "Perfil"}. Abrir perfil`}
      style={({ pressed }) => [styles.title, { opacity: pressed ? 0.6 : 1 }]}>
      <Avatar url={peer?.avatarUrl ?? null} size={40} />
      <AppText variant="headline" color="onAccent" numberOfLines={1} style={styles.grow}>
        {peer?.name ?? ""}
      </AppText>
    </Pressable>
  );
}

interface RowProps {
  row: Row;
  me: string | null;
  peerName?: string;
  seen: string | null;
  /** Messages after this moment slide in; the history loaded with the screen does not. */
  since: string;
  quoteFor: (m: Message) => Quote | null;
  onReply: (m: Message) => void;
  onReport: (m: Message) => void;
}

/** A day header, or a message (swipe right to answer it) with "Visto" under the last one the friend read. */
function RowView({ row, me, peerName, seen, since, quoteFor, onReply, onReport }: RowProps) {
  if ("day" in row) {
    return (
      <AppText variant="caption" color="secondaryLabel" align="center" style={styles.day} accessibilityRole="header">
        {row.day}
      </AppText>
    );
  }
  const m = row.message;
  const mine = m.sender === me;
  const bubble = <ChatBubble message={m} mine={mine} peerName={peerName} quote={quoteFor(m)} onLongPress={mine ? undefined : () => onReport(m)} />;
  // Mine slides in while pending; the confirmed row that replaces it (new key) must not slide in again.
  const fresh = m.createdAt > since && (!mine || m.pending);
  return (
    <Animated.View entering={fresh ? ENTER : undefined}>
      {m.kind === "nudge" ? bubble : <SwipeToReply onReply={() => onReply(m)}>{bubble}</SwipeToReply>}
      {m.id === seen && (
        <AppText variant="caption" color="secondaryLabel" align="right">
          Visto
        </AppText>
      )}
    </Animated.View>
  );
}

/** The error line, then the composer, or a line when the friendship ended. */
function Footer({ error, ended, composer }: { error: string | null; ended: boolean; composer: ComponentProps<typeof ChatComposer> }) {
  return (
    <>
      {error && (
        <AppText variant="footnote" color="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      )}
      {ended ? (
        <AppText variant="subheadline" color="secondaryLabel" align="center" style={styles.ended}>
          Vocês não são mais amigos.
        </AppText>
      ) : (
        <ChatComposer {...composer} />
      )}
    </>
  );
}

/** Web: the document must not scroll under the chat, or a wheel outside the list moves the page instead. */
function useLockedPage(lock: boolean) {
  // Only while the chat is the screen in front: a profile opened on top must scroll again.
  useFocusEffect(
    useCallback(() => {
      if (!web || !lock) return;
      const root = document.documentElement;
      const before = root.style.overflow;
      root.style.overflow = "hidden";
      return () => {
        root.style.overflow = before;
      };
    }, [lock]),
  );
}

/** The conversation and who it is with; a friend with no messages yet is only in the friend list. */
function usePeer(id: string) {
  const { conversations } = useConversations();
  const { overview } = useFriends();
  const conversation = conversations?.find((c) => c.peer.id === id);
  return { conversation, peer: conversation?.peer ?? overview?.friends.find((f) => f.id.toLowerCase() === id) };
}

/**
 * Chamar atenção: the friend's nudge not shaken yet (live, or waiting since the chat was last open) and mine sent from
 * here sound and shake the whole chat, header included (ShakeView).
 */
function useShakes(peer: string, messages: readonly Message[], onScreen: boolean) {
  const [sent, setSent] = useState(0);
  const shakes = useNudgeShake(peer, messages, onScreen) + sent;
  useEffect(() => {
    if (shakes === 0) return;
    playNudge();
  }, [shakes]);
  return { shakes, sentNudge: () => setSent((n) => n + 1) };
}

/** Web: caixa presa à janela; com o teclado aberto, ocupa só a parte visível, para o campo ficar logo acima das teclas. */
function boxStyle(wide: boolean, keyboard: { shown: boolean; top: number; height: number }) {
  if (!web) return null;
  if (keyboard.shown) return [styles.web, { top: keyboard.top, height: keyboard.height }];
  return [styles.web, { top: wide ? BAR : 0, bottom: 0 }];
}

/** No computador a conversa abre ao lado da lista, em Mensagens; no celular, na tela inteira. */
export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  if (useLayout() === "desktop") return <Redirect href={{ pathname: "/mensagens", params: { com: id } }} />;
  return <ChatPanel id={id.toLowerCase()} />;
}

/** A conversa. `embedded`: dentro de Mensagens, ao lado da lista (que dá a altura), sem o botão de voltar. */
export function ChatPanel({ id, embedded = false }: { id: string; embedded?: boolean }) {
  const me = useAccess().profile?.id ?? null;
  const { conversation, peer } = usePeer(id);
  const chat = useConversation(id);
  const { messages, peerReadAt, typing, onScreen, error, send, loadOlder, setTyping } = chat;
  const { dance, done } = useStickerDance(id, messages, DANCE_MS);
  const [reply, setReply] = useState<Message | null>(null);
  const since = useRef(new Date().toISOString()).current;
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboard();
  const wide = useWide();
  const { colors } = useTheme();
  useLockedPage(!embedded);
  usePageTitle(peer ? `Conversa com ${peer.name}` : "Conversa");

  const { shakes, sentNudge } = useShakes(id, messages, onScreen);

  const rows = useMemo(() => rowsOf(messages), [messages]);
  const seen = me ? seenMessageId(messages, me, peerReadAt) : null;
  const wait = useMemo(() => (me ? nudgeWaitMs(messages, me, new Date()) : 0), [messages, me]);
  const first = peer?.name.split(" ")[0];
  const byId = useMemo(() => new Map(messages.map((m) => [m.id, m])), [messages]);
  const quote = (q: Message): Quote => ({ name: q.sender === me ? "Você" : first || "Seu amigo", text: quoteOf(q) });
  // shortcut: an answered message older than the loaded pages shows no text, only that it exists; load it on demand if that comes up.
  const quoteFor = (m: Message): Quote | null => {
    if (!m.replyTo) return null;
    const q = byId.get(m.replyTo);
    return q ? quote(q) : { name: "Mensagem anterior", text: "" };
  };
  // The quote clears as the message goes out and comes back if the send was refused.
  const sendAnswering = (kind: "text" | "sticker", body: string) => {
    const r = reply;
    setReply(null);
    return send(kind, body, r?.id ?? null).catch((e: unknown) => {
      setReply(r);
      throw e;
    });
  };

  const composer = {
    onSendText: (text: string) => sendAnswering("text", text),
    onSendSticker: (sticker: string) => sendAnswering("sticker", sticker),
    onNudge: () => send("nudge", "").then(sentNudge),
    nudgeWaitMs: wait,
    disabled: !me,
    onTyping: setTyping,
    reply: reply && quote(reply),
    onCancelReply: () => setReply(null),
  };
  // The keyboard padding (KeyboardAvoidingView) replaces the home indicator room.
  const room = keyboard.shown ? space.sm : insets.bottom + space.sm;
  const header = <ChatHeader id={id} peer={peer} embedded={embedded} />;
  return (
    <View style={embedded ? styles.embedded : [styles.root, { backgroundColor: colors.background }, boxStyle(wide, keyboard)]}>
      <ShakeView trigger={shakes} style={styles.root}>
        {/* O Android vai de borda a borda (a janela não encolhe), então também abre espaço para o teclado. */}
        <KeyboardAvoidingView style={[styles.column, { backgroundColor: colors.surface, paddingTop: wide ? 0 : insets.top }]} behavior="padding">
          {header}
          <GestureHandlerRootView style={styles.root}>
            <FlatList
              inverted
              data={rows}
              keyExtractor={(r) => r.key}
              onEndReached={() => void loadOlder()}
              onEndReachedThreshold={0.3}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.list}
              renderItem={({ item }) => (
                <RowView row={item} me={me} peerName={first} seen={seen} since={since} quoteFor={quoteFor} onReply={setReply} onReport={(m) => askReport("message", m.id, "esta mensagem")} />
              )}
            />
          </GestureHandlerRootView>
          <View style={[styles.bottom, { paddingBottom: room }]}>
            {typing && (
              <AppText variant="caption" color="secondaryLabel" accessibilityLiveRegion="polite">
                {`${peer?.name.split(" ")[0] ?? "Seu amigo"} está digitando…`}
              </AppText>
            )}
            <Footer error={error} ended={conversation?.friends === false} composer={composer} />
          </View>
        </KeyboardAvoidingView>
      </ShakeView>
      {dance && <StickerDance key={dance.key} id={dance.id} onDone={done} />}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  // The web page scrolls the document; the chat instead fills the window below the header and scrolls only its own list.
  web: { ...pinned, left: 0, right: 0 },
  column: { flex: 1, width: "100%" },
  list: { paddingHorizontal: space.lg, paddingVertical: space.sm, gap: space.xs },
  day: { paddingVertical: space.sm },
  header: { flexDirection: "row", alignItems: "center", gap: space.xs, paddingHorizontal: space.sm, paddingVertical: space.xs },
  embeddedHeader: { paddingLeft: space.md, borderTopRightRadius: 6 },
  embedded: { flex: 1, overflow: "hidden" },
  back: { minWidth: HIT, minHeight: HIT, alignItems: "center", justifyContent: "center" },
  title: { flex: 1, flexDirection: "row", alignItems: "center", gap: space.sm, minHeight: HIT },
  grow: { flex: 1 },
  bottom: { paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.xs },
  ended: { paddingVertical: space.md },
});
