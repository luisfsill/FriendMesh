import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Card } from "@/components/card";
import { Crumbs } from "@/components/crumbs";
import { Empty, ErrorLine, Loading } from "@/components/load";
import { Pager } from "@/components/pager";
import { PersonPage } from "@/components/person-page";
import { PersonRow } from "@/components/person-row";
import { SegmentedTabs } from "@/components/segmented-tabs";
import { SmallButton } from "@/components/small-button";
import { TextLink } from "@/components/text-link";
import { GROUPS } from "@/domain/person";
import { pageCount } from "@/domain/when";
import { friendsOf, myFriendGroups } from "@/services/people";
import { cancelFriendRequest, respondFriendRequest } from "@/services/social";
import { useFriends } from "@/state/use-friends";
import { useMe } from "@/state/use-me";
import { usePresenceMap } from "@/state/use-online";
import { useAction, useRemote } from "@/state/use-remote";
import { useWide } from "@/theme";

const PER = 30;

/** Pedidos que chegaram e que eu mandei. */
function Requests({ onChange }: { onChange: () => Promise<void> }) {
  const { overview, reload } = useFriends();
  const action = useAction();
  const act = (work: () => Promise<unknown>) => () =>
    void action.run(async () => {
      await work();
      await Promise.all([reload(), onChange()]);
    });
  if (!overview || overview.incoming.length + overview.outgoing.length === 0) return null;
  return (
    <Card title="pedidos de amizade" count={overview.incoming.length}>
      <ErrorLine text={action.error} />
      <View>
        {overview.incoming.map((p, i) => (
          <PersonRow key={p.id} person={p} index={i} detail="quer ser seu amigo">
            <SmallButton label="aceitar" strong onPress={act(() => respondFriendRequest(p.id, true))} />
            <SmallButton label="recusar" onPress={act(() => respondFriendRequest(p.id, false))} />
          </PersonRow>
        ))}
        {overview.outgoing.map((p, i) => (
          <PersonRow key={p.id} person={p} index={overview.incoming.length + i} detail="esperando resposta">
            <SmallButton label="cancelar pedido" onPress={act(() => cancelFriendRequest(p.id))} />
          </PersonRow>
        ))}
      </View>
    </Card>
  );
}

/** Os meus amigos, com a bolinha verde de quem está online e o filtro por grupo. */
function MyFriends() {
  const { overview } = useFriends();
  const presence = usePresenceMap();
  const groups = useRemote("grupos", myFriendGroups).data ?? {};
  const [group, setGroup] = useState("todos");
  const all = overview?.friends ?? [];
  const inGroup = (id: string) => groups[id] ?? [];
  const shown = group === "todos" ? all : all.filter((f) => inGroup(f.id).includes(group));
  const used = GROUPS.filter((g) => all.some((f) => inGroup(f.id).includes(g.key)));
  const label = (id: string) => GROUPS.filter((g) => inGroup(id).includes(g.key)).map((g) => g.label).join(", ");
  return (
    <>
      {used.length > 0 && <SegmentedTabs options={[{ value: "todos", label: `todos (${all.length})` }, ...used.map((g) => ({ value: g.key as string, label: g.label }))]} value={group} onChange={setGroup} />}
      {overview && all.length === 0 && <Empty>Você ainda não tem amigos aqui. Pesquise pelo nome ou pelo @ na barra azul.</Empty>}
      <View>
        {shown.map((f, i) => (
          <PersonRow key={f.id} person={f} index={i} detail={label(f.id) || undefined} online={presence[f.id.toLowerCase()] === "online"}>
            <QuickLinks id={f.id} />
          </PersonRow>
        ))}
      </View>
    </>
  );
}

function QuickLinks({ id }: { id: string }) {
  // No celular, linha mais alta: os dois links ficam um ao lado do outro e precisam de espaço para o dedo.
  const style = useWide() ? undefined : styles.touch;
  return (
    <>
      <TextLink href={`/recados/${id}`} variant="footnote" style={style}>
        deixar recado
      </TextLink>
      <TextLink href={`/mensagens/${id}`} variant="footnote" style={style}>
        enviar mensagem
      </TextLink>
    </>
  );
}

export default function FriendsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useMe();
  const [page, setPage] = useState(1);
  const { data, error, reload } = useRemote(`amigos:${id}:${page}`, () => friendsOf(id, page));
  if (!data) return <Loading error={error} onRetry={() => void reload()} />;
  const owner = id === me;
  const { head, total, items } = data;
  return (
    <PersonPage title={owner ? "Meus amigos" : `Amigos de ${head.name}`} head={head} current="amigos" reload={reload}>
      {owner && <Requests onChange={reload} />}
      <Card main>
        <AppText variant="title1" accessibilityRole="header" aria-level={1}>
          {`${owner ? "Meus amigos" : `Amigos de ${head.name}`} (${total.toLocaleString("pt-BR")})`}
        </AppText>
        <Crumbs trail={[{ label: "Início", href: "/" }, ...(owner ? [] : [{ label: head.name, href: `/perfil/${id}` as const }])]} current="Amigos" />
        {owner ? (
          <MyFriends />
        ) : (
          <>
            {items.length === 0 && <Empty>Nenhum amigo ainda.</Empty>}
            <View>
              {items.map((p, i) => (
                <PersonRow key={p.id} person={p} index={i} detail={`${p.friends} ${p.friends === 1 ? "amigo" : "amigos"}`} />
              ))}
            </View>
            <Pager page={page} pages={pageCount(total, PER)} onPage={setPage} />
          </>
        )}
      </Card>
    </PersonPage>
  );
}

const styles = StyleSheet.create({ touch: { lineHeight: 36 } });
