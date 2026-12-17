import { useLocalSearchParams } from "expo-router";
import { View } from "react-native";

import { AppText } from "@/components/app-text";
import { Card } from "@/components/card";
import { Cells, communityCell, personCell } from "@/components/cells";
import { CommunityFrame } from "@/components/community-frame";
import { Crumbs } from "@/components/crumbs";
import { EventRow } from "@/components/event-row";
import { Empty, ErrorLine, Loading, Notice } from "@/components/load";
import { PollCard } from "@/components/poll-card";
import { PersonName } from "@/components/post-row";
import { RichView } from "@/components/rich-view";
import { FieldRows } from "@/components/rows";
import { TextLink } from "@/components/text-link";
import { TopicRow } from "@/components/topic-row";
import { type CommunityPage, isMember } from "@/domain/community";
import { communityPage, votePoll } from "@/services/communities";
import { useNumber } from "@/state/use-community";
import { useAction, useRemote } from "@/state/use-remote";

function About({ c }: { c: CommunityPage }) {
  const people = c.moderators.length > 0 && (
    <View style={{ gap: 2 }}>
      {c.moderators.map((m) => (
        <PersonName key={m.id} person={m} />
      ))}
    </View>
  );
  const rows = [
    ...(c.description ? [{ key: "d", label: "descrição:", value: <RichView text={c.description} /> }] : []),
    { key: "c", label: "categoria:", value: <TextLink href={{ pathname: "/comunidades", params: { categoria: c.category } }}>{c.category}</TextLink> },
    { key: "o", label: "dono:", value: <PersonName person={c.owner} /> },
    ...(people ? [{ key: "m", label: "moderadores:", value: people }] : []),
    { key: "t", label: "tipo:", value: c.entry === "open" ? "pública" : "moderada (a entrada é aprovada)" },
    { key: "v", label: "quem lê:", value: c.content === "all" ? "todos" : "só membros" },
    ...(c.city ? [{ key: "l", label: "local:", value: c.city }] : []),
    { key: "n", label: "criada em:", value: new Date(c.createdAt).toLocaleDateString("pt-BR") },
  ];
  return <FieldRows rows={rows} />;
}

export default function CommunityScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = useNumber(params.id);
  const { data: c, error, reload } = useRemote(`comunidade:${id}`, () => communityPage(id));
  const action = useAction();
  if (!c) return <Loading error={error} onRetry={() => void reload()} />;
  const member = isMember(c.standing);
  const right = [
    <Card key="m" title="membros" count={c.members} more={{ label: "ver todos", href: `/comunidade/${id}/membros` }}>
      <Cells cells={c.membersGrid.map(personCell)} />
    </Card>,
    ...(c.related.length
      ? [
          <Card key="r" title="comunidades relacionadas">
            <Cells cells={c.related.map(communityCell)} />
          </Card>,
        ]
      : []),
  ];
  return (
    <CommunityFrame title={c.name} head={c} current="comunidade" reload={reload} right={right}>
      <Card main>
        <AppText variant="largeTitle" accessibilityRole="header" aria-level={1}>
          {c.name}
        </AppText>
        <Crumbs trail={[{ label: "Início", href: "/" }, { label: "Comunidades", href: "/comunidades" }, { label: c.category, href: { pathname: "/comunidades", params: { categoria: c.category } } }]} current={c.name} />
        {c.waiting > 0 && (
          <Notice>
            <TextLink href={{ pathname: "/comunidade/[id]/membros", params: { id: String(id), aba: "pending" } }}>{`${c.waiting} ${c.waiting === 1 ? "pessoa espera" : "pessoas esperam"} a sua aprovação para entrar.`}</TextLink>
          </Notice>
        )}
        {c.standing === "pending" && (
          <Notice>
            <AppText variant="body">Seu pedido foi enviado. O dono ou um moderador precisa aprovar.</AppText>
          </Notice>
        )}
        {c.standing === "banned" && (
          <Notice>
            <AppText variant="body">Você não pode participar desta comunidade.</AppText>
          </Notice>
        )}
        <About c={c} />
      </Card>
      {!c.canRead ? (
        <Card title="fórum">
          <Empty>Participe da comunidade para ler o fórum, as enquetes e os eventos.</Empty>
        </Card>
      ) : (
        <>
          <Card title="fórum" more={{ label: member ? "ver todos os tópicos e criar um" : "ver todos os tópicos", href: `/comunidade/${id}/forum` }}>
            {c.topics.length === 0 && <Empty>Nenhum tópico ainda.</Empty>}
            <View>
              {c.topics.map((t, i) => (
                <TopicRow key={t.id} topic={t} index={i} />
              ))}
            </View>
          </Card>
          {(c.polls.length > 0 || member) && (
            <Card title="enquetes" more={{ label: "ver todas", href: `/comunidade/${id}/enquetes` }}>
              <ErrorLine text={action.error} />
              {c.polls.length === 0 && <Empty>Nenhuma enquete ainda.</Empty>}
              {c.polls.map((p) => (
                <PollCard
                  key={p.id}
                  poll={p}
                  canVote={member}
                  onVote={(option) =>
                    void action.run(async () => {
                      await votePoll(p.id, option);
                      await reload();
                    })
                  }
                />
              ))}
            </Card>
          )}
          {(c.events.length > 0 || member) && (
            <Card title="eventos" more={{ label: "ver todos", href: `/comunidade/${id}/eventos` }}>
              {c.events.length === 0 && <Empty>Nenhum evento marcado.</Empty>}
              <View>
                {c.events.map((e, i) => (
                  <EventRow key={e.id} event={e} index={i} />
                ))}
              </View>
            </Card>
          )}
        </>
      )}
    </CommunityFrame>
  );
}
