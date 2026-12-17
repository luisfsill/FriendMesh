import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { AppText } from "@/components/app-text";
import { Card } from "@/components/card";
import { CommunityFrame } from "@/components/community-frame";
import { Crumbs } from "@/components/crumbs";
import { Empty, ErrorLine, Loading } from "@/components/load";
import { Pager } from "@/components/pager";
import { PersonRow } from "@/components/person-row";
import { SegmentedTabs } from "@/components/segmented-tabs";
import { SmallButton } from "@/components/small-button";
import { isModerator, type Member, PER_PAGE, ROLE_LABEL } from "@/domain/community";
import { pageCount } from "@/domain/when";
import { communityMembers, type MemberAction, manageMember } from "@/services/communities";
import { useNumber } from "@/state/use-community";
import { useMe } from "@/state/use-me";
import { useAction, useRemote } from "@/state/use-remote";
import { confirm } from "@/state/use-sign-out";

type Tab = "active" | "pending" | "banned";
const EMPTY: Record<Tab, string> = { active: "Nenhum membro para mostrar.", pending: "Ninguém esperando aprovação.", banned: "Ninguém foi expulso." };

export default function MembersScreen() {
  const params = useLocalSearchParams<{ id: string; aba?: string }>();
  const id = useNumber(params.id);
  const me = useMe();
  const [tab, setTab] = useState<Tab>(params.aba === "pending" ? "pending" : "active");
  const [page, setPage] = useState(1);
  const action = useAction();
  const { data, error, reload } = useRemote(`membros:${id}:${tab}:${page}`, () => communityMembers(id, tab, page));
  if (!data) return <Loading error={error} onRetry={() => void reload()} />;
  const { head, items, total } = data;
  const owner = head.standing === "owner";
  const moderator = isModerator(head.standing);
  const act = (m: Member, what: MemberAction) => () =>
    void action.run(async () => {
      await manageMember(id, m.id, what);
      await reload();
    });
  const ask = (m: Member, what: MemberAction, title: string, text: string, yes: string) => () => confirm(title, text, yes, act(m, what));

  const buttons = (m: Member) => {
    if (!moderator || m.id === me) return null;
    if (tab === "pending") {
      return (
        <>
          <SmallButton label="aprovar" strong onPress={act(m, "approve")} />
          <SmallButton label="recusar" onPress={act(m, "reject")} />
        </>
      );
    }
    if (tab === "banned") return <SmallButton label="deixar voltar" onPress={act(m, "unban")} />;
    if (m.role === "owner") return null;
    return (
      <>
        {owner && <SmallButton label={m.role === "moderator" ? "tirar da moderação" : "tornar moderador"} onPress={act(m, m.role === "moderator" ? "demote" : "promote")} />}
        {owner && <SmallButton label="transferir a comunidade" onPress={ask(m, "transfer", "Transferir a comunidade?", `${m.name} passa a ser o dono, e você fica como moderador.`, "Transferir")} />}
        {(owner || m.role === "member") && <SmallButton label="expulsar" danger onPress={ask(m, "kick", "Expulsar da comunidade?", `${m.name} sai e não consegue voltar, a não ser que você deixe.`, "Expulsar")} />}
      </>
    );
  };

  return (
    <CommunityFrame title={`Membros: ${head.name}`} head={head} current="membros" reload={reload}>
      <Card main>
        <AppText variant="title1" accessibilityRole="header" aria-level={1}>{`Membros (${head.members.toLocaleString("pt-BR")})`}</AppText>
        <Crumbs trail={[{ label: "Comunidades", href: "/comunidades" }, { label: head.name, href: `/comunidade/${id}` }]} current="Membros" />
        {moderator && (
          <SegmentedTabs
            options={[
              { value: "active", label: "membros" },
              { value: "pending", label: "esperando" },
              { value: "banned", label: "expulsos" },
            ]}
            value={tab}
            onChange={(t) => {
              setTab(t);
              setPage(1);
            }}
          />
        )}
        <ErrorLine text={action.error ?? error} />
        {items.length === 0 && <Empty>{EMPTY[tab]}</Empty>}
        <View>
          {items.map((m, i) => (
            <PersonRow key={m.id} person={m} index={i} detail={tab === "active" && m.role !== "member" ? ROLE_LABEL[m.role] : undefined}>
              {buttons(m)}
            </PersonRow>
          ))}
        </View>
        <Pager page={page} pages={pageCount(total, PER_PAGE.members)} onPage={setPage} />
      </Card>
    </CommunityFrame>
  );
}
