import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Card } from "@/components/card";
import { Checkbox } from "@/components/checkbox";
import { CommunityFrame } from "@/components/community-frame";
import { Crumbs } from "@/components/crumbs";
import { Empty, ErrorLine, Loading } from "@/components/load";
import { Pager } from "@/components/pager";
import { PixIcon } from "@/components/pix-icon";
import { PostRow } from "@/components/post-row";
import { RichEditor } from "@/components/rich-editor";
import { SmallButton } from "@/components/small-button";
import { TextAction } from "@/components/text-link";
import { authorName } from "@/components/topic-row";
import { type Author, isMember, isModerator, PER_PAGE } from "@/domain/community";
import { pageCount } from "@/domain/when";
import { deleteReply, kickAuthor, manageTopic, replyTopic, topicPage } from "@/services/communities";
import { useNumber } from "@/state/use-community";
import { useAction, useRemote } from "@/state/use-remote";
import { askReport } from "@/state/use-report";
import { confirm } from "@/state/use-sign-out";
import { space } from "@/theme";

export default function TopicScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = useNumber(params.id);
  const [page, setPage] = useState(1);
  const [anon, setAnon] = useState(false);
  const action = useAction();
  const { data, error, reload } = useRemote(`topico:${id}:${page}`, () => topicPage(id, page));
  if (!data) return <Loading error={error} onRetry={() => void reload()} />;
  const { head, topic, items, total } = data;
  const member = isMember(head.standing);
  const moderator = isModerator(head.standing);
  const pages = pageCount(total, PER_PAGE.replies);
  const then = (work: () => Promise<unknown>) =>
    void action.run(async () => {
      await work();
      await reload();
    });

  /** Apagar, expulsar e denunciar, iguais para o tópico e para cada resposta. */
  const tools = (kind: "topic" | "reply", ref: number, author: Author, onDelete: () => void) => (
    <>
      {(author.mine || moderator) && <TextAction label="apagar" variant="footnote" onPress={onDelete} />}
      {moderator && !author.mine && (
        <TextAction
          label="expulsar quem escreveu"
          variant="footnote"
          onPress={() => confirm("Expulsar da comunidade?", author.anonymous ? "Quem escreveu não participa mais da comunidade. Você não fica sabendo quem é, e a lista de membros continua igual. Dono e moderador não podem ser expulsos assim." : `${authorName(author)} sai da comunidade e não volta.`, "Expulsar", () => then(() => kickAuthor(kind, ref)))}
        />
      )}
      {!author.mine && <TextAction label="denunciar" variant="footnote" color="secondaryLabel" onPress={() => askReport(kind, ref, "esta mensagem")} />}
    </>
  );

  return (
    <CommunityFrame title={topic.title} head={head} current="forum" reload={reload}>
      <Card main>
        <View style={styles.title}>
          {topic.pinned && <PixIcon name="fixado" />}
          {topic.locked && <PixIcon name="trancado" />}
          <AppText variant="title1" accessibilityRole="header" aria-level={1} style={styles.shrink}>
            {topic.title}
          </AppText>
        </View>
        <Crumbs trail={[{ label: head.name, href: `/comunidade/${head.id}` }, { label: "Fórum", href: `/comunidade/${head.id}/forum` }]} current={topic.title} />
        {moderator && (
          <View style={styles.tools}>
            <SmallButton label={topic.pinned ? "desafixar" : "fixar"} onPress={() => then(() => manageTopic(id, topic.pinned ? "unpin" : "pin"))} />
            <SmallButton label={topic.locked ? "destrancar" : "trancar"} onPress={() => then(() => manageTopic(id, topic.locked ? "unlock" : "lock"))} />
          </View>
        )}
        <ErrorLine text={action.error ?? error} />
        <Pager page={page} pages={pages} onPage={setPage} />
        <View>
          {page === 1 && (
            <PostRow
              index={1}
              author={topic.person}
              as={authorName(topic)}
              body={topic.body}
              createdAt={topic.createdAt}
              actions={tools("topic", id, topic, () =>
                confirm("Apagar o tópico?", "Todas as respostas somem junto. Não há como desfazer.", "Apagar", () =>
                  void action.run(() => manageTopic(id, "delete")).then((ok) => {
                    if (ok) router.replace(`/comunidade/${head.id}/forum`);
                  }),
                ),
              )}
            />
          )}
          {items.map((r, i) => (
            <PostRow
              key={r.id}
              index={i}
              author={r.person}
              as={authorName(r)}
              body={r.body}
              createdAt={r.createdAt}
              actions={tools("reply", r.id, r, () => confirm("Apagar a resposta?", "Não há como desfazer.", "Apagar", () => then(() => deleteReply(r.id))))}
            />
          ))}
        </View>
        <Pager page={page} pages={pages} onPage={setPage} />
        {topic.locked && <Empty>Este tópico está trancado: ninguém mais responde.</Empty>}
        {!topic.locked && !member && <Empty>Participe da comunidade para responder.</Empty>}
      </Card>
      {!topic.locked && member && (
        <Card title="responder">
          {head.anonymous && <Checkbox label="Escrever como anônimo" checked={anon} onToggle={() => setAnon((a) => !a)} />}
          <RichEditor
            label="Sua resposta"
            submit="responder"
            max={6000}
            onSubmit={async (text) => {
              await replyTopic(id, text, anon);
              // A resposta nova fica na última página.
              const last = pageCount(total + 1, PER_PAGE.replies);
              if (last === page) await reload();
              else setPage(last);
            }}
          />
        </Card>
      )}
    </CommunityFrame>
  );
}

const styles = StyleSheet.create({
  title: { flexDirection: "row", alignItems: "center", gap: 6, paddingRight: space.xl },
  shrink: { flexShrink: 1 },
  tools: { flexDirection: "row", gap: space.sm },
});
