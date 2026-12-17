import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Card } from "@/components/card";
import { CommunityFrame } from "@/components/community-frame";
import { Crumbs } from "@/components/crumbs";
import { EventRow } from "@/components/event-row";
import { Empty, ErrorLine, Loading } from "@/components/load";
import { SmallButton } from "@/components/small-button";
import { TextField } from "@/components/text-field";
import { isMember, isModerator } from "@/domain/community";
import { maskDate } from "@/domain/person";
import { parseDateTime } from "@/domain/when";
import { createEvent, deleteEvent, eventsOf } from "@/services/communities";
import { useNumber } from "@/state/use-community";
import { useAction, useRemote } from "@/state/use-remote";
import { confirm } from "@/state/use-sign-out";
import { space } from "@/theme";

/** "1930" vira "19:30". */
const maskTime = (t: string) => {
  const d = t.replace(/\D/g, "").slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d;
};

function NewEvent({ community, onDone, onCancel }: { community: number; onDone: () => Promise<void>; onCancel: () => void }) {
  const [form, setForm] = useState({ title: "", day: "", time: "", place: "", body: "" });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const action = useAction();
  const save = () =>
    void action.run(async () => {
      const at = parseDateTime(form.day, form.time);
      if (!at) throw new Error("Confira a data (dia/mês/ano) e a hora (19:30).");
      await createEvent(community, { title: form.title, at, place: form.place, body: form.body });
      await onDone();
    });
  return (
    <Card title="novo evento">
      <TextField label="Título" value={form.title} onChangeText={(t) => set({ title: t.slice(0, 120) })} autoCapitalize="sentences" />
      <View style={styles.row}>
        <TextField label="Dia" value={form.day} onChangeText={(t) => set({ day: maskDate(t) })} placeholder="dia/mês/ano" inputMode="numeric" />
        <TextField label="Hora" value={form.time} onChangeText={(t) => set({ time: maskTime(t) })} placeholder="19:30" inputMode="numeric" />
      </View>
      <TextField label="Local" value={form.place} onChangeText={(t) => set({ place: t.slice(0, 120) })} autoCapitalize="sentences" />
      <TextField label="Descrição" value={form.body} onChangeText={(t) => set({ body: t.slice(0, 2000) })} multiline autoCapitalize="sentences" />
      <ErrorLine text={action.error} />
      <View style={styles.row}>
        <SmallButton label="criar evento" strong loading={action.busy} onPress={save} />
        <SmallButton label="cancelar" onPress={onCancel} />
      </View>
    </Card>
  );
}

export default function EventsScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = useNumber(params.id);
  const [creating, setCreating] = useState(false);
  const action = useAction();
  const { data, error, reload } = useRemote(`eventos:${id}`, () => eventsOf(id));
  if (!data) return <Loading error={error} onRetry={() => void reload()} />;
  const { head, items } = data;
  return (
    <CommunityFrame title={`Eventos: ${head.name}`} head={head} current="eventos" reload={reload}>
      {creating && (
        <NewEvent
          community={id}
          onCancel={() => setCreating(false)}
          onDone={async () => {
            setCreating(false);
            await reload();
          }}
        />
      )}
      <Card main>
        <AppText variant="title1" accessibilityRole="header" aria-level={1}>{`Eventos (${items.length})`}</AppText>
        <Crumbs trail={[{ label: "Comunidades", href: "/comunidades" }, { label: head.name, href: `/comunidade/${id}` }]} current="Eventos" />
        {isMember(head.standing) && !creating && <SmallButton label="novo evento" strong onPress={() => setCreating(true)} />}
        <ErrorLine text={action.error ?? error} />
        {items.length === 0 && <Empty>Nenhum evento marcado.</Empty>}
        <View>
          {items.map((e, i) => (
            <EventRow
              key={e.id}
              event={e}
              index={i}
              onDelete={
                e.mine || isModerator(head.standing)
                  ? () =>
                      confirm("Apagar o evento?", "Não há como desfazer.", "Apagar", () =>
                        void action.run(async () => {
                          await deleteEvent(e.id);
                          await reload();
                        }),
                      )
                  : undefined
              }
            />
          ))}
        </View>
      </Card>
    </CommunityFrame>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: "row", flexWrap: "wrap", gap: space.sm } });
