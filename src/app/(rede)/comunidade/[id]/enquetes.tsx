import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Card } from "@/components/card";
import { CommunityFrame } from "@/components/community-frame";
import { Crumbs } from "@/components/crumbs";
import { Empty, ErrorLine, Loading } from "@/components/load";
import { PollCard } from "@/components/poll-card";
import { SmallButton } from "@/components/small-button";
import { TextField } from "@/components/text-field";
import { isMember, isModerator } from "@/domain/community";
import { maskDate } from "@/domain/person";
import { parseDateTime } from "@/domain/when";
import { createPoll, deletePoll, pollsOf, votePoll } from "@/services/communities";
import { useNumber } from "@/state/use-community";
import { useAction, useRemote } from "@/state/use-remote";
import { confirm } from "@/state/use-sign-out";
import { space } from "@/theme";

const MAX_OPTIONS = 10;

function NewPoll({ community, onDone, onCancel }: { community: number; onDone: () => Promise<void>; onCancel: () => void }) {
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [day, setDay] = useState("");
  const action = useAction();
  const save = () =>
    void action.run(async () => {
      const closes = day === "" ? null : parseDateTime(day, "23:59");
      if (day !== "" && !closes) throw new Error("Confira a data de encerramento: dia/mês/ano.");
      await createPoll(community, question, options, closes);
      await onDone();
    });
  return (
    <Card title="nova enquete">
      <TextField label="Pergunta" value={question} onChangeText={(t) => setQuestion(t.slice(0, 200))} autoCapitalize="sentences" />
      {options.map((o, i) => (
        <TextField key={i} label={`Opção ${i + 1}`} value={o} onChangeText={(t) => setOptions(options.map((x, n) => (n === i ? t.slice(0, 100) : x)))} autoCapitalize="sentences" />
      ))}
      {options.length < MAX_OPTIONS && <SmallButton label="mais uma opção" onPress={() => setOptions([...options, ""])} />}
      <TextField label="Encerra em (opcional)" value={day} onChangeText={(t) => setDay(maskDate(t))} placeholder="dia/mês/ano" inputMode="numeric" />
      <ErrorLine text={action.error} />
      <View style={styles.row}>
        <SmallButton label="criar enquete" strong loading={action.busy} onPress={save} />
        <SmallButton label="cancelar" onPress={onCancel} />
      </View>
    </Card>
  );
}

export default function PollsScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = useNumber(params.id);
  const [creating, setCreating] = useState(false);
  const action = useAction();
  const { data, error, reload } = useRemote(`enquetes:${id}`, () => pollsOf(id));
  if (!data) return <Loading error={error} onRetry={() => void reload()} />;
  const { head, items } = data;
  const member = isMember(head.standing);
  const then = (work: () => Promise<unknown>) =>
    void action.run(async () => {
      await work();
      await reload();
    });
  return (
    <CommunityFrame title={`Enquetes: ${head.name}`} head={head} current="enquetes" reload={reload}>
      {creating && (
        <NewPoll
          community={id}
          onCancel={() => setCreating(false)}
          onDone={async () => {
            setCreating(false);
            await reload();
          }}
        />
      )}
      <Card main>
        <AppText variant="title1" accessibilityRole="header" aria-level={1}>{`Enquetes (${items.length})`}</AppText>
        <Crumbs trail={[{ label: "Comunidades", href: "/comunidades" }, { label: head.name, href: `/comunidade/${id}` }]} current="Enquetes" />
        {member && !creating && <SmallButton label="nova enquete" strong onPress={() => setCreating(true)} />}
        <ErrorLine text={action.error ?? error} />
        {items.length === 0 && <Empty>Nenhuma enquete ainda.</Empty>}
        {items.map((p) => (
          <PollCard
            key={p.id}
            poll={p}
            canVote={member}
            onVote={(option) => then(() => votePoll(p.id, option))}
            onDelete={p.mine || isModerator(head.standing) ? () => confirm("Apagar a enquete?", "Os votos somem junto. Não há como desfazer.", "Apagar", () => then(() => deletePoll(p.id))) : undefined}
          />
        ))}
      </Card>
    </CommunityFrame>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: "row", gap: space.sm } });
