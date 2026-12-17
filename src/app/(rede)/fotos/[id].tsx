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
import { TextLink } from "@/components/text-link";
import { albumsOf, saveAlbum } from "@/services/photos";
import { useMe } from "@/state/use-me";
import { useAction, useRemote } from "@/state/use-remote";
import { space } from "@/theme";

function NewAlbum() {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [friendsOnly, setFriendsOnly] = useState(false);
  const action = useAction();
  if (!open) return <SmallButton label="criar um álbum" strong onPress={() => setOpen(true)} />;
  return (
    <View style={styles.form}>
      <TextField label="Título do álbum" value={title} onChangeText={(t) => setTitle(t.slice(0, 60))} autoCapitalize="sentences" />
      <Checkbox label="Só amigos veem" checked={friendsOnly} onToggle={() => setFriendsOnly((f) => !f)} />
      <ErrorLine text={action.error} />
      <View style={styles.row}>
        <SmallButton label="criar" strong loading={action.busy} onPress={() => void action.run(async () => router.push(`/album/${await saveAlbum(null, title, friendsOnly)}`))} />
        <SmallButton label="cancelar" onPress={() => setOpen(false)} />
      </View>
    </View>
  );
}

export default function AlbumsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useMe();
  const { data, error, reload } = useRemote(`fotos:${id}`, () => albumsOf(id));
  if (!data) return <Loading error={error} onRetry={() => void reload()} />;
  const { head, items } = data;
  const mine = id === me;
  const title = mine ? "Meus álbuns" : `Álbuns de ${head.name}`;
  return (
    <PersonPage title={title} head={head} current="fotos" reload={reload}>
      <Card main>
        <AppText variant="title1" accessibilityRole="header" aria-level={1}>{`${title} (${items.length})`}</AppText>
        <Crumbs trail={[{ label: "Início", href: "/" }, ...(mine ? [] : [{ label: head.name, href: `/perfil/${id}` as const }])]} current="Fotos" />
        {mine && <NewAlbum />}
        {data.used !== null && <AppText variant="footnote" color="secondaryLabel">{`Você usou ${data.used} de ${data.limit} fotos.`}</AppText>}
        {items.length === 0 && <Empty>Nenhum álbum ainda.</Empty>}
        <PhotoGrid tiles={items.map((a) => ({ key: String(a.id), href: `/album/${a.id}` as const, url: a.cover, label: `${a.title} (${a.photos})`, detail: a.friendsOnly ? "só amigos" : undefined }))} />
        {data.withCount > 0 && <TextLink href={`/fotos-com/${id}`}>{`${mine ? "Fotos comigo" : `Fotos com ${head.name}`} (${data.withCount})`}</TextLink>}
      </Card>
    </PersonPage>
  );
}

const styles = StyleSheet.create({ form: { gap: space.sm }, row: { flexDirection: "row", gap: space.sm } });
