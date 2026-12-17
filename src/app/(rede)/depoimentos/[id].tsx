import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { AppText } from "@/components/app-text";
import { Card } from "@/components/card";
import { Crumbs } from "@/components/crumbs";
import { Empty, ErrorLine, Loading } from "@/components/load";
import { PersonPage } from "@/components/person-page";
import { PostRow } from "@/components/post-row";
import { RichEditor } from "@/components/rich-editor";
import { SmallButton } from "@/components/small-button";
import { TextAction } from "@/components/text-link";
import type { Testimonial } from "@/domain/pages";
import { answerTestimonial, deleteTestimonial, editTestimonial, testimonialsOf, writeTestimonial } from "@/services/scraps";
import { useMe } from "@/state/use-me";
import { useAction, useRemote } from "@/state/use-remote";
import { askReport } from "@/state/use-report";
import { confirm } from "@/state/use-sign-out";

export default function TestimonialsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useMe();
  const action = useAction();
  const [editing, setEditing] = useState<number | null>(null);
  const { data, error, reload } = useRemote(`depoimentos:${id}`, () => testimonialsOf(id));
  if (!data) return <Loading error={error} onRetry={() => void reload()} />;
  const { head } = data;
  const owner = id === me;
  const then = (work: () => Promise<unknown>) =>
    void action.run(async () => {
      await work();
      await reload();
    });
  const remove = (t: Testimonial) => confirm("Apagar o depoimento?", "Ele sai do perfil e não há como desfazer.", "Apagar", () => then(() => deleteTestimonial(t.id)));

  const row = (t: Testimonial, i: number) => {
    const mine = t.author.id === me;
    if (editing === t.id) {
      return (
        <RichEditor
          key={t.id}
          label="Editar depoimento"
          submit="salvar"
          initial={t.body}
          autoFocus
          onCancel={() => setEditing(null)}
          onSubmit={async (text) => {
            await editTestimonial(t.id, text);
            setEditing(null);
            await reload();
          }}
        />
      );
    }
    return (
      <PostRow
        key={t.id}
        index={i}
        author={t.author}
        body={t.body}
        imageUrl={t.imageUrl}
        createdAt={t.createdAt}
        tag={t.pending ? "esperando aprovação" : undefined}
        actions={
          <>
            {owner && t.pending && <SmallButton label="aceitar" strong onPress={() => then(() => answerTestimonial(t.id, true))} />}
            {owner && t.pending && (
              <SmallButton label="recusar" onPress={() => confirm("Recusar o depoimento?", `${t.author.name} não fica sabendo. O texto é apagado.`, "Recusar", () => then(() => answerTestimonial(t.id, false)))} />
            )}
            {mine && <TextAction label="editar" variant="footnote" onPress={() => setEditing(t.id)} />}
            {(mine || (owner && !t.pending)) && <TextAction label="apagar" variant="footnote" onPress={() => remove(t)} />}
            {!mine && <TextAction label="denunciar" variant="footnote" color="secondaryLabel" onPress={() => askReport("testimonial", t.id, "este depoimento")} />}
          </>
        }
      />
    );
  };

  return (
    <PersonPage title={`Depoimentos de ${head.name}`} head={head} current="depoimentos" reload={reload}>
      <ErrorLine text={action.error ?? error} />
      {data.pending.length > 0 && (
        <Card title="esperando a sua aprovação" count={data.pending.length}>
          <AppText variant="footnote" color="secondaryLabel">
            Só você lê estes depoimentos até aceitar.
          </AppText>
          <View>{data.pending.map(row)}</View>
        </Card>
      )}
      <Card main>
        <AppText variant="title1" accessibilityRole="header" aria-level={1}>
          {owner ? "Meus depoimentos" : `Depoimentos de ${head.name}`}
        </AppText>
        <Crumbs trail={[{ label: "Início", href: "/" }, ...(owner ? [] : [{ label: head.name, href: `/perfil/${id}` as const }])]} current="Depoimentos" />
        {data.items.length === 0 && <Empty>Nenhum depoimento ainda.</Empty>}
        <View>{data.items.map(row)}</View>
      </Card>
      {data.mine.length > 0 && (
        <Card title="os seus, esperando resposta" count={data.mine.length}>
          <View>{data.mine.map(row)}</View>
        </Card>
      )}
      {data.canWrite && (
        <Card title={`escrever um depoimento para ${head.name}`}>
          <RichEditor
            label={`O que você quer dizer sobre ${head.name}?`}
            submit="enviar depoimento"
            onSubmit={async (text) => {
              await writeTestimonial(id, text);
              await reload();
            }}
          />
          <AppText variant="footnote" color="secondaryLabel">{`${head.name} precisa aceitar antes de aparecer no perfil.`}</AppText>
        </Card>
      )}
      {!owner && !data.canWrite && <Empty>Só amigos escrevem depoimentos.</Empty>}
    </PersonPage>
  );
}
