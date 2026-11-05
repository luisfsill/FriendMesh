import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { type ComponentProps, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { Easing, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/app-text";
import { PresenceAvatar } from "@/components/avatar";
import { ChatBubble } from "@/components/chat-bubble";
import { ChatComposer } from "@/components/chat-composer";
import { ShakeView } from "@/components/shake-view";
import { DANCE_MS, StickerDance } from "@/components/sticker-dance";
import { SwipeToReply } from "@/components/swipe-to-reply";
import { shakeWater } from "@/components/water-backdrop";
import { groupByDay, type Message, nudgeWaitMs, quoteOf, seenMessageId } from "@/domain/chat";
import { playNudge } from "@/services/sound";
import { useAccess } from "@/state/access";
import { useConversation, useConversations } from "@/state/use-chat";
import { useFriends } from "@/state/use-friends";
import { useKeyboard } from "@/state/use-keyboard";
import { useNudgeShake } from "@/state/use-nudge-shake";
import { usePresence } from "@/state/use-online";
import { useStickerDance } from "@/state/use-sticker-dance";
import { confirm } from "@/state/use-sign-out";
import { Icon } from "@/components/icon";
import { HIT, MAX_WIDTH, pinned, space, useTheme } from "@/theme";

const web = Platform.OS === "web";
/** The header row: the 48pt photo plus its vertical padding, and the hairline under it. */
const HEADER_ROW = 48 + space.xs * 2 + 1;
/** Web: room above the header, so the photo starts below the iPhone's blur (about 70pt from the top on iOS 26). */
const WEB_TOP = space.md;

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

const goBack = () => (router.canGoBack() ? router.back() : router.replace("/conversas"));

/** The chat's own top bar, like a direct message: back to the list, then the friend (opens the profile). */
function ChatHeader({ id, peer }: { id: string; peer: { name: string; avatarUrl: string | null } | undefined }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.header, { borderColor: colors.separator }]}>
      <Pressable onPress={goBack} accessibilityRole="button" accessibilityLabel="Voltar para Conversas" hitSlop={8} style={({ pressed }) => [styles.back, { opacity: pressed ? 0.6 : 1 }]}>
        <Icon ios="chevron.left" android="chevron_left" size={26} color={colors.accent} />
      </Pressable>
      <PeerTitle id={id} peer={peer} />
    </View>
  );
}

