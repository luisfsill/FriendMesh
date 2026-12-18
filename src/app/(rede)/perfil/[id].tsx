import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Badges } from "@/components/badge";
import { Card } from "@/components/card";
import { Cells, communityCell, personCell } from "@/components/cells";
import { Checkbox } from "@/components/checkbox";
import { Empty, ErrorLine, Loading } from "@/components/load";
import { PersonPage } from "@/components/person-page";
import { PixIcon } from "@/components/pix-icon";
import { PostRow } from "@/components/post-row";
import { RatingsRow, VoteRow } from "@/components/ratings";
import { FieldRows } from "@/components/rows";
import { SegmentedTabs } from "@/components/segmented-tabs";
import { SmallButton } from "@/components/small-button";
import { Stat, StatLine } from "@/components/stat-line";
import { TextLink } from "@/components/text-link";
import { badgesOf } from "@/domain/badges";
import type { ProfilePage } from "@/domain/pages";
import { birthdayLabel, GROUPS } from "@/domain/person";
import { PROFILE_SECTIONS, type SectionKey, shownFields } from "@/domain/profile-fields";
import { log } from "@/services/log";
import { profilePage, rateFriend, setCrush, setFan, setFriendGroups, visitProfile } from "@/services/people";
import { useMe } from "@/state/use-me";
import { type Remote, useAction, useRemote } from "@/state/use-remote";
import { space } from "@/theme";

/** Só entre amigos: virar fã, avaliar e escolher os grupos. A paquera vale para qualquer pessoa. */
function Bonds({ page, remote }: { page: ProfilePage; remote: Remote<ProfilePage> }) {
  const { head, mine } = page;
  const action = useAction();
  const [groups, setGroups] = useState(false);
  const [match, setMatch] = useState(false);
  const friend = head.relation === "friends";
  const vote = { trusty: mine.trusty, cool: mine.cool, sexy: mine.sexy };
  const patchMine = (patch: Partial<ProfilePage["mine"]>) => remote.patch((p) => ({ ...p, mine: { ...p.mine, ...patch } }));
  return (
    <Card>
      <View style={styles.bonds}>
        {friend && (
          <SmallButton
            label={mine.fan ? "★ sou fã" : "☆ virar fã"}
            onPress={() =>
              void action.run(async () => {
                await setFan(head.id, !mine.fan);
                await remote.reload();
              })
            }
          />
        )}
        <SmallButton
          label={mine.crush ? "♥ na minha lista de paqueras" : "♡ paquera"}
          onPress={() =>
            void action.run(async () => {
              setMatch(await setCrush(head.id, !mine.crush));
              patchMine({ crush: !mine.crush });
            })
          }
        />
        {friend && <SmallButton label={groups ? "fechar grupos" : "grupos"} onPress={() => setGroups((g) => !g)} />}
      </View>
      {match && (
        <View style={styles.inline} accessibilityLiveRegion="polite">
          <PixIcon name="paqueras" />
          <AppText variant="headline" color="pinkText">{`Vocês dois se marcaram! ${head.name} também vai ficar sabendo.`}</AppText>
        </View>
      )}
      {friend && groups && (
        <View style={styles.bonds}>
          {GROUPS.map((g) => {
            const on = mine.groups.includes(g.key);
            const next = on ? mine.groups.filter((k) => k !== g.key) : [...mine.groups, g.key];
            return <Checkbox key={g.key} label={g.label} checked={on} onToggle={() => void action.run(() => setFriendGroups(head.id, next)).then((ok) => ok && patchMine({ groups: next }))} />;
          })}
        </View>
      )}
      {friend && (
        <>
          <AppText variant="footnote" color="secondaryLabel">{`O que você acha de ${head.name}? Só a média aparece, a partir de 3 votos, e o Friend Mesh nunca mostra quem votou.`}</AppText>
          <VoteRow
            vote={vote}
            onVote={(next) =>
              void action.run(async () => {
                const ratings = await rateFriend(head.id, next);
                remote.patch((p) => ({ ...p, ratings, mine: { ...p.mine, ...next } }));
              })
            }
          />
        </>
      )}
      <ErrorLine text={action.error} />
    </Card>
  );
}

