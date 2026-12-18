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
import { inviteLink, inviteMessage, inviteStatus, SITE_URL } from "@/domain/invites";
import { myInvite } from "@/services/invites";
import { openWhatsApp } from "@/state/open-whatsapp";
import { useRemote } from "@/state/use-remote";
import { space } from "@/theme";

/** O endereço deste site (no navegador, o que está aberto; no app nativo, o publicado). */
const origin = (): string => (Platform.OS === "web" ? window.location.origin : SITE_URL);

export default function InviteScreen() {
  const { data, error } = useRemote("convite", myInvite);
  const [copied, setCopied] = useState(false);
  const link = data?.code ? inviteLink(data.code, origin()) : null;

  return (
    <MyPage title="Convidar" current="convidar">
      <Card main>
        <AppText variant="title1" accessibilityRole="header" aria-level={1}>
          Convidar
        </AppText>
        <AppText variant="body">
          {data?.limit === null
            ? "O Friend Mesh é só por convite. Cada conta tem um link de convite só. Quem entra pelo seu link já vira seu amigo."
            : `O Friend Mesh é só por convite. Cada conta tem um link de convite só, e ele serve para ${data?.limit ?? 3} pessoas. Depois que elas entram pelo seu link, você não pode convidar mais ninguém. Quem entra pelo seu link já vira seu amigo.`}
        </AppText>
        {data && (
          <AppText variant="headline" color={link ? "accentText" : "warm"}>
            {inviteStatus(data)}
          </AppText>
        )}
        {link && (
          <View style={styles.link}>
            <AppText variant="headline">Seu link de convite:</AppText>
            <AppText variant="body" color="accentText" selectable>
              {link}
            </AppText>
            <View style={styles.row}>
              <SmallButton label="enviar pelo WhatsApp" strong onPress={() => openWhatsApp(`https://wa.me/?text=${encodeURIComponent(inviteMessage(link))}`)} />
              <SmallButton label="copiar link" onPress={() => void Clipboard.setStringAsync(link).then(() => setCopied(true))} />
            </View>
          </View>
        )}
        {copied && (
          <AppText variant="footnote" color="successText" accessibilityLiveRegion="polite">
            Link copiado. É só colar na conversa.
          </AppText>
        )}
        <ErrorLine text={error} />
      </Card>
      <Card title="quem entrou pelo seu convite" count={data?.people.length}>
        {data?.people.length === 0 && <Empty>Ninguém entrou pelo seu link ainda.</Empty>}
        <View>
          {data?.people.map((who, i) => (
            <Stripe key={who.id} index={i}>
              <AppText variant="body">{who.username ? <TextLink href={`/perfil/${who.id}`}>{who.name}</TextLink> : who.name}</AppText>
            </Stripe>
          ))}
        </View>
      </Card>
    </MyPage>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: space.sm },
  link: { gap: space.sm, padding: space.md, borderRadius: 4, backgroundColor: "#ECF6FC" },
});
