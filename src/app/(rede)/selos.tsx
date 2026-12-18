import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Badge } from "@/components/badge";
import { Card } from "@/components/card";
import { Checkbox } from "@/components/checkbox";
import { ErrorLine } from "@/components/load";
import { MyPage } from "@/components/my-page";
import { Stripe } from "@/components/rows";
import { SmallButton } from "@/components/small-button";
import { BADGES, canClaim, type MyBadge, nextGoal, TIERS } from "@/domain/badges";
import { claimBadge, myBadges, showBadge } from "@/services/badges";
import { useAction, useRemote } from "@/state/use-remote";
import { space } from "@/theme";

const num = (n: number) => n.toLocaleString("pt-BR");

function BadgeRow({ item, index, onClaim, onShow }: { item: MyBadge; index: number; onClaim: () => void; onShow: () => void }) {
  const info = BADGES[item.badge];
  const next = nextGoal(item);
  const tiered = item.goals.length > 1;
  return (
    <Stripe index={index}>
      <View style={[styles.icon, item.level === 0 && styles.locked]}>
        <Badge badge={item.badge} level={Math.max(1, item.level)} size={36} />
      </View>
      <View style={styles.grow}>
        <AppText variant="headline">{tiered && item.level > 0 ? `${info.name} · ${TIERS[item.level - 1]}` : info.name}</AppText>
        <AppText variant="footnote" color="secondaryLabel">
          {next === null ? "Você chegou ao último nível." : `${info.task(next)} Você tem ${num(Math.min(item.progress, next))} de ${num(next)}.`}
        </AppText>
        {tiered && (
          <AppText variant="caption" color="secondaryLabel">
            {item.goals.map((g, i) => `${TIERS[i]}: ${num(g)}`).join(" · ")}
          </AppText>
        )}
        <View style={styles.row}>
          {canClaim(item) && <SmallButton label="resgatar selo" strong onPress={onClaim} />}
          {item.level > 0 && <Checkbox label="mostrar ao lado do meu nome" checked={item.shown} onToggle={onShow} />}
        </View>
      </View>
    </Stripe>
  );
}

export default function BadgesScreen() {
  const { data, error, reload } = useRemote("selos", myBadges);
  const action = useAction();
  // O nome na coluna da esquerda também muda: ele mostra os selos.
  const [changed, setChanged] = useState(0);
  const run = (work: () => Promise<void>) =>
    void action.run(async () => {
      await work();
      await reload();
      setChanged((n) => n + 1);
    });
  return (
    <MyPage title="Selos" current="selos" refresh={changed}>
      <Card main>
        <AppText variant="title1" accessibilityRole="header" aria-level={1}>
          Selos
        </AppText>
        <AppText variant="body">
          Cumpra o requisito, resgate o selo e escolha se ele aparece ao lado do seu nome. Com o mouse em cima de um selo, aparece o que ele quer dizer.
        </AppText>
        <ErrorLine text={action.error ?? error} />
      </Card>
      <Card title="seus selos">
        <View>
          {data?.staff && (
            <Stripe index={1}>
              <View style={styles.icon}>
                <Badge badge="staff" level={1} size={36} />
              </View>
              <View style={styles.grow}>
                <AppText variant="headline">Staff</AppText>
                <AppText variant="footnote" color="secondaryLabel">
                  Você faz parte da staff do Kutuko. Este selo aparece sempre.
                </AppText>
              </View>
            </Stripe>
          )}
          {data?.items.map((item, i) => (
            <BadgeRow
              key={item.badge}
              item={item}
              index={i + (data.staff ? 0 : 1)}
              onClaim={() => run(() => claimBadge(item.badge))}
              onShow={() => run(() => showBadge(item.badge, !item.shown))}
            />
          ))}
        </View>
      </Card>
    </MyPage>
  );
}

const styles = StyleSheet.create({
  icon: { width: 44, alignItems: "center", paddingTop: 2 },
  locked: { opacity: 0.3 },
  grow: { flex: 1, gap: space.xs },
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: space.md },
});
