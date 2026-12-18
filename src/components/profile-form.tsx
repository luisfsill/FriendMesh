import { type ComponentRef, type Ref, useEffect, useRef, useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";

import type { MyDetails } from "@/domain/pages";
import { birthdayLabel } from "@/domain/person";
import { defaultVisibility, EDIT_PARTS, filledIn, partFields, SENSITIVE } from "@/domain/profile-fields";
import { radius, space, useLayout, useTheme, useWide } from "@/theme";

import { AppText } from "./app-text";
import { FieldEditor } from "./field-editor";
import { ErrorLine } from "./load";
import { SmallButton } from "./small-button";

type Box = ComponentRef<typeof View>;

/** O título de uma parte, com quantos itens já têm resposta. `side`: na coluna da esquerda; senão, abre a parte embaixo dele. */
function PartButton({ title, count, on, side, onPress, ref }: { title: string; count: string; on: boolean; side: boolean; onPress: () => void; ref: Ref<Box> }) {
  const { colors } = useTheme();
  const wide = useWide();
  return (
    <Pressable
      ref={ref}
      accessibilityRole={side ? "tab" : "button"}
      accessibilityState={side ? { selected: on } : { expanded: on }}
      aria-selected={side ? on : undefined}
      aria-expanded={side ? undefined : on}
      accessibilityLabel={`${title}, ${count} preenchidos`}
      onPress={onPress}
      style={[styles.part, { minHeight: wide ? 30 : 44, backgroundColor: on ? colors.accent : colors.fill }]}>
      <AppText style={[styles.grow, on && styles.bold]} color={on ? "onAccent" : "accentText"}>
        {title}
      </AppText>
      <AppText variant="footnote" color={on ? "onAccent" : "secondaryLabel"}>
        {count}
      </AppText>
    </Pressable>
  );
}

/** Sair com mudanças por salvar: o navegador pergunta antes. */
function useLeaveWarning(unsaved: boolean) {
  useEffect(() => {
    if (!unsaved || typeof window === "undefined" || !window.addEventListener) return;
    const ask = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [unsaved]);
}

/** A parte aberta. Fechar uma e abrir outra muda a altura da página: `go` leva também o foco e a tela até o começo da parte nova. */
function useOpenPart(side: boolean) {
  const [open, setOpen] = useState<number | null>(0);
  const heads = useRef<(Box | null)[]>([]);
  const title = useRef<Box>(null);
  const moved = useRef(false);
  useEffect(() => {
    if (!moved.current || open === null || Platform.OS !== "web") return;
    moved.current = false;
    const head = heads.current[open] as unknown as HTMLElement | null;
    head?.focus({ preventScroll: true });
    (side ? (title.current as unknown as HTMLElement | null) : head)?.scrollIntoView({ block: "nearest" });
  }, [open, side]);
  const go = (next: number | null) => {
    moved.current = true;
    setOpen(next);
  };
  const headRef = (i: number) => (node: Box | null) => {
    heads.current[i] = node;
  };
  // No computador sempre há uma parte aberta.
  return { part: side ? (open ?? 0) : open, go, headRef, title };
}

interface Props {
  initial: MyDetails;
  busy: boolean;
  error: string | null;
  /** Devolve se salvou. */
  onSave: (details: MyDetails["details"], visibility: MyDetails["visibility"]) => Promise<boolean>;
}

/** Os campos do perfil em partes, uma aberta por vez. No computador as partes ficam à esquerda; abaixo disso, cada uma abre no lugar. */
export function ProfileForm({ initial, busy, error, onSave }: Props) {
  const { colors } = useTheme();
  const side = useLayout() === "desktop";
  const { part, go, headRef, title } = useOpenPart(side);
  const [details, setDetails] = useState(initial.details);
  const [visibility, setVisibility] = useState(initial.visibility);
  const [state, setState] = useState<"igual" | "mudou" | "enviando" | "salvo">("igual");
  const unsaved = state === "mudou" || state === "enviando";
  const dates: Record<string, string> = {
    aniversario: birthdayLabel(initial.birthDate?.slice(5) ?? null) ?? "",
    idade: initial.birthDate ? "calculada pela data de nascimento" : "",
  };

  useLeaveWarning(unsaved);

  const save = () => {
    setState("enviando");
    void onSave(details, visibility).then((ok) => setState((now) => (now === "enviando" ? (ok ? "salvo" : "mudou") : now)));
  };

  const count = (i: number) => `${filledIn(i, { ...details, ...dates })} de ${partFields(i).length}`;
  const button = (i: number) => (
    <PartButton
      key={EDIT_PARTS[i].title}
      ref={headRef(i)}
      title={EDIT_PARTS[i].title}
      count={count(i)}
      on={i === part}
      side={side}
      onPress={() => go(i === part && !side ? null : i)}
    />
  );
  const body = (i: number) => {
    const fields = partFields(i);
    return (
      <>
        {fields.some((f) => SENSITIVE.has(f.key)) && (
          <AppText variant="footnote" color="secondaryLabel" style={styles.note}>
            Dados sensíveis: só preencha se quiser. Começam visíveis só para amigos.
          </AppText>
        )}
        {fields.map((f, row) => (
          <FieldEditor
            key={f.key}
            field={f}
            value={details[f.key] ?? ""}
            fixed={dates[f.key]}
            visibility={visibility[f.key] ?? defaultVisibility(f.key)}
            inline={side}
            odd={row % 2 === 1}
            onValue={(t) => {
              setDetails({ ...details, [f.key]: t });
              setState("mudou");
            }}
            onVisibility={(v) => {
              setVisibility({ ...visibility, [f.key]: v });
              setState("mudou");
            }}
          />
        ))}
        <View style={styles.save}>
          <SmallButton label="salvar perfil" strong disabled={!unsaved} loading={busy} onPress={save} />
          {i + 1 < EDIT_PARTS.length && <SmallButton label={`próxima parte: ${EDIT_PARTS[i + 1].title} »`} onPress={() => go(i + 1)} />}
          <AppText variant="footnote" color={state === "salvo" ? "successText" : "warm"} accessibilityLiveRegion="polite">
            {state === "salvo" ? "Salvo." : unsaved ? "Há mudanças por salvar." : ""}
          </AppText>
          <ErrorLine text={error} />
        </View>
      </>
    );
  };

  if (!side) {
    return (
      <View style={styles.list}>
        {EDIT_PARTS.map((p, i) => (
          <View key={p.title}>
            {button(i)}
            {i === part && <View style={[styles.opened, { borderColor: colors.accent }]}>{body(i)}</View>}
          </View>
        ))}
      </View>
    );
  }
  const now = part ?? 0;
  return (
    <View style={styles.sides}>
      <View accessibilityRole="tablist" aria-label="Partes do perfil" style={styles.parts}>
        {EDIT_PARTS.map((_, i) => button(i))}
      </View>
      <View style={styles.form}>
        <View ref={title} style={[styles.title, { borderColor: colors.accent }]}>
          <AppText variant="title3" accessibilityRole="header" aria-level={2} style={styles.grow}>
            {EDIT_PARTS[now].title}
          </AppText>
          <AppText variant="footnote" color="secondaryLabel" style={styles.who}>
            quem vê
          </AppText>
        </View>
        {body(now)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  part: { flexDirection: "row", alignItems: "center", gap: space.sm, paddingVertical: 6, paddingHorizontal: space.md, borderRadius: radius.sm },
  grow: { flexGrow: 1, flexShrink: 1 },
  bold: { fontWeight: "700" },
  list: { gap: 3 },
  opened: { borderWidth: 1, borderTopWidth: 0, paddingHorizontal: space.md, paddingBottom: space.md },
  sides: { flexDirection: "row", gap: space.xl, paddingTop: space.xs },
  parts: { width: 200, gap: 2 },
  form: { flexGrow: 1, flexShrink: 1, flexBasis: 0, maxWidth: 820 },
  title: { flexDirection: "row", alignItems: "flex-end", borderBottomWidth: 2, paddingBottom: 5 },
  // A largura de "quem vê" mais o respiro da linha, para o texto cair em cima da coluna.
  who: { width: 120 },
  note: { paddingVertical: space.sm },
  save: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: space.md, paddingTop: space.lg },
});
