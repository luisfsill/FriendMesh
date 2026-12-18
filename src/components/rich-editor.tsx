import { type ComponentRef, useRef, useState } from "react";
import { Image, Pressable, StyleSheet, TextInput, View } from "react-native";

import type { PickedImage } from "@/domain/photos";
import { EMOJIS, MAX_SCRAP, plainLength, RICH_COLORS, richProblem, wrapSelection } from "@/domain/rich-text";
import { HIT, radius, space, useInputType, useTheme, useWide } from "@/theme";

import { AppText } from "./app-text";
import { ErrorLine } from "./load";
import { SmallButton } from "./small-button";

interface Props {
  /** Nome do campo para leitores de tela e texto de fundo. */
  label: string;
  submit: string;
  initial?: string;
  /** Rejeita com a mensagem do servidor; o texto fica no campo. */
  onSubmit: (text: string, image: PickedImage | null) => Promise<void>;
  /** Deixa escolher uma foto. */
  onPickImage?: () => Promise<PickedImage | null>;
  onCancel?: () => void;
  autoFocus?: boolean;
  /** Limite de caracteres visíveis. */
  max?: number;
}

type Tool = { label: string; text: string; style?: object; tag: "b" | "i" | "u" };
const TOOLS: readonly Tool[] = [
  { label: "Negrito", text: "B", tag: "b", style: { fontWeight: "700" } },
  { label: "Itálico", text: "I", tag: "i", style: { fontStyle: "italic" } },
  { label: "Sublinhado", text: "U", tag: "u", style: { textDecorationLine: "underline" } },
];

