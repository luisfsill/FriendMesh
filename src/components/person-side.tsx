import { StyleSheet, View } from "react-native";

import { badgesOf } from "@/domain/badges";
import type { PersonHead } from "@/domain/person";
import { personLine } from "@/domain/person";
import { space, useTheme, useWide } from "@/theme";

import { AppText } from "./app-text";
import { Avatar } from "./avatar";
import { Badges } from "./badge";
import { Card } from "./card";
import { type MenuItem, SideMenu } from "./side-menu";
import { TextLink } from "./text-link";

interface Props {
  head: PersonHead;
  /** Pedir amizade, mensagem, denunciar... ou editar, quando é a própria pessoa. */
  actions: readonly MenuItem[];
  menu: readonly MenuItem[];
}

/** Coluna da esquerda das páginas de uma pessoa: foto, nome, linha de apresentação e os dois menus. */
export function PersonSide({ head, actions, menu }: Props) {
  const { colors } = useTheme();
  const wide = useWide();
  const name = (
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
  return (
    <Card>
      {wide ? (
        <>
          <Avatar url={head.avatarUrl} size="100%" />
          {name}
        </>
      ) : (
        <View style={styles.row}>
          <Avatar url={head.avatarUrl} size={84} />
          {name}
        </View>
      )}
      {actions.length > 0 && <SideMenu items={actions} />}
      {actions.length > 0 && wide && <View style={[styles.line, { backgroundColor: colors.separator }]} />}
      <SideMenu items={menu} />
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: space.md, alignItems: "flex-start" },
  name: { flexShrink: 1, gap: 1 },
  nameRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 4 },
  line: { height: 1 },
});
