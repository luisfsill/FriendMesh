import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { type CommunityCard, ROLE_LABEL } from "@/domain/community";
import { space } from "@/theme";

import { AppText } from "./app-text";
import { CommunityPhoto } from "./cells";
import { Stripe } from "./rows";
import { TextLink } from "./text-link";

/** Uma comunidade em lista. */
export function CommunityRow({ community: c, index, children }: { community: CommunityCard; index: number; children?: ReactNode }) {
  const people = `${c.members.toLocaleString("pt-BR")} ${c.members === 1 ? "membro" : "membros"}`;
  return (
    <Stripe index={index}>
      <CommunityPhoto url={c.photoUrl} size={48} />
      <View style={styles.main}>
        <TextLink href={`/comunidade/${c.id}`} variant="headline">
          {c.name}
        </TextLink>
        <AppText variant="footnote" color="secondaryLabel">
          {[people, c.category, c.role && c.role !== "member" ? `você é ${ROLE_LABEL[c.role]}` : ""].filter(Boolean).join(" · ")}
        </AppText>
        {children && <View style={styles.actions}>{children}</View>}
      </View>
    </Stripe>
  );
}

const styles = StyleSheet.create({ main: { flex: 1, minWidth: 0, gap: 2 }, actions: { flexDirection: "row", flexWrap: "wrap", gap: space.sm } });