/** Photo and name (opens the profile). */
function PeerTitle({ id, peer }: { id: string; peer: { name: string; avatarUrl: string | null } | undefined }) {
  const presence = usePresence(id);
  return (
    <Pressable
      onPress={() => router.push(`/perfil/${id}`)}
      accessibilityRole="link"
      accessibilityLabel={`${peer?.name ?? "Perfil"}. Abrir perfil`}
      style={({ pressed }) => [styles.title, { opacity: pressed ? 0.6 : 1 }]}>
      <PresenceAvatar url={peer?.avatarUrl ?? null} size={48} presence={presence} />
      <AppText variant="headline" numberOfLines={1} style={styles.grow}>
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

/** The error or notice line, then the composer, or a line when the friendship ended. */
function Footer({ status, failed, ended, composer }: { status: string | null; failed: boolean; ended: boolean; composer: ComponentProps<typeof ChatComposer> }) {
  return (
    <>
      {status && (
        <AppText variant="footnote" color={failed ? "danger" : "secondaryLabel"} accessibilityLiveRegion="polite">
          {status}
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
function useLockedPage() {
  // Only while the chat is the screen in front: a profile opened on top must scroll again.
  useFocusEffect(
    useCallback(() => {
      if (!web) return;
      const root = document.documentElement;
      const before = root.style.overflow;
      root.style.overflow = "hidden";
      return () => {
        root.style.overflow = before;
      };
    }, []),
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
 * here sound and shake the whole screen, the header and the chat (ShakeView) and, on the web, the water behind them.
 */
function useShakes(peer: string, messages: readonly Message[], onScreen: boolean) {
  const [sent, setSent] = useState(0);
  const shakes = useNudgeShake(peer, messages, onScreen) + sent;
  useEffect(() => {
    if (shakes === 0) return;
    playNudge();
    shakeWater();
  }, [shakes]);
  return { shakes, sentNudge: () => setSent((n) => n + 1) };
}

/** Web: the header sits in the page and the fixed box starts below it, as when it was the stack header. */
function WebHeader({ shakes, children }: { shakes: number; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  if (!web) return null;
  return (
    <ShakeView trigger={shakes} style={[styles.bar, { paddingTop: insets.top + WEB_TOP }]}>
      {children}
    </ShakeView>
  );
}

/**
 * Web: the chat box below the header (the status bar plus one header row), down to the bottom of the window or, with
 * the keyboard up, of the visible part of the page (so the composer sits right above the keys); native: the whole screen.
 */
function boxStyle(inset: number, keyboard: { shown: boolean; top: number; height: number }) {
  if (!web) return null;
  const top = inset + WEB_TOP + HEADER_ROW;
  return [styles.web, keyboard.shown ? { top: keyboard.top + top, height: keyboard.height - top } : { top, bottom: 0 }];
}
const columnTop = (inset: number) => (web ? 0 : inset);

export default function ChatScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = params.id.toLowerCase();
  const me = useAccess().profile?.id ?? null;
  const { conversation, peer } = usePeer(id);
  const chat = useConversation(id);
  const { messages, peerReadAt, typing, onScreen, error, send, loadOlder, setTyping, report } = chat;
  const { dance, done } = useStickerDance(id, messages, DANCE_MS);
  const [notice, setNotice] = useState<string | null>(null);
  const [reply, setReply] = useState<Message | null>(null);
  const since = useRef(new Date().toISOString()).current;
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboard();
  useLockedPage();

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

  const reportMessage = (m: Message) =>
    confirm("Denunciar mensagem?", "A mensagem vai para a equipe do Habitus.", "Denunciar", () => {
      report(m.id).then(
        () => setNotice("Mensagem denunciada."),
        () => setNotice(null),
      );
    });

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
  const header = <ChatHeader id={id} peer={peer} />;
  return (
    <View style={styles.root}>
      <WebHeader shakes={shakes}>{header}</WebHeader>
      <View style={[styles.root, boxStyle(insets.top, keyboard)]}>
        <ShakeView trigger={shakes} style={styles.root}>
          {/* Android is edge to edge (the window does not resize), so it pads for the keyboard too. */}
          <KeyboardAvoidingView style={[styles.column, { paddingTop: columnTop(insets.top) }]} behavior="padding">
            {!web && header}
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
                  <RowView row={item} me={me} peerName={first} seen={seen} since={since} quoteFor={quoteFor} onReply={setReply} onReport={reportMessage} />
                )}
              />
            </GestureHandlerRootView>
            <View style={[styles.bottom, { paddingBottom: room }]}>
              {typing && (
                <AppText variant="caption" color="secondaryLabel" accessibilityLiveRegion="polite">
                  {`${peer?.name.split(" ")[0] ?? "Seu amigo"} está digitando…`}
                </AppText>
              )}
              <Footer status={error ?? notice} failed={error !== null} ended={conversation?.friends === false} composer={composer} />
            </View>
          </KeyboardAvoidingView>
        </ShakeView>
        {dance && <StickerDance key={dance.key} id={dance.id} onDone={done} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  // The web page scrolls the document; the chat instead fills the window below the header and scrolls only its own list.
  web: { ...pinned, left: 0, right: 0 },
  bar: { width: "100%", maxWidth: MAX_WIDTH, alignSelf: "center" },
  column: { flex: 1, width: "100%", maxWidth: MAX_WIDTH, alignSelf: "center" },
  list: { paddingHorizontal: space.lg, paddingVertical: space.sm, gap: space.xs },
  day: { paddingVertical: space.sm },
  header: { flexDirection: "row", alignItems: "center", gap: space.xs, paddingHorizontal: space.sm, paddingVertical: space.xs, borderBottomWidth: StyleSheet.hairlineWidth },
  back: { minWidth: HIT, minHeight: HIT, alignItems: "center", justifyContent: "center" },
  title: { flex: 1, flexDirection: "row", alignItems: "center", gap: space.sm, minHeight: HIT },
  grow: { flex: 1 },
  bottom: { paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.xs },
  ended: { paddingVertical: space.md },
});
