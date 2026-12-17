import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Card } from "@/components/card";
import { Checkbox } from "@/components/checkbox";
import { Crumbs } from "@/components/crumbs";
import { Empty, ErrorLine, Loading } from "@/components/load";
import { PersonPage } from "@/components/person-page";
import { PhotoGrid } from "@/components/photo-grid";
import { SmallButton } from "@/components/small-button";
import { TextField } from "@/components/text-field";
import type { AlbumPage } from "@/domain/photos";
import { pickImages } from "@/services/images";
import { addPhoto, albumPage, deleteAlbum, saveAlbum } from "@/services/photos";
import { useNumber } from "@/state/use-community";
import { useMe } from "@/state/use-me";
import { useAction, useRemote } from "@/state/use-remote";
import { confirm } from "@/state/use-sign-out";
import { space } from "@/theme";

/** Fotos enviadas de uma vez. */
const BATCH = 10;

function Owner({ album, reload }: { album: AlbumPage; reload: () => Promise<void> }) {
  const me = useMe();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(album.title);
  const [friendsOnly, setFriendsOnly] = useState(album.friendsOnly);
  const [progress, setProgress] = useState<string | null>(null);
  const action = useAction();
  const send = () =>
    void action.run(async () => {
      const images = await pickImages(BATCH);
      try {
        for (const [i, image] of images.entries()) {
          setProgress(`Enviando ${i + 1} de ${images.length}...`);
          await addPhoto(me, album.id, image);
        }
      } finally {
        setProgress(null);
        await reload();
      }
    });
  const remove = () =>
    confirm("Apagar o álbum?", `“${album.title}” e as ${album.photos.length} fotos dele somem. Não há como desfazer.`, "Apagar", () =>
      void action.run(async () => {
        await deleteAlbum(album.id);
        router.replace(`/fotos/${me}`);
      }),
    );
  return (
    <View style={styles.owner}>
      <View style={styles.row}>
        <SmallButton label="adicionar fotos" strong loading={action.busy && progress !== null} onPress={send} />
        <SmallButton label={editing ? "fechar" : "editar álbum"} onPress={() => setEditing((e) => !e)} />
        <SmallButton label="apagar álbum" danger onPress={remove} />
      </View>
      {progress && (
        <AppText variant="footnote" color="secondaryLabel" accessibilityLiveRegion="polite">
          {progress}
        </AppText>
      )}
      {editing && (
        <>
          <TextField label="Título do álbum" value={title} onChangeText={(t) => setTitle(t.slice(0, 60))} autoCapitalize="sentences" />
          <Checkbox label="Só amigos veem" checked={friendsOnly} onToggle={() => setFriendsOnly((f) => !f)} />
          <SmallButton
            label="salvar"
            strong
            onPress={() =>
              void action.run(async () => {
                await saveAlbum(album.id, title, friendsOnly);
                await reload();
                setEditing(false);
              })
            }
          />
        </>
      )}
      <ErrorLine text={action.error} />
    </View>
  );
}

export default function AlbumScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = useNumber(params.id);
  const me = useMe();
  const { data, error, reload } = useRemote(`album:${id}`, () => albumPage(id));
  if (!data) return <Loading error={error} onRetry={() => void reload()} />;
  const { head, photos } = data;
  return (
    <PersonPage title={data.title} head={head} current="fotos" reload={reload}>
      <Card main>
        <AppText variant="title1" accessibilityRole="header" aria-level={1}>{`${data.title} (${photos.length})`}</AppText>
        <Crumbs trail={[{ label: "Início", href: "/" }, { label: `Álbuns de ${head.name}`, href: `/fotos/${head.id}` }]} current={data.title} />
        {data.friendsOnly && (
          <AppText variant="footnote" color="secondaryLabel">
            Só amigos veem este álbum.
          </AppText>
        )}
        {head.id === me && <Owner album={data} reload={reload} />}
        {photos.length === 0 && <Empty>Nenhuma foto neste álbum ainda.</Empty>}
        <PhotoGrid tiles={photos.map((p) => ({ key: String(p.id), href: `/foto/${p.id}` as const, url: p.url, label: p.caption }))} />
      </Card>
    </PersonPage>
  );
}

const styles = StyleSheet.create({ owner: { gap: space.sm }, row: { flexDirection: "row", flexWrap: "wrap", gap: space.sm } });
