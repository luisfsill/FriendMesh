import { type ComponentRef, type ReactNode, type Ref, useEffect, useRef, useState } from "react";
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

export type DetailsChange = Pick<MyDetails, "details" | "visibility">;

interface Props {
  initial: MyDetails;
  /** A primeira parte, "foto e nome", que quem usa o formulário desenha e guarda. */
  identity: { count: string; changed: boolean; problem: string | null; content: ReactNode };
  busy: boolean;
  error: string | null;
  /** Recebe os campos, ou null se só a primeira parte mudou. Devolve se salvou. */
  onSave: (change: DetailsChange | null) => Promise<boolean>;
}

const TITLES = ["foto e nome", ...EDIT_PARTS.map((p) => p.title)];

/** Os campos do perfil em partes, uma aberta por vez. No computador as partes ficam à esquerda; abaixo disso, cada uma abre no lugar. */
export function ProfileForm({ initial, identity, busy, error, onSave }: Props) {
  const { colors } = useTheme();
  const side = useLayout() === "desktop";
  const { part, go, headRef, title } = useOpenPart(side);
  const [details, setDetails] = useState(initial.details);
  const [visibility, setVisibility] = useState(initial.visibility);
  const [state, setState] = useState<"igual" | "mudou" | "enviando" | "salvo">("igual");
  const unsaved = state === "mudou" || state === "enviando" || identity.changed;
  const dates: Record<string, string> = {
    aniversario: birthdayLabel(initial.birthDate?.slice(5) ?? null) ?? "",
    idade: initial.birthDate ? "calculada pela data de nascimento" : "",
  };

  useLeaveWarning(unsaved);

  const save = () => {
    const before = state;
    setState("enviando");
    // Se a pessoa mexeu em algo enquanto enviava, continua "mudou".
    void onSave(before === "mudou" ? { details, visibility } : null).then((ok) => setState((now) => (now === "enviando" ? (ok ? "salvo" : before) : now)));
  };

  const count = (i: number) => (i === 0 ? identity.count : `${filledIn(i - 1, { ...details, ...dates })} de ${partFields(i - 1).length}`);
  const message = identity.problem ?? (unsaved ? "Há mudanças por salvar." : state === "salvo" ? "Salvo." : "");
  const button = (i: number) => (
    <PartButton
      key={TITLES[i]}
      ref={headRef(i)}
      title={TITLES[i]}
      count={count(i)}
      on={i === part}
      side={side}
      onPress={() => go(i === part && !side ? null : i)}
    />
  );
  const body = (i: number) => {
    const fields = i === 0 ? [] : partFields(i - 1);
    return (
      <>
        {i === 0 && identity.content}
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
          <SmallButton label="salvar perfil" strong disabled={!unsaved || identity.problem !== null} loading={busy} onPress={save} />
          {i + 1 < TITLES.length && <SmallButton label={`próxima parte: ${TITLES[i + 1]} »`} onPress={() => go(i + 1)} />}
          <AppText variant="footnote" color={message === "Salvo." ? "successText" : "warm"} accessibilityLiveRegion="polite">
            {message}
          </AppText>
          <ErrorLine text={error} />
        </View>
      </>
    );
  };

  if (!side) {
    return (
      <View style={styles.list}>
        {TITLES.map((t, i) => (
          <View key={t}>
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
        {TITLES.map((_, i) => button(i))}
      </View>
      <View style={styles.form}>
        <View ref={title} style={[styles.title, { borderColor: colors.accent }]}>
          <AppText variant="title3" accessibilityRole="header" aria-level={2} style={styles.grow}>
            {TITLES[now]}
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
