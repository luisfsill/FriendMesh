import { type Href, router } from "expo-router";
import { Fragment } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Avatar } from "@/components/avatar";
import { Card } from "@/components/card";
import { Cells, communityCell, personCell } from "@/components/cells";
import { Empty, Loading, Notice } from "@/components/load";
import { PersonPage } from "@/components/person-page";
import { PixIcon } from "@/components/pix-icon";
import { PostRow } from "@/components/post-row";
import { RatingsRow } from "@/components/ratings";
import { Stripe } from "@/components/rows";
import { Stat, StatLine } from "@/components/stat-line";
import { TextLink } from "@/components/text-link";
import { TrialBanner } from "@/components/trial-banner";
import { luckOf } from "@/domain/luck";
import type { HomePage } from "@/domain/pages";
import { updateLine } from "@/domain/updates";
import { birthdayLabel } from "@/domain/person";
import { dayKey } from "@/domain/time";
import { whenLabel } from "@/domain/when";
import { homePage } from "@/services/people";
import { useAccess } from "@/state/access";
import { useRemote } from "@/state/use-remote";
import { space } from "@/theme";

const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;

function Pending({ data }: { data: HomePage }) {
  const { pending, birthdays, counts, head } = data;
  const lines: { text: string; href: Href }[] = [
    ...(pending.requests ? [{ text: `Você tem ${many(pending.requests, "pedido", "pedidos")} de amizade.`, href: `/amigos/${head.id}` as const }] : []),
    ...(pending.testimonials ? [{ text: `Você tem ${many(pending.testimonials, "depoimento", "depoimentos")} para aprovar.`, href: `/depoimentos/${head.id}` as const }] : []),
    ...(pending.scraps ? [{ text: `Você tem ${many(pending.scraps, "recado novo", "recados novos")}.`, href: `/recados/${head.id}` as const }] : []),
    ...(counts.messages ? [{ text: `Você tem ${many(counts.messages, "mensagem nova", "mensagens novas")}.`, href: "/mensagens" as const }] : []),
  ];
  if (lines.length === 0 && birthdays.length === 0) return null;
  const today = dayKey(new Date());
  return (
    <Notice>
      {lines.map((l) => (
        <TextLink key={l.text} href={l.href}>
          {l.text}
        </TextLink>
      ))}
      {birthdays.map((b) => (
        <View key={b.id} style={styles.inline}>
          <PixIcon name="aniversario" />
          <AppText variant="body">
            <TextLink href={`/recados/${b.id}`}>{b.name}</TextLink>
            {b.day === today ? " faz aniversário hoje!" : ` faz aniversário em ${birthdayLabel(b.day.slice(5))}.`}
          </AppText>
        </View>
      ))}
    </Notice>
  );
}

function Line({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View>
      <AppText variant="headline">{title}</AppText>
      <View style={styles.indent}>{children}</View>
    </View>
  );
}

function Welcome({ data }: { data: HomePage }) {
  const { head, counts, views, visitors } = data;
  return (
    <Card main>
      <AppText variant="largeTitle" accessibilityRole="header" aria-level={1}>
        {`Bem-vindo(a), ${head.name}`}
      </AppText>
      <StatLine>
        <Stat label="recados" icon="recados" value={counts.scraps} href={`/recados/${head.id}`} />
        <Stat label="fotos" icon="fotos" value={counts.photos} href={`/fotos/${head.id}`} />
        <Stat label="fotos comigo" icon="fotos" value={counts.photosWith} href={`/fotos-com/${head.id}`} />
        <Stat label="fãs" icon="estrela" value={counts.fans} href={`/fas/${head.id}`} />
        <Stat label="mensagens" icon="mensagens" value={counts.messages} href="/mensagens" />
        <RatingsRow ratings={data.ratings} />
      </StatLine>
      <Pending data={data} />
      <Line title="Visualizações de perfil:">
        <AppText variant="body">{`Total: ${views.total.toLocaleString("pt-BR")}, Última semana: ${views.week.toLocaleString("pt-BR")}, Ontem: ${views.yesterday.toLocaleString("pt-BR")}`}</AppText>
      </Line>
      <Line title="Sorte de hoje:">
        <View style={styles.inline}>
          <PixIcon name="sorte" />
          <AppText variant="body" style={styles.shrink}>
            {luckOf(head.id, new Date())}
          </AppText>
        </View>
      </Line>
      <Line title="Visitantes recentes:">
        {visitors === null ? (
          <AppText variant="body">
            {"Você desligou as visitas. "}
            <TextLink href="/configuracoes">Ligar de novo</TextLink>
          </AppText>
        ) : visitors.length === 0 ? (
          <AppText variant="body" color="secondaryLabel">
            Ninguém passou por aqui ainda. Que tal visitar alguém?
          </AppText>
        ) : (
          <AppText variant="body">
            {visitors.map((v, i) => (
              <Fragment key={v.id}>
                {i > 0 && ", "}
                <TextLink href={`/perfil/${v.id}`}>{v.name}</TextLink>
              </Fragment>
            ))}
          </AppText>
        )}
      </Line>
    </Card>
  );
}

