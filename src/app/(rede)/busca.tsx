import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Card } from "@/components/card";
import { CommunityRow } from "@/components/community-row";
import { Empty, LoadingCard } from "@/components/load";
import { Page } from "@/components/page";
import { PersonRow } from "@/components/person-row";
import { PixIcon } from "@/components/pix-icon";
import { Stripe } from "@/components/rows";
import { SearchBox } from "@/components/search-box";
import { SegmentedTabs } from "@/components/segmented-tabs";
import { TextLink } from "@/components/text-link";
import { personLine } from "@/domain/person";
import { whenLabel } from "@/domain/when";
import { searchAll } from "@/services/people";
import { useRemote } from "@/state/use-remote";
import { space, useWide } from "@/theme";

type Tab = "pessoas" | "comunidades" | "topicos";

/** No celular o campo fica aqui: a lupa do topo abre esta página. Na tela larga ele está na barra. */
export default function SearchScreen() {
  const { q = "" } = useLocalSearchParams<{ q?: string }>();
  const wide = useWide();
  return (
    <Page title={q ? `Pesquisa: ${q}` : "Pesquisar"}>
      {!wide && (
        <Card>
          <AppText variant="title1" accessibilityRole="header" aria-level={1}>
            Pesquisar
          </AppText>
          <SearchBox key={q} full initial={q} />
        </Card>
      )}
      {(wide || q !== "") && <Results q={q} />}
    </Page>
  );
}

function Results({ q }: { q: string }) {
  const wide = useWide();
  const { data, error, reload } = useRemote(`busca:${q}`, () => searchAll(q));
  const [picked, setPicked] = useState<{ q: string; tab: Tab } | null>(null);
  if (!data) return <LoadingCard error={error} onRetry={() => void reload()} />;
  const { people, communities, topics } = data;
  // Sem escolha para esta busca, abre na primeira aba com resultado.
  const first: Tab = people.length ? "pessoas" : communities.length ? "comunidades" : topics.length ? "topicos" : "pessoas";
  const tab = picked?.q === q ? picked.tab : first;
  const short = q.trim().replace(/^@/, "").length < 2;
  return (
    <Card main>
      <AppText variant="title1" accessibilityRole="header" aria-level={wide ? 1 : 2}>{`Resultados para “${q}”`}</AppText>
      {short && <Empty>Digite pelo menos duas letras.</Empty>}
      <SegmentedTabs
        options={[
          { value: "pessoas", label: `pessoas (${people.length})` },
          { value: "comunidades", label: `comunidades (${communities.length})` },
          { value: "topicos", label: `tópicos (${topics.length})` },
        ]}
        value={tab}
        onChange={(t) => setPicked({ q, tab: t })}
      />
      {tab === "pessoas" && (
        <View>
          {!data.listed ? (
            <AppText variant="body" style={styles.pad}>
              {"Para pesquisar pessoas, ligue “Aparecer na busca” em "}
              <TextLink href="/configuracoes">Configurações</TextLink>.
            </AppText>
          ) : (
            people.length === 0 && !short && <Empty>Ninguém com esse nome ou @.</Empty>
          )}
          {people.map((p, i) => (
            <PersonRow key={p.id} person={p} index={i} detail={[`@${p.username}`, ...personLine(p)].join(" · ")} />
          ))}
        </View>
      )}
      {tab === "comunidades" && (
        <View>
          {communities.length === 0 && !short && <Empty>Nenhuma comunidade com esse nome.</Empty>}
          {communities.map((c, i) => (
            <CommunityRow key={c.id} community={c} index={i} />
          ))}
        </View>
      )}
      {tab === "topicos" && (
        <View>
          {topics.length === 0 && !short && <Empty>Nenhum tópico com essas palavras.</Empty>}
          {topics.map((t, i) => (
            <Stripe key={t.id} index={i}>
              <PixIcon name="forum" />
              <View style={styles.grow}>
                <TextLink href={`/topico/${t.id}`} variant="headline">
                  {t.title}
                </TextLink>
                <AppText variant="footnote" color="secondaryLabel">{`em ${t.community}, última resposta ${whenLabel(t.lastAt, new Date())}`}</AppText>
              </View>
            </Stripe>
          ))}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({ grow: { flex: 1 }, pad: { paddingVertical: space.sm } });
