import type { Href } from "expo-router";
import { Fragment } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Avatar } from "@/components/avatar";
import { Card } from "@/components/card";
import { Cells, communityCell, personCell } from "@/components/cells";
import { FriendRequests } from "@/components/friend-requests";
import { Empty, ErrorLine, Loading, Notice } from "@/components/load";
import { PendingTestimonials } from "@/components/pending-testimonials";
import { PersonPage } from "@/components/person-page";
import { PixIcon } from "@/components/pix-icon";
import { PostRow } from "@/components/post-row";
import { RichEditor } from "@/components/rich-editor";
import { RatingsRow } from "@/components/ratings";
import { Stripe } from "@/components/rows";
import { Stat, StatLine } from "@/components/stat-line";
import { TextAction, TextLink } from "@/components/text-link";
import { TrashButton } from "@/components/trash-button";
import { luckOf } from "@/domain/luck";
import type { HomePage } from "@/domain/pages";
import { postOf, updateLine } from "@/domain/updates";
import { birthdayLabel } from "@/domain/person";
import { dayKey } from "@/domain/time";
import { whenLabel } from "@/domain/when";
import { pickImages } from "@/services/images";
import { createPost, deletePost } from "@/services/posts";
import { answerTestimonial, testimonialsOf } from "@/services/scraps";
import { useAccess } from "@/state/access";
import { useRequests } from "@/state/use-friends";
import { useAction, useRemote } from "@/state/use-remote";
import { askReport } from "@/state/use-report";
import { readHome } from "@/state/use-scrap-news";
import { confirm } from "@/state/use-sign-out";
import { space, useWide } from "@/theme";

const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;

/** O quadro amarelo: só o que se lê. O que pede resposta (pedidos e depoimentos) tem cartão próprio, logo abaixo. */
function News({ data }: { data: HomePage }) {
  const { pending, birthdays, counts, head } = data;
  const lines: { text: string; href: Href }[] = [
    ...(pending.scraps ? [{ text: `Você tem ${many(pending.scraps, "scrap novo", "scraps novos")}.`, href: `/recados/${head.id}` as const }] : []),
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
  const wide = useWide();
  return (
    <Card main>
      <AppText variant="largeTitle" accessibilityRole="header" aria-level={1}>
        {`Bem-vindo(a), ${head.name}`}
      </AppText>
      <StatLine>
        <Stat label="scraps" icon="recados" value={counts.scraps} href={`/recados/${head.id}`} />
        <Stat label="fotos" icon="fotos" value={counts.photos} href={`/fotos/${head.id}`} />
        <Stat label="fotos comigo" icon="fotos" value={counts.photosWith} href={`/fotos-com/${head.id}`} />
        <Stat label="fãs" icon="estrela" value={counts.fans} href={`/fas/${head.id}`} />
        {/* No celular, o número das mensagens já está no topo da tela. */}
        {wide && <Stat label="mensagens" icon="mensagens" value={counts.messages} href="/mensagens" />}
        <RatingsRow ratings={data.ratings} />
      </StatLine>
      <News data={data} />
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

/** Quantos pedidos e depoimentos cabem no Início antes do "ver todos". */
const FIRST = 5;

function Requests({ me, onChange }: { me: string; onChange: () => Promise<void> }) {
  const { outgoing: _, ...requests } = useRequests(onChange);
  return <FriendRequests {...requests} first={{ count: FIRST, all: `/amigos/${me}` }} />;
}

function Testimonials({ me, onChange }: { me: string; onChange: () => Promise<void> }) {
  const { data, error, reload } = useRemote(`depoimentos:${me}`, () => testimonialsOf(me));
  const action = useAction();
  const answer = (id: number, accept: boolean) =>
    void action.run(async () => {
      await answerTestimonial(id, accept);
      await Promise.all([reload(), onChange()]);
    });
  return <PendingTestimonials items={data?.pending ?? []} busy={action.busy} error={action.error ?? error} onAnswer={answer} first={{ count: FIRST, all: `/depoimentos/${me}` }} />;
}

const pickOne = async () => (await pickImages())[0] ?? null;

/** O feed: um campo para postar e, embaixo, os posts e as atualizações da rede toda. */
function Feed({ data, me, isAdmin, reload }: { data: HomePage; me: string; isAdmin: boolean; reload: () => Promise<void> }) {
  const action = useAction();
  const remove = (id: number) =>
    confirm("Apagar o post?", "Ele some do feed e não há como desfazer.", "Apagar", () =>
      void action.run(async () => {
        await deletePost(id);
        await reload();
      }),
    );
  return (
    <Card title="feed">
      <RichEditor
        label="O que você está pensando?"
        submit="publicar"
        onPickImage={pickOne}
        onSubmit={async (body, image) => {
          await createPost(me, body, image);
          await reload();
        }}
      />
      <ErrorLine text={action.error} />
      {data.updates.length === 0 && <Empty>Ainda não há nada no feed. Escreva o primeiro post!</Empty>}
      <View>
        {data.updates.map((u, i) =>
          u.kind === "post" ? (
            <PostRow
              key={`p${u.id}`}
              index={i}
              author={u.actor}
              {...postOf(u)}
              createdAt={u.createdAt}
              side={(u.actor.id === me || isAdmin) && <TrashButton label="Apagar o post" onPress={() => remove(u.id)} />}
              actions={u.actor.id !== me && <TextAction label="denunciar" variant="footnote" color="secondaryLabel" onPress={() => askReport("post", u.id, "este post")} />}
            />
          ) : (
            <Stripe key={`u${u.id}`} index={i}>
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
          ),
        )}
      </View>
    </Card>
  );
}

export default function HomeScreen() {
  const { profile, isAdmin } = useAccess();
  const me = profile?.id ?? "";
  const { data, error, reload } = useRemote("home", readHome);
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
      <Welcome data={data} />
      {data.pending.requests > 0 && <Requests me={me} onChange={reload} />}
      {data.pending.testimonials > 0 && <Testimonials me={me} onChange={reload} />}
      {data.testimonials.length > 0 && (
        <Card title="depoimentos" count={counts.testimonials} more={{ label: "ver todos", href: `/depoimentos/${me}` }}>
          <View>
            {data.testimonials.map((t, i) => (
              <PostRow key={t.id} index={i} author={t.author} body={t.body} imageUrl={t.imageUrl} createdAt={t.createdAt} />
            ))}
          </View>
        </Card>
      )}
      <Feed data={data} me={me} isAdmin={isAdmin} reload={reload} />
    </PersonPage>
  );
}

const styles = StyleSheet.create({
  inline: { flexDirection: "row", gap: 6, alignItems: "center" },
  indent: { paddingLeft: space.xs },
  shrink: { flexShrink: 1 },
});
