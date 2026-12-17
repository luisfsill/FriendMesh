import { useLocalSearchParams } from "expo-router";

import { AppText } from "@/components/app-text";
import { Card } from "@/components/card";
import { Crumbs } from "@/components/crumbs";
import { Empty, Loading } from "@/components/load";
import { PersonPage } from "@/components/person-page";
import { PhotoGrid } from "@/components/photo-grid";
import { photosWith } from "@/services/photos";
import { useMe } from "@/state/use-me";
import { useRemote } from "@/state/use-remote";

export default function PhotosWithScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useMe();
  const { data, error, reload } = useRemote(`fotos-com:${id}`, () => photosWith(id));
  if (!data) return <Loading error={error} onRetry={() => void reload()} />;
  const title = id === me ? "Fotos comigo" : `Fotos com ${data.head.name}`;
  return (
    <PersonPage title={title} head={data.head} current="fotos" reload={reload}>
      <Card main>
        <AppText variant="title1" accessibilityRole="header" aria-level={1}>{`${title} (${data.photos.length})`}</AppText>
        <Crumbs trail={[{ label: "Início", href: "/" }, { label: "Fotos", href: `/fotos/${id}` }]} current={title} />
        {data.photos.length === 0 && <Empty>Nenhuma foto com marcação ainda.</Empty>}
        <PhotoGrid tiles={data.photos.map((p) => ({ key: String(p.id), href: `/foto/${p.id}` as const, url: p.url, label: p.caption }))} />
      </Card>
    </PersonPage>
  );
}
