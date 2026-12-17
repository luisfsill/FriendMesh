import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Card } from "@/components/card";
import { Crumbs } from "@/components/crumbs";
import { Empty, ErrorLine, Loading } from "@/components/load";
import { PersonPage } from "@/components/person-page";
import { SmallButton } from "@/components/small-button";
import { TextField } from "@/components/text-field";
import { TextAction } from "@/components/text-link";
import { VideoPlayer } from "@/components/video-player";
import { youtubeId } from "@/domain/photos";
import { addVideo, deleteVideo, videosOf } from "@/services/photos";
import { useMe } from "@/state/use-me";
import { useAction, useRemote } from "@/state/use-remote";
import { confirm } from "@/state/use-sign-out";
import { space, useWide } from "@/theme";

function NewVideo({ onDone }: { onDone: () => Promise<void> }) {
  const [link, setLink] = useState("");
  const [title, setTitle] = useState("");
  const action = useAction();
  const save = () =>
    void action.run(async () => {
      const code = youtubeId(link);
      if (!code) throw new Error("Cole o link de um vídeo do YouTube.");
      await addVideo(code, title);
      setLink("");
      setTitle("");
      await onDone();
    });
  return (
    <Card title="adicionar vídeo">
      <View style={styles.row}>
        <TextField label="Link do YouTube" value={link} onChangeText={setLink} autoCapitalize="none" keyboardType="url" placeholder="https://youtu.be/..." />
        <TextField label="Título" value={title} onChangeText={(t) => setTitle(t.slice(0, 120))} autoCapitalize="sentences" />
      </View>
      <ErrorLine text={action.error} />
      <SmallButton label="adicionar" strong loading={action.busy} onPress={save} />
    </Card>
  );
}

export default function VideosScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useMe();
  const wide = useWide();
  const action = useAction();
  const { data, error, reload } = useRemote(`videos:${id}`, () => videosOf(id));
  if (!data) return <Loading error={error} onRetry={() => void reload()} />;
  const mine = id === me;
  const title = mine ? "Meus vídeos" : `Vídeos de ${data.head.name}`;
  return (
    <PersonPage title={title} head={data.head} current="videos" reload={reload}>
      {mine && <NewVideo onDone={reload} />}
      <Card main>
        <AppText variant="title1" accessibilityRole="header" aria-level={1}>{`${title} (${data.items.length})`}</AppText>
        <Crumbs trail={[{ label: "Início", href: "/" }, ...(mine ? [] : [{ label: data.head.name, href: `/perfil/${id}` as const }])]} current="Vídeos" />
        <ErrorLine text={action.error ?? error} />
        {data.items.length === 0 && <Empty>Nenhum vídeo ainda.</Empty>}
        <View style={styles.grid}>
          {data.items.map((v) => (
            <View key={v.id} style={[styles.video, { width: wide ? "50%" : "100%" }]}>
              <VideoPlayer youtubeId={v.youtubeId} title={v.title} />
              <AppText variant="headline">{v.title}</AppText>
              {mine && (
                <TextAction
                  label="apagar"
                  variant="footnote"
                  onPress={() =>
                    confirm("Apagar o vídeo?", "Ele sai da sua página. No YouTube nada muda.", "Apagar", () =>
                      void action.run(async () => {
                        await deleteVideo(v.id);
                        await reload();
                      }),
                    )
                  }
                />
              )}
            </View>
          ))}
        </View>
      </Card>
    </PersonPage>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  grid: { flexDirection: "row", flexWrap: "wrap", margin: -space.xs },
  video: { padding: space.xs, gap: 3 },
});
