import { type ComponentRef, useEffect, useRef, useState } from "react";
import { Platform, Pressable, type PressableStateCallbackType, StyleSheet, View } from "react-native";

import type { ChatStatus } from "@/domain/access";
import { radius, space, useTheme } from "@/theme";

import { AppText } from "./app-text";
import { PRESENCE_COLORS } from "./avatar";

const OPTIONS: readonly { value: ChatStatus; label: string; detail: string; color: string }[] = [
  { value: "online", label: "Disponível", detail: "Seus amigos veem você online.", color: PRESENCE_COLORS.online },
  { value: "away", label: "Ausente", detail: "Online, mas sem responder agora.", color: PRESENCE_COLORS.away },
  { value: "invisible", label: "Invisível", detail: "Você aparece offline para todos.", color: PRESENCE_COLORS.invisible },
];

/** "Meu status": o botão com a bolinha e, ao tocar, a lista logo embaixo (Disponível, Ausente, Invisível). Clicar fora fecha. */
export function StatusMenu({ current, busy, onPick }: { current: ChatStatus; busy: boolean; onPick: (status: ChatStatus) => void }) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const box = useRef<ComponentRef<typeof View>>(null);
  const now = OPTIONS.find((o) => o.value === current) ?? OPTIONS[0];
  useEffect(() => {
    if (!open || Platform.OS !== "web") return;
    const outside = (e: PointerEvent) => {
      const node = box.current as unknown as HTMLElement | null;
      if (node && !node.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  return (
    <View ref={box} style={styles.wrap}>
      <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`Meu status: ${now.label}. Trocar`} hitSlop={6} style={styles.button}>
        <View style={[styles.dot, { backgroundColor: now.color }]} />
        <AppText variant="footnote" color="accentText">{`${now.label} ${open ? "▴" : "▾"}`}</AppText>
      </Pressable>
      {open && (
        <View accessibilityRole="menu" style={[styles.menu, { backgroundColor: colors.surface, borderColor: colors.edge }]}>
          {OPTIONS.map((o) => (
            <Pressable
              key={o.value}
              disabled={busy}
              onPress={() => {
                setOpen(false);
                if (o.value !== current) onPick(o.value);
              }}
              accessibilityRole="menuitem"
              accessibilityState={{ selected: o.value === current, disabled: busy }}
              accessibilityLabel={`${o.label}. ${o.detail}`}
              style={(state: PressableStateCallbackType & { hovered?: boolean }) => [styles.option, { backgroundColor: state.hovered || o.value === current ? colors.zebra : "transparent" }]}>
              <View style={[styles.dot, { backgroundColor: o.color }]} />
              <View style={styles.grow}>
                <AppText variant="footnote" style={o.value === current && styles.bold}>
                  {o.label}
                </AppText>
                <AppText variant="caption" color="secondaryLabel">
                  {o.detail}
                </AppText>
              </View>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Acima da lista que vem depois, para o menu aberto ficar por cima dela.
  wrap: { zIndex: 20 },
  button: { flexDirection: "row", alignItems: "center", gap: space.xs },
  dot: { width: 10, height: 10, borderRadius: radius.pill },
  menu: { position: "absolute", top: "100%", left: 0, marginTop: 6, width: 250, borderWidth: 1, borderRadius: radius.md, paddingVertical: 4, boxShadow: "0 6px 16px rgba(30, 60, 110, 0.22)" },
  option: { flexDirection: "row", alignItems: "center", gap: space.sm, paddingHorizontal: space.md, paddingVertical: space.sm },
  grow: { flex: 1 },
  bold: { fontWeight: "700" },
});
