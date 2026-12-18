import { useState } from "react";
import { Image, StyleSheet, View } from "react-native";

import { AdminSide } from "@/components/admin-side";
import { AppText } from "@/components/app-text";
import { Empty, ErrorLine } from "@/components/load";
import { Stripe } from "@/components/rows";
import { Screen } from "@/components/screen";
import { SegmentedTabs } from "@/components/segmented-tabs";
import { SmallButton } from "@/components/small-button";
import { TextLink } from "@/components/text-link";
import type { Report, ReportKind } from "@/domain/pages";
import { whenLabel } from "@/domain/when";
import { handleReport } from "@/services/moderation";
import { readReports } from "@/state/use-open-reports";
import { useAction, useRemote } from "@/state/use-remote";
import { confirm } from "@/state/use-sign-out";
import { space } from "@/theme";

const KIND: Record<ReportKind, string> = {
  profile: "perfil", scrap: "scrap", testimonial: "depoimento", photo: "foto", photo_comment: "comentário de foto", community: "comunidade", topic: "tópico", reply: "resposta no fórum", message: "mensagem privada", post: "post do feed",
};

function ReportRow({ report: r, index, open, act }: { report: Report; index: number; open: boolean; act: (what: "archive" | "delete" | "suspend") => void }) {
  return (
    <Stripe index={index}>
      <View style={styles.main}>
        <AppText variant="headline">{`${r.reason} · ${KIND[r.kind]}`}</AppText>
        <AppText variant="footnote" color="secondaryLabel">{`${whenLabel(r.createdAt, new Date())} · denunciado por ${r.reporter || "conta excluída"}`}</AppText>
        <AppText variant="body">
          {"De: "}
          {r.target ? <TextLink href={{ pathname: "/admin/user/[id]", params: { id: r.target.id } }}>{r.target.name}</TextLink> : "conta excluída"}
          {r.target?.suspended ? " (suspensa)" : ""}
        </AppText>
        {r.excerpt !== "" && (
          <AppText variant="body" selectable>
            {`“${r.excerpt}”`}
          </AppText>
        )}
        {r.image && <Image source={{ uri: r.image }} style={styles.photo} resizeMode="contain" accessibilityLabel="Foto denunciada" />}
        {!r.exists && (
          <AppText variant="footnote" color="secondaryLabel">
            O conteúdo já foi apagado.
          </AppText>
        )}
        {open && (
          <View style={styles.actions}>
            {r.kind !== "profile" && r.exists && <SmallButton label="apagar conteúdo" strong onPress={() => confirm("Apagar o conteúdo?", "Ele some para todos e não há como desfazer.", "Apagar", () => act("delete"))} />}
            {r.target && !r.target.suspended && <SmallButton label="suspender conta" danger onPress={() => confirm("Suspender a conta?", `${r.target?.name} não entra mais, e tudo o que escreveu some até você retirar a suspensão.`, "Suspender", () => act("suspend"))} />}
            <SmallButton label="arquivar" onPress={() => act("archive")} />
          </View>
        )}
      </View>
    </Stripe>
  );
}

export default function ReportsScreen() {
  const [st, setSt] = useState<"open" | "closed">("open");
  const { data, error, reload } = useRemote(`denuncias:${st}`, () => readReports(st));
  const action = useAction();
  return (
    <Screen title="Denúncias" subtitle="Da mais antiga para a mais nova" left={<AdminSide current="reports" />}>
      <SegmentedTabs options={[{ value: "open", label: "abertas" }, { value: "closed", label: "resolvidas" }]} value={st} onChange={setSt} />
      <ErrorLine text={action.error ?? error} />
      {data?.length === 0 && <Empty>{st === "open" ? "Nenhuma denúncia aberta." : "Nada por aqui ainda."}</Empty>}
      <View>
        {data?.map((r, i) => (
          <ReportRow
            key={r.id}
            report={r}
            index={i}
            open={st === "open"}
            act={(what) =>
              void action.run(async () => {
                await handleReport(r, what);
                await reload();
              })
            }
          />
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  main: { flex: 1, gap: space.xs },
  photo: { width: 200, height: 150 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: space.sm, paddingTop: space.xs },
});