function Details({ page, me }: { page: ProfilePage; me: boolean }) {
  const sections = PROFILE_SECTIONS.map((s) => ({ ...s, rows: shownFields(s.key, page.details, birthdayLabel(page.birthday), page.age) }));
  const filled = sections.filter((s) => s.rows.length > 0);
  const [tab, setTab] = useState<SectionKey>("social");
  const current = filled.find((s) => s.key === tab) ?? filled[0];
  if (!current) {
    return me ? (
      <AppText variant="body">
        {"Seu perfil está vazio. "}
        <TextLink href="/editar">Conte quem é você</TextLink>
      </AppText>
    ) : (
      <Empty>{`${page.head.name} ainda não preencheu o perfil.`}</Empty>
    );
  }
  return (
    <View>
      <SegmentedTabs options={filled.map((s) => ({ value: s.key, label: s.title }))} value={current.key} onChange={setTab} />
      <FieldRows rows={current.rows} />
    </View>
  );
}

export default function ProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useMe();
  const remote = useRemote(`perfil:${id}`, () => profilePage(id));
  const { data, error, reload } = remote;
  useEffect(() => {
    visitProfile(id).catch((e: unknown) => log.warn("could not record the visit", e));
  }, [id]);
  if (!data) return <Loading error={error} onRetry={() => void reload()} />;
  const { head, counts } = data;
  const mine = head.id === me;
  const right = [
    <Card key="a" title="amigos" count={counts.friends} more={counts.friends ? { label: "ver todos", href: `/amigos/${id}` } : undefined}>
      {data.full && (
        <AppText variant="headline" color="pinkText">
          LOTADO
        </AppText>
      )}
      {data.friends.length === 0 ? <Empty>Nenhum amigo ainda.</Empty> : <Cells cells={data.friends.map(personCell)} />}
    </Card>,
    <Card key="c" title="comunidades" count={counts.communities} more={counts.communities ? { label: "ver todas", href: `/comunidades/${id}` } : undefined}>
      {data.communities.length === 0 ? <Empty>Nenhuma comunidade ainda.</Empty> : <Cells cells={data.communities.map(communityCell)} />}
    </Card>,
    ...(data.mutual.total > 0
      ? [
          <Card key="m" title="amigos em comum" count={data.mutual.total}>
            <Cells cells={data.mutual.items.map(personCell)} />
          </Card>,
        ]
      : []),
  ];
  return (
    <PersonPage title={head.name} head={head} current="perfil" reload={reload} right={right}>
      <Card main>
        <View style={styles.inline}>
          <AppText variant="largeTitle" accessibilityRole="header" aria-level={1}>
            {head.name}
          </AppText>
          <Badges badges={badgesOf(head)} size={20} />
        </View>
        <AppText variant="footnote" color="secondaryLabel">{`@${head.username}`}</AppText>
        <StatLine>
          <Stat label="scraps" icon="recados" value={counts.scraps} href={`/recados/${id}`} />
          <Stat label="fotos" icon="fotos" value={counts.photos} href={`/fotos/${id}`} />
          <Stat label="vídeos" icon="videos" value={counts.videos} href={`/videos/${id}`} />
          <Stat label="fãs" icon="estrela" value={counts.fans} href={`/fas/${id}`} />
          <RatingsRow ratings={data.ratings} />
        </StatLine>
        <Details page={data} me={mine} />
      </Card>
      {/* Os depoimentos logo abaixo das informações, como era: os mais recentes e o link para todos. */}
      <Card title="depoimentos" count={counts.testimonials} more={{ label: counts.testimonials || mine ? "ver todos" : "escrever um depoimento", href: `/depoimentos/${id}` }}>
        {data.testimonials.length === 0 && <Empty>Nenhum depoimento ainda.</Empty>}
        <View>
          {data.testimonials.map((t, i) => (
            <PostRow key={t.id} index={i} author={t.author} body={t.body} imageUrl={t.imageUrl} createdAt={t.createdAt} />
          ))}
        </View>
      </Card>
      {!mine && <Bonds page={data} remote={remote} />}
    </PersonPage>
  );
}

const styles = StyleSheet.create({
  bonds: { flexDirection: "row", flexWrap: "wrap", columnGap: space.md, rowGap: space.xs },
  inline: { flexDirection: "row", gap: 6, alignItems: "center" },
});
