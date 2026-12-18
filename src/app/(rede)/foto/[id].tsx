import { router, useLocalSearchParams } from "expo-router";
import { type ReactNode, useState } from "react";
import { Image, StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Card } from "@/components/card";
import { Crumbs } from "@/components/crumbs";
import { FriendPickerModal } from "@/components/friend-picker-modal";
import { Empty, ErrorLine, Loading } from "@/components/load";
import { PersonPage } from "@/components/person-page";
import { PersonName, PostRow } from "@/components/post-row";
import { SmallButton } from "@/components/small-button";
import { TextField } from "@/components/text-field";
import { TextAction, TextLink } from "@/components/text-link";
import type { PhotoPage } from "@/domain/photos";
import { commentPhoto, deletePhoto, deletePhotoComment, editPhoto, photoPage, tagPhoto } from "@/services/photos";
import { useNumber } from "@/state/use-community";
import { useFriends } from "@/state/use-friends";
import { useMe } from "@/state/use-me";
import { useAction, useRemote } from "@/state/use-remote";
import { askReport } from "@/state/use-report";
import { confirm } from "@/state/use-sign-out";
import { radius, space, useLayout, useTheme } from "@/theme";

type Run = (work: () => Promise<unknown>) => void;

/** Um assunto do painel da foto: título pequeno e o conteúdo embaixo. */
function Block({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  return (
    <View style={[styles.block, useLayout() === "tablet" && styles.half]}>
      <AppText variant="headline" accessibilityRole="header" aria-level={2}>
        {count ? `${title} (${count})` : title}
      </AppText>
      {children}
    </View>
  );
}

/** Quem aparece na foto. O dono marca amigos; cada pessoa tira a própria marcação. */
function Tags({ photo, me, then }: { photo: PhotoPage; me: string; then: Run }) {
  const { overview } = useFriends();
  const [picking, setPicking] = useState(false);
  const owner = photo.head.id === me;
  const free = (overview?.friends ?? []).filter((f) => !photo.tags.some((t) => t.id === f.id));
  return (
    <Block title="nesta foto" count={photo.tags.length}>
      {photo.tags.length === 0 && <AppText color="secondaryLabel">Ninguém marcado ainda.</AppText>}
      {photo.tags.map((t) => (
        <View key={t.id} style={styles.row}>
          <PersonName person={t} />
          {(owner || t.id === me) && <TextAction inline label="tirar" variant="footnote" onPress={() => then(() => tagPhoto(photo.id, t.id, false))} />}
        </View>
      ))}
      {owner && (
        <View style={styles.row}>
          <SmallButton label="marcar amigo" onPress={() => setPicking(true)} />
          {!photo.tags.some((t) => t.id === me) && <SmallButton label="marcar a mim" onPress={() => then(() => tagPhoto(photo.id, me, true))} />}
        </View>
      )}
      <FriendPickerModal title="Marcar amigo" visible={picking} friends={free} onPick={(id) => then(() => tagPhoto(photo.id, id, true))} onClose={() => setPicking(false)} />
    </Block>
  );
}

function Caption({ photo, owner, then }: { photo: PhotoPage; owner: boolean; then: Run }) {
  const [text, setText] = useState<string | null>(null);
  if (text === null) {
    return (
      <Block title="legenda">
        <AppText color={photo.caption ? "label" : "secondaryLabel"}>{photo.caption || "Sem legenda."}</AppText>
        {owner && <TextAction label={photo.caption ? "editar legenda" : "escrever uma legenda"} variant="footnote" onPress={() => setText(photo.caption)} />}
      </Block>
    );
  }
  return (
    <Block title="legenda">
      <TextField bare multiline label="Legenda" value={text} onChangeText={(t) => setText(t.slice(0, 300))} autoCapitalize="sentences" />
      <View style={styles.row}>
        <SmallButton
          label="salvar"
          strong
          onPress={() => {
            then(() => editPhoto(photo.id, text));
            setText(null);
          }}
        />
        <SmallButton label="cancelar" onPress={() => setText(null)} />
      </View>
    </Block>
  );
}

export default function PhotoScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = useNumber(params.id);
  const me = useMe();
  const { colors } = useTheme();
  const layout = useLayout();
  const [comment, setComment] = useState("");
  const [ratio, setRatio] = useState(4 / 3);
  const action = useAction();
  const { data: p, error, reload } = useRemote(`foto:${id}`, () => photoPage(id));
  if (!p) return <Loading error={error} onRetry={() => void reload()} />;
  const owner = p.head.id === me;
  const then: Run = (work) =>
    void action.run(async () => {
      await work();
      await reload();
    });
  const remove = () =>
    confirm("Apagar a foto?", "Os comentários somem junto. Não há como desfazer.", "Apagar", () =>
      void action.run(async () => {
        await deletePhoto(p.id);
        router.replace(`/album/${p.album.id}`);
      }),
    );
  return (
    <PersonPage title={p.caption || p.album.title} head={p.head} current="fotos" reload={reload}>
      <Card main>
        <AppText variant="title1" accessibilityRole="header" aria-level={1}>{`${p.album.title}: foto ${p.position} de ${p.total}`}</AppText>
        <Crumbs trail={[{ label: `Álbuns de ${p.head.name}`, href: `/fotos/${p.head.id}` }, { label: p.album.title, href: `/album/${p.album.id}` }]} current={`Foto ${p.position}`} />
        <View style={layout === "desktop" ? styles.split : styles.stack}>
          <View style={[styles.stage, layout === "desktop" && styles.grow, { backgroundColor: colors.cell, borderColor: colors.separator }]}>
            {p.total > 1 && (
              <View style={styles.nav}>
                {p.prev ? <TextLink href={`/foto/${p.prev}`} style={styles.step}>{"< anterior"}</TextLink> : <AppText color="secondaryLabel" style={styles.step}>{"< anterior"}</AppText>}
                {p.next ? <TextLink href={`/foto/${p.next}`} style={styles.step}>{"próxima >"}</TextLink> : <AppText color="secondaryLabel" style={styles.step}>{"próxima >"}</AppText>}
              </View>
            )}
            <Image
              source={{ uri: p.url }}
              onLoad={(e) => {
                const size = e.nativeEvent as unknown as { source?: { width: number; height: number }; target?: { naturalWidth: number; naturalHeight: number } };
                const [w, h] = [size.source?.width ?? size.target?.naturalWidth, size.source?.height ?? size.target?.naturalHeight];
                if (w && h) setRatio(w / h);
              }}
              style={[styles.photo, { aspectRatio: ratio }]}
              resizeMode="contain"
              accessibilityLabel={p.caption || `Foto de ${p.head.name}`}
            />
          </View>
          <View style={[styles.panel, layout === "desktop" && styles.side, layout === "tablet" && styles.across]}>
            <Caption key={`${p.id}:${p.caption}`} photo={p} owner={owner} then={then} />
            <Tags photo={p} me={me} then={then} />
            <View style={[styles.end, { borderColor: colors.separator }]}>
              <ErrorLine text={action.error ?? error} />
              {owner ? <SmallButton label="apagar foto" danger onPress={remove} /> : <TextAction label="denunciar" variant="footnote" color="secondaryLabel" onPress={() => askReport("photo", p.id, "esta foto")} />}
            </View>
          </View>
        </View>
      </Card>
      <Card title="comentários" count={p.comments.length}>
        {p.comments.length === 0 && <Empty>Nenhum comentário ainda.</Empty>}
        <View>
          {p.comments.map((c, i) => (
            <PostRow
              key={c.id}
              index={i}
              author={c.author}
              body={c.body}
              createdAt={c.createdAt}
              actions={
                <>
                  {(owner || c.author.id === me) && <TextAction label="apagar" variant="footnote" onPress={() => then(() => deletePhotoComment(c.id))} />}
                  {c.author.id !== me && <TextAction label="denunciar" variant="footnote" color="secondaryLabel" onPress={() => askReport("photo_comment", c.id, "este comentário")} />}
                </>
              }
            />
          ))}
        </View>
        <TextField label="Comentar" value={comment} onChangeText={(t) => setComment(t.slice(0, 1000))} multiline autoCapitalize="sentences" />
        <SmallButton
          label="enviar comentário"
          strong
          loading={action.busy}
          disabled={comment.trim() === ""}
          onPress={() =>
            then(async () => {
              await commentPhoto(p.id, comment);
              setComment("");
            })
          }
        />
      </Card>
    </PersonPage>
  );
}

const styles = StyleSheet.create({
  split: { flexDirection: "row", gap: space.lg },
  stack: { gap: space.lg },
  stage: { borderWidth: 1, borderRadius: radius.md, padding: space.sm, gap: space.xs, justifyContent: "center" },
  grow: { flex: 1, minWidth: 0 },
  nav: { flexDirection: "row", justifyContent: "center", gap: space.xl },
  step: { paddingVertical: space.sm },
  photo: { width: "100%", maxHeight: 640 },
  panel: { gap: space.xl },
  // A mesma largura da coluna da direita das outras páginas.
  side: { width: 272 },
  across: { flexDirection: "row", flexWrap: "wrap" },
  block: { gap: space.sm },
  half: { flexGrow: 1, flexBasis: 220 },
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: space.sm },
  end: { width: "100%", borderTopWidth: 1, paddingTop: space.lg, gap: space.sm },
});
