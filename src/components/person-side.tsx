import { StyleSheet, View } from "react-native";

import { badgesOf } from "@/domain/badges";
import type { PersonHead } from "@/domain/person";
import { personLine } from "@/domain/person";
import { useTheme, useWide } from "@/theme";

import { AppText } from "./app-text";
import { Avatar } from "./avatar";
import { Badges } from "./badge";
import { Card } from "./card";
import { PhoneHead } from "./phone-head";
import { type MenuItem, SideMenu } from "./side-menu";
import { TextLink } from "./text-link";

interface Props {
  head: PersonHead;
  /** Pedir amizade, mensagem, denunciar... ou editar, quando é a própria pessoa. */
  actions: readonly MenuItem[];
  menu: readonly MenuItem[];
  /** As páginas da pessoa: no celular, só elas ficam no alto, em abas. */
  pages: readonly MenuItem[];
}

/** Nome com os selos e a linha de apresentação. */
export function PersonName({ head }: { head: PersonHead }) {
  return (
    <View style={styles.name}>
      <View style={styles.nameRow}>
        <TextLink href={`/perfil/${head.id}`} variant="headline">
          {head.name}
        </TextLink>
        <Badges badges={badgesOf(head)} size={15} />
      </View>
      {personLine(head).map((line) => (
        <AppText key={line} variant="footnote" color="secondaryLabel">
          {line}
        </AppText>
      ))}
    </View>
  );
}

/** Coluna da esquerda das páginas de uma pessoa: foto, nome, linha de apresentação e os dois menus. No celular, um cabeçalho compacto. */
export function PersonSide({ head, actions, menu, pages }: Props) {
  const { colors } = useTheme();
  const wide = useWide();
  if (!wide) return <PhoneHead photo={<Avatar url={head.avatarUrl} size={64} />} name={<PersonName head={head} />} actions={actions} pages={pages} />;
  return (
    <Card>
      <Avatar url={head.avatarUrl} size="100%" />
      <PersonName head={head} />
      {actions.length > 0 && <SideMenu items={actions} />}
      {actions.length > 0 && <View style={[styles.line, { backgroundColor: colors.separator }]} />}
      <SideMenu items={menu} />
    </Card>
  );
}

const styles = StyleSheet.create({
  name: { flexShrink: 1, gap: 1 },
  nameRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 4 },
  line: { height: 1 },
});
