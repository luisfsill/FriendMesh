import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Card } from "@/components/card";
import { Checkbox } from "@/components/checkbox";
import { Crumbs } from "@/components/crumbs";
import { Empty, ErrorLine, Loading } from "@/components/load";
import { Pager } from "@/components/pager";
import { PersonPage } from "@/components/person-page";
import { PostRow } from "@/components/post-row";
import { RichEditor } from "@/components/rich-editor";
import { SmallButton } from "@/components/small-button";
import { TextAction } from "@/components/text-link";
import { TrashButton } from "@/components/trash-button";
import type { Scrap } from "@/domain/pages";
import { pageCount } from "@/domain/when";
import { pickImages } from "@/services/images";
import { deleteScraps, postScrap, scrapsOf } from "@/services/scraps";
import { useMe } from "@/state/use-me";
import { useAction, useRemote } from "@/state/use-remote";
import { askReport } from "@/state/use-report";
import { scrapsSeen } from "@/state/use-scrap-news";
import { confirm } from "@/state/use-sign-out";
import { space } from "@/theme";

const SIZES = [10, 20, 30] as const;
const pickOne = async () => (await pickImages())[0] ?? null;

function ScrapRow({ scrap, index, me, owner, picked, onPick, onDelete }: { scrap: Scrap; index: number; me: string; owner: boolean; picked: boolean; onPick: () => void; onDelete: () => void }) {
  const [answering, setAnswering] = useState(false);
  const [sent, setSent] = useState(false);
  const mine = scrap.author.id === me;
  return (
    <View>
      <PostRow
        index={index}
        author={scrap.author}
        body={scrap.body}
        imageUrl={scrap.imageUrl}
        createdAt={scrap.createdAt}
        tag={scrap.friendsOnly ? "só amigos" : undefined}
        side={
          <View style={styles.side}>
            {(owner || mine) && <TrashButton label="Apagar o scrap" onPress={onDelete} />}
            {owner && <Checkbox label={`Selecionar o scrap de ${scrap.author.name}`} checked={picked} onToggle={onPick} bare />}
          </View>
        }
        actions={
          <>
            {!mine && scrap.author.open && <TextAction label={sent ? "respondido" : "responder"} variant="footnote" onPress={() => setAnswering((a) => !a)} />}
            {!mine && <TextAction label="denunciar" variant="footnote" color="secondaryLabel" onPress={() => askReport("scrap", scrap.id, "este scrap")} />}
          </>
        }
      />
      {answering && (
        <View style={styles.answer}>
          <RichEditor
            label={`Responder na página de ${scrap.author.name}`}
            submit="enviar scrap"
            autoFocus
            onCancel={() => setAnswering(false)}
            onSubmit={async (text) => {
              await postScrap(me, scrap.author.id, text);
              setAnswering(false);
              setSent(true);
            }}
          />
        </View>
      )}
    </View>
  );
}

export default function ScrapsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useMe();
  const [page, setPage] = useState(1);
  const [per, setPer] = useState<number>(SIZES[0]);
  const [picked, setPicked] = useState<readonly number[]>([]);
  const action = useAction();
  const { data, error, reload } = useRemote(`recados:${id}:${page}:${per}`, async () => {
    const found = await scrapsOf(id, page, per);
    if (id === me) scrapsSeen();
    return found;
  });
  if (!data) return <Loading error={error} onRetry={() => void reload()} />;
  const owner = id === me;
  const { head, items, total } = data;
  const title = owner ? "Minha página de scraps" : `Página de scraps de ${head.name}`;
  const remove = (ids: readonly number[]) =>
    confirm(ids.length === 1 ? "Apagar o scrap?" : `Apagar ${ids.length} scraps?`, "Não há como desfazer.", "Apagar", () =>
      void action.run(async () => {
        await deleteScraps(ids);
        setPicked([]);
        // Apagou tudo o que havia na última página: volta uma.
        if (page > 1 && ids.length >= items.length) setPage(page - 1);
        else await reload();
      }),
    );
  return (
    <PersonPage title={title} head={head} current="recados" reload={reload}>
      {data.canWrite && (
        <Card>
          <RichEditor
            label={owner ? "Deixe um scrap na sua página" : `Escreva um scrap para ${head.name}`}
            submit="enviar scrap"
            onPickImage={pickOne}
            onSubmit={async (text, image) => {
              await postScrap(me, id, text, image);
              if (page === 1) await reload();
              else setPage(1);
            }}
          />
        </Card>
      )}
      <Card main>
        <AppText variant="title1" accessibilityRole="header" aria-level={1}>
          {`${title} (${total.toLocaleString("pt-BR")})`}
        </AppText>
        <Crumbs trail={[{ label: "Início", href: "/" }, ...(owner ? [] : [{ label: head.name, href: `/perfil/${id}` as const }])]} current="Scraps" />
        {!data.canRead ? (
          <Empty>{`Só os amigos de ${head.name} leem os scraps.`}</Empty>
        ) : (
          <>
            {items.length > 0 && (
              <View style={styles.bar}>
                {owner && <SmallButton label="excluir scraps selecionados" disabled={picked.length === 0} onPress={() => remove(picked)} />}
                {owner && <TextAction inline label={picked.length === items.length ? "nenhum" : "todos"} variant="footnote" onPress={() => setPicked(picked.length === items.length ? [] : items.map((s) => s.id))} />}
                <View style={styles.sizes}>
                  <AppText variant="footnote" color="secondaryLabel">
                    ver
                  </AppText>
                  {SIZES.map((n) =>
                    n === per ? (
                      <AppText key={n} variant="footnote" style={styles.bold}>
                        {n}
                      </AppText>
                    ) : (
                      <TextAction
                        key={n}
                        inline
                        label={String(n)}
                        variant="footnote"
                        onPress={() => {
                          setPer(n);
                          setPage(1);
                          setPicked([]);
                        }}
                      />
                    ),
                  )}
                </View>
              </View>
            )}
            <ErrorLine text={action.error ?? error} />
            {items.length === 0 && <Empty>{data.canWrite ? "Nenhum scrap ainda. Deixe o primeiro!" : "Nenhum scrap ainda."}</Empty>}
            <View>
              {items.map((s, i) => (
                <ScrapRow
                  key={s.id}
                  scrap={s}
                  index={i}
                  me={me}
                  owner={owner}
                  picked={picked.includes(s.id)}
                  onPick={() => setPicked((p) => (p.includes(s.id) ? p.filter((x) => x !== s.id) : [...p, s.id]))}
                  onDelete={() => remove([s.id])}
                />
              ))}
            </View>
            <Pager
              page={page}
              pages={pageCount(total, per)}
              onPage={(n) => {
                setPage(n);
                setPicked([]);
              }}
            />
          </>
        )}
      </Card>
    </PersonPage>
  );
}

const styles = StyleSheet.create({
  side: { flexDirection: "row", alignItems: "center", gap: space.sm },
  answer: { padding: space.md },
  bar: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: space.md },
  sizes: { flexDirection: "row", alignItems: "center", gap: space.md, marginLeft: "auto" },
  bold: { fontWeight: "700" },
});
