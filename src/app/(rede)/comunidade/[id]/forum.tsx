import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { AppText } from "@/components/app-text";
import { Card } from "@/components/card";
import { Checkbox } from "@/components/checkbox";
import { CommunityFrame } from "@/components/community-frame";
import { Crumbs } from "@/components/crumbs";
import { Empty, Loading } from "@/components/load";
import { Pager } from "@/components/pager";
import { RichEditor } from "@/components/rich-editor";
import { SmallButton } from "@/components/small-button";
import { TextField } from "@/components/text-field";
import { TopicRow } from "@/components/topic-row";
import { isMember, PER_PAGE } from "@/domain/community";
import { pageCount } from "@/domain/when";
import { createTopic, topicsOf } from "@/services/communities";
import { useNumber } from "@/state/use-community";
import { useRemote } from "@/state/use-remote";

/** Limite de uma mensagem do fórum (o servidor aceita 8000 com a marcação). */
const MAX_POST = 6000;

function NewTopic({ community, anonymous, onCancel }: { community: number; anonymous: boolean; onCancel: () => void }) {
  const [title, setTitle] = useState("");
  const [anon, setAnon] = useState(false);
  return (
    <Card title="novo tópico">
      <TextField label="Título" value={title} onChangeText={(t) => setTitle(t.slice(0, 120))} autoCapitalize="sentences" />
      {anonymous && <Checkbox label="Escrever como anônimo" checked={anon} onToggle={() => setAnon((a) => !a)} />}
      <RichEditor
        label="Mensagem"
        submit="criar tópico"
        max={MAX_POST}
        onCancel={onCancel}
        onSubmit={async (text) => {
          if (title.trim() === "") throw new Error("Dê um título ao tópico.");
          const id = await createTopic(community, title, text, anon);
          router.replace(`/topico/${id}`);
        }}
      />
    </Card>
  );
}

export default function ForumScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = useNumber(params.id);
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const { data, error, reload } = useRemote(`forum:${id}:${page}`, () => topicsOf(id, page));
  if (!data) return <Loading error={error} onRetry={() => void reload()} />;
  const { head, items, total } = data;
  return (
    <CommunityFrame title={`Fórum: ${head.name}`} head={head} current="forum" reload={reload}>
      {creating && <NewTopic community={id} anonymous={head.anonymous} onCancel={() => setCreating(false)} />}
      <Card main>
        <AppText variant="title1" accessibilityRole="header" aria-level={1}>{`Fórum (${total.toLocaleString("pt-BR")})`}</AppText>
        <Crumbs trail={[{ label: "Comunidades", href: "/comunidades" }, { label: head.name, href: `/comunidade/${id}` }]} current="Fórum" />
        {isMember(head.standing) && !creating && <SmallButton label="novo tópico" strong onPress={() => setCreating(true)} />}
        {items.length === 0 && <Empty>Nenhum tópico ainda.</Empty>}
        <View>
          {items.map((t, i) => (
            <TopicRow key={t.id} topic={t} index={i} />
          ))}
        </View>
        <Pager page={page} pages={pageCount(total, PER_PAGE.topics)} onPage={setPage} />
      </Card>
    </CommunityFrame>
  );
}