function Updates({ data }: { data: HomePage }) {
  return (
    <Card title="atualizações dos amigos">
      {data.updates.length === 0 && <Empty>Quando seus amigos fizerem alguma coisa, aparece aqui.</Empty>}
      <View>
      {data.updates.map((u, i) => (
        <Stripe key={u.id} index={i}>
          <Avatar url={u.actor.avatarUrl} size={32} />
          <View style={styles.shrink}>
            <AppText variant="body">
              {updateLine(u).map((piece, n) =>
                typeof piece === "string" ? (
                  piece
                ) : (
                  <TextLink key={n} href={piece.to as Href}>
                    {piece.label}
                  </TextLink>
                ),
              )}
            </AppText>
            <AppText variant="caption" color="secondaryLabel">
              {whenLabel(u.createdAt, new Date())}
            </AppText>
          </View>
        </Stripe>
      ))}
      </View>
    </Card>
  );
}

export default function HomeScreen() {
  const { profile } = useAccess();
  const me = profile?.id ?? "";
  const { data, error, reload } = useRemote("home", homePage);
  if (!data) return <Loading error={error} onRetry={() => void reload()} />;
  const { counts } = data;
  const right = [
    <Card key="a" title="amigos" count={counts.friends} more={{ label: "ver todos", href: `/amigos/${me}` }}>
      {data.friends.length === 0 ? <Empty>Use a pesquisa lá em cima para achar seus amigos.</Empty> : <Cells cells={data.friends.map(personCell)} />}
    </Card>,
    <Card key="c" title="comunidades" count={counts.communities} more={{ label: "ver todas", href: `/comunidades/${me}` }}>
      {data.communities.length === 0 ? <Empty>Participe de uma comunidade para ela aparecer aqui.</Empty> : <Cells cells={data.communities.map(communityCell)} />}
    </Card>,
    ...(data.suggestions.length
      ? [
          <Card key="s" title="sugestões de amigos">
            <Cells cells={data.suggestions.map((s) => ({ ...personCell(s), label: s.name, detail: many(s.mutual, "em comum", "em comum") }))} />
          </Card>,
        ]
      : []),
  ];
  return (
    <PersonPage title="Início" head={data.head} current={null} reload={reload} right={right}>
      <TrialBanner profile={profile} now={new Date()} onSeePlans={() => router.push("/renovar")} />
      <Welcome data={data} />
      {data.testimonials.length > 0 && (
        <Card title="depoimentos" count={counts.testimonials} more={{ label: "ver todos", href: `/depoimentos/${me}` }}>
          <View>
            {data.testimonials.map((t, i) => (
              <PostRow key={t.id} index={i} author={t.author} body={t.body} imageUrl={t.imageUrl} createdAt={t.createdAt} />
            ))}
          </View>
        </Card>
      )}
      <Updates data={data} />
    </PersonPage>
  );
}

const styles = StyleSheet.create({
  inline: { flexDirection: "row", gap: 6, alignItems: "center" },
  indent: { paddingLeft: space.xs },
  shrink: { flexShrink: 1 },
});
