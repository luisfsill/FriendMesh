import { useState } from "react";
import { Image, StyleSheet, View } from "react-native";

import { CATEGORIES } from "@/domain/community";
import type { PickedImage } from "@/domain/photos";
import { space } from "@/theme";

import { AppText } from "./app-text";
import { CommunityPhoto } from "./cells";
import { Checkbox } from "./checkbox";
import { ErrorLine } from "./load";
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

/** Formulário de criar e de editar comunidade. */
export function CommunityForm({ initial, submit, busy, error, onPickImage, onSubmit }: Props) {
  const [values, setValues] = useState(initial);
  const [image, setImage] = useState<PickedImage | null>(null);
  const set = (patch: Partial<CommunityValues>) => setValues((v) => ({ ...v, ...patch }));
  return (
    <View style={styles.form}>
      <TextField label="Nome" value={values.name} onChangeText={(t) => set({ name: t.slice(0, 60) })} autoCapitalize="sentences" />
      <View style={styles.photo}>
        {image ? <Image source={{ uri: image.uri }} style={styles.picked} accessibilityLabel="Foto escolhida" /> : <CommunityPhoto url={values.photoUrl} size={84} />}
        <SmallButton label={image || values.photoUrl ? "trocar foto" : "escolher foto"} onPress={() => void onPickImage().then((picked) => picked && setImage(picked))} />
      </View>
      <TextField label="Descrição" value={values.description} onChangeText={(t) => set({ description: t.slice(0, 5000) })} multiline autoCapitalize="sentences" />
      <TextField label="Local (opcional)" value={values.city} onChangeText={(t) => set({ city: t.slice(0, 60) })} autoCapitalize="words" />
      <View accessibilityRole="radiogroup" accessibilityLabel="Categoria">
        <AppText variant="headline">Categoria</AppText>
        <View style={styles.categories}>
          {CATEGORIES.map((c) => (
            <View key={c} style={styles.category}>
              <Checkbox round label={c} checked={values.category === c} onToggle={() => set({ category: c })} />
            </View>
          ))}
        </View>
      </View>
      <View accessibilityRole="radiogroup" accessibilityLabel="Como as pessoas entram">
        <AppText variant="headline">Como as pessoas entram</AppText>
        <Checkbox round label="Pública: quem quiser entra na hora" checked={values.entry === "open"} onToggle={() => set({ entry: "open" })} />
        <Checkbox round label="Moderada: você aprova cada pedido" checked={values.entry === "moderated"} onToggle={() => set({ entry: "moderated" })} />
      </View>
      <View accessibilityRole="radiogroup" accessibilityLabel="Quem lê o fórum">
        <AppText variant="headline">Quem lê o fórum</AppText>
        <Checkbox round label="Todos" checked={values.content === "all"} onToggle={() => set({ content: "all" })} />
        <Checkbox round label="Só membros" checked={values.content === "members"} onToggle={() => set({ content: "members" })} />
      </View>
      <Checkbox label="Aceitar mensagens anônimas no fórum" checked={values.anonymous} onToggle={() => set({ anonymous: !values.anonymous })} />
      <ErrorLine text={error} />
      <SmallButton label={submit} strong loading={busy} onPress={() => onSubmit(values, image)} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: space.lg },
  photo: { flexDirection: "row", alignItems: "center", gap: space.md },
  picked: { width: 84, height: 84 },
  categories: { flexDirection: "row", flexWrap: "wrap" },
  category: { width: "50%" },
});
