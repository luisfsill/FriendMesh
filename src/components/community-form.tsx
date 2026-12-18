import { type ReactNode, useState } from "react";
import { Image, StyleSheet, View } from "react-native";

import { CATEGORIES } from "@/domain/community";
import type { PickedImage } from "@/domain/photos";
import { space, useLayout, useTheme } from "@/theme";

import { AppText } from "./app-text";
import { CommunityPhoto } from "./cells";
import { Checkbox } from "./checkbox";
import { ErrorLine } from "./load";
import { Select } from "./select";
import { SmallButton } from "./small-button";
import { TextField } from "./text-field";

export interface CommunityValues {
  name: string;
  description: string;
  category: string;
  city: string;
  photoUrl: string | null;
  entry: "open" | "moderated";
  content: "all" | "members";
  anonymous: boolean;
}

export const NEW_COMMUNITY: CommunityValues = { name: "", description: "", category: "", city: "", photoUrl: null, entry: "open", content: "all", anonymous: false };

interface Props {
  initial: CommunityValues;
  submit: string;
  busy: boolean;
  error: string | null;
  onPickImage: () => Promise<PickedImage | null>;
  onSubmit: (values: CommunityValues, image: PickedImage | null) => void;
}

const CHOICES = [{ value: "", label: "escolha uma categoria" }, ...CATEGORIES.map((c) => ({ value: c as string, label: c as string }))];

type Set = (patch: Partial<CommunityValues>) => void;

/** Uma regra: a pergunta em negrito e as respostas embaixo. */
function Rule({ title, radio, children }: { title: string; radio?: boolean; children: ReactNode }) {
  const tablet = useLayout() === "tablet";
  return (
    <View accessibilityRole={radio ? "radiogroup" : undefined} accessibilityLabel={radio ? title : undefined} style={[styles.rule, tablet && styles.half]}>
      <AppText variant="headline">{title}</AppText>
      {children}
    </View>
  );
}

function Rules({ values, set }: { values: CommunityValues; set: Set }) {
  return (
    <>
      <Rule radio title="Como as pessoas entram">
        <Checkbox round label="Pública: quem quiser entra na hora" checked={values.entry === "open"} onToggle={() => set({ entry: "open" })} />
        <Checkbox round label="Moderada: você aprova cada pedido" checked={values.entry === "moderated"} onToggle={() => set({ entry: "moderated" })} />
      </Rule>
      <Rule radio title="Quem lê o fórum">
        <Checkbox round label="Todos" checked={values.content === "all"} onToggle={() => set({ content: "all" })} />
        <Checkbox round label="Só membros" checked={values.content === "members"} onToggle={() => set({ content: "members" })} />
      </Rule>
      <Rule title="Mensagens anônimas">
        <Checkbox label="Aceitar no fórum" checked={values.anonymous} onToggle={() => set({ anonymous: !values.anonymous })} />
      </Rule>
    </>
  );
}

/** Formulário de criar e de editar comunidade: sobre ela de um lado, as regras do outro. */
export function CommunityForm({ initial, submit, busy, error, onPickImage, onSubmit }: Props) {
  const { colors } = useTheme();
  const layout = useLayout();
  const [values, setValues] = useState(initial);
  const [image, setImage] = useState<PickedImage | null>(null);
  const set: Set = (patch) => setValues((v) => ({ ...v, ...patch }));
  const phone = layout === "phone";
  const desktop = layout === "desktop";
  const line = { borderColor: colors.separator };
  return (
    <View style={styles.form}>
      <View style={desktop ? styles.sides : styles.form}>
        <View style={[phone ? styles.form : styles.about, desktop && styles.grow]}>
          <View style={phone ? styles.photoRow : styles.photo}>
            {image ? <Image source={{ uri: image.uri }} style={styles.picked} accessibilityLabel="Foto escolhida" /> : <CommunityPhoto url={values.photoUrl} size={SIDE} />}
            <SmallButton label={image || values.photoUrl ? "trocar foto" : "escolher foto"} onPress={() => void onPickImage().then((picked) => picked && setImage(picked))} />
          </View>
          <View style={[styles.fields, !phone && styles.grow]}>
            <TextField label="Nome" value={values.name} onChangeText={(t) => set({ name: t.slice(0, 60) })} autoCapitalize="sentences" />
            <View style={styles.pair}>
              <View style={[styles.field, phone && styles.whole]}>
                <AppText variant="footnote" color="secondaryLabel">
                  Categoria
                </AppText>
                <Select label="Categoria" value={values.category} options={CHOICES} onChange={(category) => set({ category })} />
              </View>
              <TextField label="Local (opcional)" value={values.city} onChangeText={(t) => set({ city: t.slice(0, 60) })} autoCapitalize="words" style={[styles.field, phone && styles.whole]} />
            </View>
            <TextField label="Descrição (opcional)" value={values.description} onChangeText={(t) => set({ description: t.slice(0, 5000) })} multiline autoCapitalize="sentences" />
          </View>
        </View>
        <View style={[styles.rules, desktop && [styles.side, line], layout === "tablet" && styles.across]}>
          <Rules values={values} set={set} />
        </View>
      </View>
      <View style={[styles.end, line]}>
        <ErrorLine text={error} />
        <SmallButton label={submit} strong loading={busy} onPress={() => onSubmit(values, image)} />
      </View>
    </View>
  );
}

/** Lado da foto no formulário. */
const SIDE = 120;

const styles = StyleSheet.create({
  form: { gap: space.lg },
  sides: { flexDirection: "row", gap: space.xl },
  about: { flexDirection: "row", gap: space.lg },
  grow: { flex: 1, minWidth: 0 },
  photo: { width: SIDE, gap: space.sm, alignItems: "center" },
  photoRow: { flexDirection: "row", alignItems: "center", gap: space.md },
  picked: { width: SIDE, height: SIDE },
  fields: { gap: space.md },
  pair: { flexDirection: "row", flexWrap: "wrap", gap: space.md },
  field: { gap: space.xs, flexGrow: 1, flexBasis: 160 },
  whole: { flexBasis: "100%" },
  rules: { gap: space.lg },
  // A mesma largura da coluna da direita das outras páginas.
  side: { width: 272, borderLeftWidth: 1, paddingLeft: space.lg },
  across: { flexDirection: "row", flexWrap: "wrap" },
  rule: { gap: 2 },
  half: { flexGrow: 1, flexBasis: 220 },
  end: { borderTopWidth: 1, paddingTop: space.lg, gap: space.sm },
});
