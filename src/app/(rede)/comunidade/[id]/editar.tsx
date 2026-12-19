import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Card } from "@/components/card";
import { Checkbox } from "@/components/checkbox";
import { CommunityForm } from "@/components/community-form";
import { CommunityFrame } from "@/components/community-frame";
import { Crumbs } from "@/components/crumbs";
import { Empty, ErrorLine, Loading } from "@/components/load";
import { PersonRow } from "@/components/person-row";
import { SmallButton } from "@/components/small-button";
import { type CommunityPage, ROLE_LABEL } from "@/domain/community";
import { communitiesOf, communityPage, deleteCommunity, saveCommunity, setRelated } from "@/services/communities";
import { pickImages } from "@/services/images";
import { useNumber } from "@/state/use-community";
import { useMe } from "@/state/use-me";
import { useAction, useFresh, useRemote } from "@/state/use-remote";
import { confirm } from "@/state/use-sign-out";
import { space } from "@/theme";

const MAX_RELATED = 9;

/** Até nove, escolhidas entre as comunidades de que o dono participa e as que já estavam marcadas. */
function Related({ c }: { c: CommunityPage }) {
  const me = useMe();
  const { data } = useRemote(`comunidades-de:${me}:1`, () => communitiesOf(me, 1));
  const [picked, setPicked] = useState<readonly number[]>(c.related.map((r) => r.id));
  const [saved, setSaved] = useState(false);
  const action = useAction();
  const known = new Map([...c.related, ...(data?.items ?? [])].filter((x) => x.id !== c.id).map((x) => [x.id, x]));
  const toggle = (id: number) => {
    setSaved(false);
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < MAX_RELATED ? [...p, id] : p));
  };
  return (
    <Card title="comunidades relacionadas" count={picked.length}>
      <AppText variant="footnote" color="secondaryLabel">{`Escolha até ${MAX_RELATED} entre as comunidades de que você participa.`}</AppText>
      {known.size === 0 && <Empty>Participe de outras comunidades para relacionar aqui.</Empty>}
      <View>
        {[...known.values()].map((x) => (
          <Checkbox key={x.id} label={x.name} checked={picked.includes(x.id)} onToggle={() => toggle(x.id)} />
        ))}
      </View>
      <View style={styles.row}>
        <SmallButton label="salvar relacionadas" strong loading={action.busy} onPress={() => void action.run(() => setRelated(c.id, picked)).then(setSaved)} />
        {saved && (
          <AppText variant="footnote" color="successText" accessibilityLiveRegion="polite">
            Salvo.
          </AppText>
        )}
      </View>
      <ErrorLine text={action.error} />
    </Card>
  );
}

/** Quem modera hoje e o caminho para nomear e transferir, que ficam ao lado de cada nome na página de membros. */
function Team({ c }: { c: CommunityPage }) {
  const alone = c.members <= 1;
  return (
    <Card title="moderadores e transferência" more={alone ? undefined : { label: "escolher na página de membros", href: `/comunidade/${c.id}/membros` }}>
      <AppText variant="body">Moderadores aprovam e expulsam membros e cuidam do fórum. Se você transferir a comunidade, a outra pessoa passa a ser o dono na hora, e você fica como moderador.</AppText>
      {alone && <Empty>Por enquanto, só você participa. Quando alguém entrar, dá para escolher a pessoa na página de membros.</Empty>}
      {c.moderators.length > 0 && (
        <View>
          {c.moderators.map((m, i) => (
            <PersonRow key={m.id} person={m} index={i} detail={ROLE_LABEL.moderator} />
          ))}
        </View>
      )}
    </Card>
  );
}

export default function EditCommunityScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = useNumber(params.id);
  const me = useMe();
  const action = useAction();
  const removal = useAction();
  const remote = useRemote(`comunidade:${id}`, () => communityPage(id));
  const { error, reload } = remote;
  const c = useFresh(remote);
  if (!c) return <Loading error={error} onRetry={() => void reload()} />;
  if (c.standing !== "owner") return <Loading error="Só o dono edita a comunidade." onRetry={() => router.replace(`/comunidade/${id}`)} />;
  return (
    <CommunityFrame title={`Editar: ${c.name}`} head={c} current="editar" reload={reload}>
      <Card main>
        <AppText variant="title1" accessibilityRole="header" aria-level={1}>
          Editar comunidade
        </AppText>
        <Crumbs trail={[{ label: "Comunidades", href: "/comunidades" }, { label: c.name, href: `/comunidade/${id}` }]} current="Editar" />
        <CommunityForm
          initial={c}
          submit="salvar"
          busy={action.busy}
          error={action.error}
          onPickImage={async () => (await pickImages())[0] ?? null}
          onSubmit={(values, image) =>
            void action.run(async () => {
              await saveCommunity(me, id, values, image);
              router.replace(`/comunidade/${id}`);
            })
          }
        />
      </Card>
      <Team c={c} />
      <Related c={c} />
      <Card title="excluir comunidade">
        <AppText variant="body">Tópicos, enquetes e eventos somem para todos. Para só sair, transfira a comunidade para outra pessoa na página de membros.</AppText>
        <SmallButton
          label="excluir comunidade"
          danger
          loading={removal.busy}
          onPress={() =>
            confirm("Excluir a comunidade?", `“${c.name}” e tudo o que há nela somem. Não há como desfazer.`, "Excluir", () =>
              void removal.run(async () => {
                await deleteCommunity(id, c.photoUrl);
                router.replace("/comunidades");
              }),
            )
          }
        />
        <ErrorLine text={removal.error} />
      </Card>
    </CommunityFrame>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: "row", alignItems: "center", gap: space.md } });
