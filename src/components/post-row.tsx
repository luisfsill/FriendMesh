import { type ReactNode, useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";

import type { Person } from "@/domain/person";
import { whenLabel } from "@/domain/when";
import { space, useWide } from "@/theme";

import { AppText } from "./app-text";
import { Avatar } from "./avatar";
import { RichView } from "./rich-view";
import { Stripe } from "./rows";
import { TextLink } from "./text-link";

interface Props {
  index: number;
  /** null: anônimo ou conta que não existe mais; `as` diz qual. */
  author: Person | null;
  as?: string;
  body: string;
  imageUrl?: string | null;
  createdAt: string;
  /** Ao lado do nome: "só amigos", "dono". */
  tag?: string;
  /** À direita: caixa de marcar, apagar. */
  side?: ReactNode;
  /** Embaixo do texto: responder, denunciar. */
  actions?: ReactNode;
}

/** Nome em azul; texto simples quando não dá para abrir o perfil. */
export function PersonName({ person, fallback = "conta excluída" }: { person: Person | null; fallback?: string }) {
  if (!person) return <AppText variant="headline" color="secondaryLabel">{fallback}</AppText>;
  return person.open ? (
    <TextLink href={`/perfil/${person.id}`} variant="headline">
      {person.name}
    </TextLink>
  ) : (
    <AppText variant="headline">{person.name}</AppText>
  );
}

function Photo({ url }: { url: string }) {
  const [ratio, setRatio] = useState(4 / 3);
  const [big, setBig] = useState(false);
  return (
    <Pressable onPress={() => setBig((b) => !b)} accessibilityRole="imagebutton" accessibilityLabel={big ? "Diminuir a foto" : "Aumentar a foto"} style={{ width: "100%", maxWidth: big ? 560 : 240 }}>
      <Image source={{ uri: url }} onLoad={(e) => onSize(e.nativeEvent, setRatio)} style={{ width: "100%", aspectRatio: ratio }} resizeMode="contain" />
    </Pressable>
  );
}

/** A proporção real da foto, para ela não pular nem cortar. No nativo e na web o evento traz formatos diferentes. */
function onSize(event: unknown, set: (ratio: number) => void) {
  const e = event as { source?: { width?: number; height?: number }; target?: { naturalWidth?: number; naturalHeight?: number } };
  const width = e.source?.width ?? e.target?.naturalWidth;
  const height = e.source?.height ?? e.target?.naturalHeight;
  if (width && height) set(width / height);
}

/** Recado, depoimento, resposta de tópico ou comentário: foto, nome, data, texto e ações, em linha listrada. */
export function PostRow({ index, author, as, body, imageUrl, createdAt, tag, side, actions }: Props) {
  const wide = useWide();
  return (
    <Stripe index={index}>
      <Avatar url={author?.avatarUrl ?? null} size={wide ? 58 : 48} />
      <View style={styles.main}>
        <View style={styles.head}>
          <View style={styles.who}>
            <PersonName person={author} fallback={as} />
            {tag && (
              <AppText variant="caption" color="secondaryLabel">
                {tag}
              </AppText>
            )}
          </View>
          <AppText variant="caption" color="secondaryLabel">
            {whenLabel(createdAt, new Date())}
          </AppText>
          {side}
        </View>
        {body !== "" && <RichView text={body} />}
        {imageUrl && <Photo url={imageUrl} />}
        {actions && <View style={styles.actions}>{actions}</View>}
      </View>
    </Stripe>
  );
}

const styles = StyleSheet.create({
  main: { flex: 1, minWidth: 0, gap: 3 },
  head: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: space.md, rowGap: 2 },
  who: { flexGrow: 1, flexShrink: 1, flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 },
  actions: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: space.lg, rowGap: 4, paddingTop: 2 },
});
