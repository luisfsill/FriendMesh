import { useLocalSearchParams } from "expo-router";
import { View } from "react-native";

import { AppText } from "@/components/app-text";
import { Card } from "@/components/card";
import { Crumbs } from "@/components/crumbs";
import { Empty, Loading } from "@/components/load";
import { PersonPage } from "@/components/person-page";
import { PersonRow } from "@/components/person-row";
import { fansOf } from "@/services/people";
import { useMe } from "@/state/use-me";
import { useRemote } from "@/state/use-remote";

export default function FansScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useMe();
  const { data, error, reload } = useRemote(`fas:${id}`, () => fansOf(id));
  if (!data) return <Loading error={error} onRetry={() => void reload()} />;
  const { head, items } = data;
  const title = id === me ? "Meus fãs" : `Fãs de ${head.name}`;
  return (
    <PersonPage title={title} head={head} current="fas" reload={reload}>
      <Card main>
        <AppText variant="title1" accessibilityRole="header" aria-level={1}>{`${title} (${items.length})`}</AppText>
        <Crumbs trail={[{ label: "Início", href: "/" }, { label: head.name, href: `/perfil/${id}` }]} current="Fãs" />
        {items.length === 0 && <Empty>Nenhum fã ainda. Só amigos viram fãs, pelo botão da estrela no perfil.</Empty>}
        <View>
          {items.map((p, i) => (
            <PersonRow key={p.id} person={p} index={i} />
          ))}
        </View>
      </Card>
    </PersonPage>
  );
}
