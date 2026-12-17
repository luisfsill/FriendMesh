import { router, useLocalSearchParams } from "expo-router";
import { Fragment, useState } from "react";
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
import { space } from "@/theme";

type Run = (work: () => Promise<unknown>) => void;

/** "Nesta foto: Ana, Bia". O dono marca amigos; cada pessoa tira a própria marcação. */
function Tags({ photo, me, then }: { photo: PhotoPage; me: string; then: Run }) {
  const { overview } = useFriends();
  const [picking, setPicking] = useState(false);
  const owner = photo.head.id === me;
  const free = (overview?.friends ?? []).filter((f) => !photo.tags.some((t) => t.id === f.id));
  if (!owner && photo.tags.length === 0) return null;
  return (
    <View style={styles.tags}>
      {photo.tags.length > 0 && <AppText variant="body">Nesta foto:</AppText>}
      {photo.tags.map((t, i) => (
        <Fragment key={t.id}>
          <PersonName person={t} />
          {(owner || t.id === me) && <TextAction label="(tirar)" variant="footnote" onPress={() => then(() => tagPhoto(photo.id, t.id, false))} />}
          {i < photo.tags.length - 1 && <AppText variant="body">·</AppText>}
        </Fragment>
      ))}
      {owner && <SmallButton label="marcar amigo" onPress={() => setPicking(true)} />}
      {owner && !photo.tags.some((t) => t.id === me) && <SmallButton label="marcar a mim" onPress={() => then(() => tagPhoto(photo.id, me, true))} />}
      <FriendPickerModal visible={picking} friends={free} onPick={(id) => then(() => tagPhoto(photo.id, id, true))} onClose={() => setPicking(false)} />
    </View>
  );
}

function Caption({ photo, owner, then }: { photo: PhotoPage; owner: boolean; then: Run }) {
  const [text, setText] = useState<string | null>(null);
  if (text === null) {
    return (
      <View style={styles.tags}>
        {photo.caption !== "" && <AppText variant="body">{photo.caption}</AppText>}
        {owner && <TextAction label={photo.caption ? "editar legenda" : "escrever uma legenda"} variant="footnote" onPress={() => setText(photo.caption)} />}
      </View>
    );
  }
  return (
    <View style={styles.tags}>
      <TextField bare label="Legenda" value={text} onChangeText={(t) => setText(t.slice(0, 300))} autoCapitalize="sentences" />
      <SmallButton
        label="salvar"
        strong
        onPress={() => {
          then(() => editPhoto(photo.id, text));
          setText(null);
        }}
      />
    </View>
  );
}

export default function PhotoScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = useNumber(params.id);
  const me = useMe();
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
        <View style={styles.nav}>
          {p.prev ? <TextLink href={`/foto/${p.prev}`}>{"< anterior"}</TextLink> : <AppText color="secondaryLabel">{"< anterior"}</AppText>}
          {p.next ? <TextLink href={`/foto/${p.next}`}>{"próxima >"}</TextLink> : <AppText color="secondaryLabel">{"próxima >"}</AppText>}
        </View>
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
        <Caption key={p.caption} photo={p} owner={owner} then={then} />
        <Tags photo={p} me={me} then={then} />
        <ErrorLine text={action.error ?? error} />
        <View style={styles.tags}>
          {owner ? <SmallButton label="apagar foto" danger onPress={remove} /> : <TextAction label="denunciar" variant="footnote" color="secondaryLabel" onPress={() => askReport("photo", p.id, "esta foto")} />}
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
  nav: { flexDirection: "row", justifyContent: "space-between" },
  photo: { width: "100%", maxHeight: 640 },
  tags: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 6, rowGap: space.xs },
});
