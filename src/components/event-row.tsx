import { StyleSheet, View } from "react-native";

import type { CommunityEvent } from "@/domain/community";
import { eventLabel } from "@/domain/when";

import { AppText } from "./app-text";
import { PixIcon } from "./pix-icon";
import { Stripe } from "./rows";
import { TextAction } from "./text-link";

export function EventRow({ event: e, index, onDelete }: { event: CommunityEvent; index: number; onDelete?: () => void }) {
  return (
    <Stripe index={index}>
      <PixIcon name="evento" />
      <View style={styles.main}>
        <AppText variant="headline">{e.title}</AppText>
        <AppText variant="footnote" color="secondaryLabel">
          {[eventLabel(e.happensAt), e.place].filter(Boolean).join(" · ")}
        </AppText>
        {e.body !== "" && <AppText variant="body">{e.body}</AppText>}
        {onDelete && <TextAction label="apagar" variant="footnote" onPress={onDelete} />}
      </View>
    </Stripe>
  );
}

const styles = StyleSheet.create({ main: { flex: 1, gap: 2 } });
