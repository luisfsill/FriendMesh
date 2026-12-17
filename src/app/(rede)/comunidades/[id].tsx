import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { AppText } from "@/components/app-text";
import { Card } from "@/components/card";
import { CommunityRow } from "@/components/community-row";
import { Crumbs } from "@/components/crumbs";
import { Empty, Loading } from "@/components/load";
import { Pager } from "@/components/pager";
import { PersonPage } from "@/components/person-page";
import { PER_PAGE } from "@/domain/community";
import { pageCount } from "@/domain/when";
import { communitiesOf } from "@/services/communities";
import { useMe } from "@/state/use-me";
import { useRemote } from "@/state/use-remote";

export default function PersonCommunitiesScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useMe();
  const [page, setPage] = useState(1);
  const { data, error, reload } = useRemote(`comunidades-de:${id}:${page}`, () => communitiesOf(id, page));
  if (!data) return <Loading error={error} onRetry={() => void reload()} />;
  const { head, items, total } = data;
  const title = id === me ? "Minhas comunidades" : `Comunidades de ${head.name}`;
  return (
    <PersonPage title={title} head={head} current="comunidades" reload={reload}>
      <Card main>
        <AppText variant="title1" accessibilityRole="header" aria-level={1}>{`${title} (${total})`}</AppText>
        <Crumbs trail={[{ label: "Início", href: "/" }, { label: head.name, href: `/perfil/${id}` }]} current="Comunidades" />
        {items.length === 0 && <Empty>Nenhuma comunidade ainda.</Empty>}
        <View>
          {items.map((c, i) => (
            <CommunityRow key={c.id} community={id === me ? c : { ...c, role: undefined }} index={i} />
          ))}
        </View>
        <Pager page={page} pages={pageCount(total, PER_PAGE.members)} onPage={setPage} />
      </Card>
    </PersonPage>
  );
}