/** Caixa de escrever recado, depoimento ou mensagem de fórum, com a barrinha de formatação. */
export function RichEditor({ label, submit, initial = "", onSubmit, onPickImage, onCancel, autoFocus, max = MAX_SCRAP }: Props) {
  const { colors } = useTheme();
  const type = useInputType();
  const wide = useWide();
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  const [text, setText] = useState(initial);
  const [sel, setSel] = useState({ start: initial.length, end: initial.length });
  const [panel, setPanel] = useState<"cor" | "emoji" | null>(null);
  const [image, setImage] = useState<PickedImage | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const left = max - plainLength(text);

  const apply = (next: { text: string; cursor: number }) => {
    setText(next.text);
    setSel({ start: next.cursor, end: next.cursor });
    field.current?.focus();
    // Depois de o campo receber o texto novo, o cursor vai para dentro da marcação.
    requestAnimationFrame(() => field.current?.setSelection?.(next.cursor, next.cursor));
  };
  /** A seleção na hora do toque. Na web vem do próprio campo: o evento de seleção nem sempre chega a tempo. */
  const selection = () => {
    const el = field.current as unknown as { selectionStart?: number; selectionEnd?: number } | null;
    return typeof el?.selectionStart === "number" && typeof el.selectionEnd === "number" ? { start: el.selectionStart, end: el.selectionEnd } : sel;
  };
  const insert = (piece: string) => {
    const at = selection();
    apply({ text: text.slice(0, at.start) + piece + text.slice(at.end), cursor: at.start + piece.length });
  };

  const send = async () => {
    const problem = max === MAX_SCRAP ? richProblem(text, image !== null) : text.trim() === "" ? "Escreva alguma coisa." : left < 0 ? `Texto muito longo (máx. ${max} caracteres).` : null;
    setError(problem);
    if (problem || busy) return;
    setBusy(true);
    try {
      await onSubmit(text.trim(), image);
      setText("");
      setImage(null);
      setPanel(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const tool = { minWidth: wide ? 28 : HIT - 6, minHeight: wide ? 26 : HIT - 8, borderColor: colors.separator };
  // Emoji precisa de mais tamanho que letra para dar para reconhecer.
  const face = { minWidth: wide ? 34 : HIT, minHeight: wide ? 32 : HIT, borderColor: colors.separator };
  return (
    <View style={styles.wrap}>
      <View style={styles.tools} accessibilityRole="toolbar">
        {TOOLS.map((t) => (
          <Pressable key={t.tag} accessibilityRole="button" accessibilityLabel={t.label} onPress={() => apply(wrapSelection(text, selection(), t.tag))} style={[styles.tool, tool]}>
            <AppText variant="footnote" style={t.style}>
              {t.text}
            </AppText>
          </Pressable>
        ))}
        <Pressable accessibilityRole="button" accessibilityLabel="Cor do texto" accessibilityState={{ expanded: panel === "cor" }} onPress={() => setPanel(panel === "cor" ? null : "cor")} style={[styles.tool, tool]}>
          <AppText variant="footnote" color="pinkText" style={styles.bold}>
            A
          </AppText>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Emoticons" accessibilityState={{ expanded: panel === "emoji" }} onPress={() => setPanel(panel === "emoji" ? null : "emoji")} style={[styles.tool, tool]}>
          <AppText variant="footnote">🙂</AppText>
        </Pressable>
      </View>
      {panel === "cor" && (
        <View style={styles.tools}>
          {Object.entries(RICH_COLORS).map(([name, hex]) => (
            <Pressable key={name} accessibilityRole="button" accessibilityLabel={`Texto ${name}`} onPress={() => apply(wrapSelection(text, selection(), "cor", name))} style={[styles.tool, tool]}>
              <View style={[styles.swatch, { backgroundColor: hex }]} />
            </Pressable>
          ))}
        </View>
      )}
      {panel === "emoji" && (
        <View style={styles.tools}>
          {EMOJIS.map((emoji) => (
            <Pressable key={emoji} accessibilityRole="button" accessibilityLabel={`Emoticon ${emoji}`} onPress={() => insert(emoji)} style={[styles.tool, face]}>
              <AppText style={styles.face}>{emoji}</AppText>
            </Pressable>
          ))}
        </View>
      )}
      <TextInput
        ref={field}
        value={text}
        onChangeText={setText}
        onSelectionChange={(e) => setSel(e.nativeEvent.selection)}
        multiline
        autoFocus={autoFocus}
        placeholder={label}
        placeholderTextColor={colors.secondaryLabel}
        accessibilityLabel={label}
        style={[type, styles.field, { color: colors.label, borderColor: colors.edge, backgroundColor: colors.surface }]}
      />
      {image && (
        <View style={styles.photo}>
          <Image source={{ uri: image.uri }} style={[styles.thumb, { backgroundColor: colors.cell }]} accessibilityLabel="Foto escolhida" />
          <SmallButton label="tirar foto" onPress={() => setImage(null)} />
        </View>
      )}
      <View style={styles.buttons}>
        <SmallButton label={submit} strong onPress={() => void send()} loading={busy} />
        {onPickImage && !image && <SmallButton label="adicionar foto" onPress={() => void onPickImage().then((picked) => picked && setImage(picked))} />}
        {onCancel && <SmallButton label="cancelar" onPress={onCancel} />}
        {left < 200 && (
          <AppText variant="footnote" color={left < 0 ? "danger" : "secondaryLabel"}>
            {left}
          </AppText>
        )}
      </View>
      <ErrorLine text={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs + 2 },
  tools: { flexDirection: "row", flexWrap: "wrap", gap: 3 },
  tool: { alignItems: "center", justifyContent: "center", borderWidth: 1, borderRadius: radius.sm, backgroundColor: "#F7F9FC" },
  swatch: { width: 12, height: 12, borderRadius: 2 },
  bold: { fontWeight: "700" },
  face: { fontSize: 18, lineHeight: 28 },
  field: { minHeight: 70, borderWidth: 1, borderRadius: radius.sm, padding: space.sm, textAlignVertical: "top" },
  photo: { flexDirection: "row", alignItems: "center", gap: space.md },
  thumb: { width: 64, height: 64 },
  buttons: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: space.sm },
});
