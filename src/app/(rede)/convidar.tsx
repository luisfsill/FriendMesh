import * as Clipboard from "expo-clipboard";
import { useState } from "react";
import { Platform, StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Card } from "@/components/card";
import { Empty, ErrorLine } from "@/components/load";
import { MyPage } from "@/components/my-page";
import { Stripe } from "@/components/rows";
import { SmallButton } from "@/components/small-button";
import { TextLink } from "@/components/text-link";
import { inviteLine, inviteLink, inviteMessage, type MyInvite, openInvites, SITE_URL } from "@/domain/invites";
import { cancelInvite, createInvite, myInvites } from "@/services/invites";
import { openWhatsApp } from "@/state/open-whatsapp";
import { useAction, useRemote } from "@/state/use-remote";
import { confirm } from "@/state/use-sign-out";
import { space } from "@/theme";

/** O endereço deste site (no navegador, o que está aberto; no app nativo, o publicado). */
const origin = (): string => (Platform.OS === "web" ? window.location.origin : SITE_URL);

/** Enviar pelo WhatsApp e copiar: os dois jeitos de mandar um link. */
function Share({ invite, onCopied }: { invite: MyInvite; onCopied: () => void }) {
  const link = inviteLink(invite.code, origin());
  return (
    <View style={styles.row}>
      <SmallButton label="enviar pelo WhatsApp" strong onPress={() => openWhatsApp(`https://wa.me/?text=${encodeURIComponent(inviteMessage(link, invite.expiresAt))}`)} />
      <SmallButton label="copiar link" onPress={() => void Clipboard.setStringAsync(link).then(onCopied)} />
    </View>
  );
}

function InviteRow({ invite, index, onCancel, onCopied }: { invite: MyInvite; index: number; onCancel: () => void; onCopied: () => void }) {
  const who = invite.person;
  return (
    <Stripe index={index}>
      <View style={styles.grow}>
        <AppText variant="headline" selectable>
          {invite.code}
        </AppText>
        <AppText variant="footnote" color={invite.status === "open" ? "accentText" : "secondaryLabel"}>
          {inviteLine(invite)}
        </AppText>
        {who && (
          <AppText variant="body">
            {"entrou: "}
            {who.username ? <TextLink href={`/perfil/${who.id}`}>{who.name}</TextLink> : who.name}
          </AppText>
        )}
        {invite.status === "open" && (
          <View style={styles.row}>
            <Share invite={invite} onCopied={onCopied} />
            <SmallButton label="cancelar" danger onPress={onCancel} />
          </View>
        )}
      </View>
    </Stripe>
  );
}

export default function InviteScreen() {
  const { data, error, reload } = useRemote("convites", myInvites);
  const action = useAction();
  const [fresh, setFresh] = useState<MyInvite | null>(null);
  const [copied, setCopied] = useState(false);
  const open = openInvites(data?.items ?? []);
  const full = data?.limit != null && open >= data.limit;
  const onCopied = () => setCopied(true);

  const create = () =>
    void action.run(async () => {
      setCopied(false);
      setFresh(await createInvite());
      await reload();
    });
  const cancel = (invite: MyInvite) =>
    confirm("Cancelar o convite?", "O link para de funcionar na hora. Quem ainda não usou não consegue mais entrar com ele.", "Cancelar convite", () =>
      void action.run(async () => {
        await cancelInvite(invite.code);
        if (fresh?.code === invite.code) setFresh(null);
        await reload();
      }),
    );

  return (
    <MyPage title="Convidar" current="convidar">
      <Card main>
        <AppText variant="title1" accessibilityRole="header" aria-level={1}>
          Convidar
        </AppText>
        <AppText variant="body">
          O Kutuko é só por convite. Gere um link e mande para quem você quer aqui. Cada link vale para uma pessoa, por 7 dias, e quem entrar por ele já vira seu amigo.
        </AppText>
        {fresh && (
          <View style={styles.fresh}>
            <AppText variant="headline">Seu link novo:</AppText>
            <AppText variant="body" color="accentText" selectable>
              {inviteLink(fresh.code, origin())}
            </AppText>
            <Share invite={fresh} onCopied={onCopied} />
          </View>
        )}
        {copied && (
          <AppText variant="footnote" color="successText" accessibilityLiveRegion="polite">
            Link copiado. É só colar na conversa.
          </AppText>
        )}
        <View style={styles.row}>
          <SmallButton label="gerar link de convite" strong disabled={full || !data} loading={action.busy} onPress={create} />
          {data && (
            <AppText variant="footnote" color="secondaryLabel">
              {data.limit === null ? "A equipe não tem limite de convites." : `${open} de ${data.limit} convites abertos.`}
            </AppText>
          )}
        </View>
        {full && (
          <AppText variant="footnote" color="warm">
            Você chegou ao limite de convites abertos. Espere alguém usar um, ou cancele.
          </AppText>
        )}
        <ErrorLine text={action.error ?? error} />
      </Card>
      <Card title="seus convites" count={data?.items.length}>
        {data?.items.length === 0 && <Empty>Você ainda não convidou ninguém.</Empty>}
        <View>
          {data?.items.map((invite, i) => (
            <InviteRow key={invite.code} invite={invite} index={i} onCancel={() => cancel(invite)} onCopied={onCopied} />
          ))}
        </View>
      </Card>
    </MyPage>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: space.sm },
  grow: { flex: 1, gap: space.xs },
  fresh: { gap: space.sm, padding: space.md, borderRadius: 4, backgroundColor: "#ECF6FC" },
});
