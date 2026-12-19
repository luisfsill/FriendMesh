import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import type { CommunityHead } from "@/domain/community";
import { type CommunityTab, useCommunityMenu } from "@/state/use-community";
import { useTheme, useWide } from "@/theme";

import { AppText } from "./app-text";
import { Card } from "./card";
import { CommunityPhoto } from "./cells";
import { ErrorLine } from "./load";
import { Page } from "./page";
import { PhoneHead } from "./phone-head";
import { SideMenu } from "./side-menu";
import { TextLink } from "./text-link";

interface Props {
  title: string;
  head: CommunityHead;
  current: CommunityTab | null;
  reload: () => Promise<void>;
  right?: readonly ReactNode[];
  children: ReactNode;
}

/** Página de dentro de uma comunidade: foto, nome, total de membros e menus à esquerda; no celular, um cabeçalho compacto. */
export function CommunityFrame({ title, head, current, reload, right, children }: Props) {
  const { colors } = useTheme();
  const wide = useWide();
  const { actions, menu, error } = useCommunityMenu(head, current, reload);
  const name = (
    <View style={styles.name}>
      <TextLink href={`/comunidade/${head.id}`} variant="headline">
        {head.name}
      </TextLink>
      <AppText variant="footnote" color="secondaryLabel">{`(${head.members.toLocaleString("pt-BR")} ${head.members === 1 ? "membro" : "membros"})`}</AppText>
    </View>
  );
  // Nas abas do celular, "comunidade" não deixaria as cinco caberem.
  const pages = menu.map((item) => (item.label === "comunidade" ? { ...item, label: "início" } : item));
  const left = wide ? (
    <Card>
      <CommunityPhoto url={head.photoUrl} size="100%" />
      {name}
      {actions.length > 0 && <SideMenu items={actions} />}
      <View style={[styles.line, { backgroundColor: colors.separator }]} />
      <SideMenu items={menu} />
    </Card>
  ) : (
    <PhoneHead photo={<CommunityPhoto url={head.photoUrl} size={64} />} name={name} actions={actions} pages={pages} />
  );
  return (
    <Page title={title} left={left} right={right}>
      <ErrorLine text={error} />
      {children}
    </Page>
  );
}

const styles = StyleSheet.create({
  name: { flexShrink: 1, gap: 1 },
  line: { height: 1 },
});
