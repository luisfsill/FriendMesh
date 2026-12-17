import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import type { Person } from "@/domain/person";
import { space } from "@/theme";

import { AppText } from "./app-text";
import { Avatar } from "./avatar";
import { PersonName } from "./post-row";
import { Stripe } from "./rows";

/** Uma pessoa em lista: foto, nome, uma linha de detalhe e botões. */
export function PersonRow({ person, index, detail, online, children }: { person: Person; index: number; detail?: string; online?: boolean; children?: ReactNode }) {
  return (
    <Stripe index={index}>
      <Avatar url={person.avatarUrl} size={48} />
      <View style={styles.main}>
        <View style={styles.name}>
          <PersonName person={person} />
          {online && <View style={styles.dot} accessibilityLabel="online" />}
        </View>
        <AppText variant="footnote" color="secondaryLabel">
          {detail ?? `@${person.username}`}
        </AppText>
        {children && <View style={styles.actions}>{children}</View>}
      </View>
    </Stripe>
  );
}

const styles = StyleSheet.create({
  main: { flex: 1, minWidth: 0, gap: 2 },
  name: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#2EA043" },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: space.sm, paddingTop: 3 },
});
