import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Card } from "@/components/card";
import { CommunityRow } from "@/components/community-row";
import { Empty, ErrorLine } from "@/components/load";
import { Page } from "@/components/page";
import { Pager } from "@/components/pager";
import { SmallButton } from "@/components/small-button";
import { TextField } from "@/components/text-field";
import { TextLink } from "@/components/text-link";
import { CATEGORIES, PER_PAGE } from "@/domain/community";
import { pageCount } from "@/domain/when";
import { browseCommunities, communitiesOf } from "@/services/communities";
import { useMe } from "@/state/use-me";
import { useRemote } from "@/state/use-remote";
import { space, useWide } from "@/theme";

function Mine() {
  const me = useMe();
  const { data, error } = useRemote(`comunidades-de:${me}:1`, () => communitiesOf(me, 1));
  return (
    <Card title="minhas comunidades" count={data?.total} more={data && data.total > 5 ? { label: "ver todas", href: `/comunidades/${me}` } : undefined}>
      <ErrorLine text={error} />
      {data?.total === 0 && <Empty>Você ainda não participa de nenhuma. Escolha uma categoria ou crie a sua.</Empty>}
      <View>
        {data?.items.slice(0, 5).map((c, i) => (
          <CommunityRow key={c.id} community={c} index={i} />
        ))}
      </View>
    </Card>
  );
}

/** Buscar por nome dentro de uma categoria ou em todas. */
function Browse({ category }: { category: string | null }) {
  const [typed, setTyped] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const { data, error } = useRemote(`explorar:${category ?? ""}:${q}:${page}`, () => browseCommunities(category, q, page));
  const search = () => {
    setQ(typed.trim());
    setPage(1);
  };
  return (
    <Card main>
      <AppText variant="title1" accessibilityRole="header" aria-level={1}>
        {category ?? "Comunidades"}
      </AppText>
      <View style={styles.search}>
        <TextField bare label="Buscar comunidade pelo nome" placeholder="buscar comunidade" value={typed} onChangeText={setTyped} onSubmitEditing={search} returnKeyType="search" />
        <SmallButton label="buscar" strong onPress={search} />
      </View>
      <ErrorLine text={error} />
      {data?.total === 0 && <Empty>{q ? "Nenhuma comunidade com esse nome." : "Nenhuma comunidade aqui ainda. Que tal criar a primeira?"}</Empty>}
      <View>
        {data?.items.map((c, i) => (
          <CommunityRow key={c.id} community={c} index={i} />
        ))}
      </View>
      {data && <Pager page={page} pages={pageCount(data.total, PER_PAGE.members)} onPage={setPage} />}
    </Card>
  );
}

export default function CommunitiesScreen() {
  const { categoria } = useLocalSearchParams<{ categoria?: string }>();
  const category = CATEGORIES.find((c) => c === categoria) ?? null;
  const wide = useWide();
  const categories = (
    <Card title="categorias">
      <View style={wide ? styles.column : styles.wrap}>
        <TextLink href="/comunidades" style={[styles.category, !category && styles.on]}>
          Todas
        </TextLink>
        {CATEGORIES.map((c) => (
          <TextLink key={c} href={{ pathname: "/comunidades", params: { categoria: c } }} style={[styles.category, c === category && styles.on]}>
            {c}
          </TextLink>
        ))}
      </View>
    </Card>
  );
  return (
    <Page
      title={category ?? "Comunidades"}
      left={
        <View style={styles.left}>
          <SmallButton label="criar comunidade" strong onPress={() => router.push("/comunidade/nova")} />
          {wide && categories}
        </View>
      }>
      {!category && <Mine />}
      <Browse key={category ?? "todas"} category={category} />
      {!wide && categories}
    </Page>
  );
}

const styles = StyleSheet.create({
  left: { gap: 10 },
  column: { gap: 1 },
  wrap: { flexDirection: "row", flexWrap: "wrap", columnGap: space.lg },
  category: { paddingVertical: 4 },
  on: { fontWeight: "700" },
  search: { flexDirection: "row", gap: space.sm, alignItems: "center", paddingRight: space.lg },
});
