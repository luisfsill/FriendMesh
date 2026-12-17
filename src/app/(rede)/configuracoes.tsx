import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Card } from "@/components/card";
import { Checkbox } from "@/components/checkbox";
import { GiftCodeModal } from "@/components/gift-code-modal";
import { Empty, ErrorLine } from "@/components/load";
import { MyPage } from "@/components/my-page";
import { PersonRow } from "@/components/person-row";
import { SmallButton } from "@/components/small-button";
import { TextLink } from "@/components/text-link";
import type { MyDetails } from "@/domain/pages";
import { askNotices, noticePermission } from "@/services/notices";
import { myBlocks, myDetails, saveMyPrivacy } from "@/services/people";
import { redeemInvite } from "@/services/profile";
import { unblockUser } from "@/services/social";
import { useAccess } from "@/state/access";
import { useAuth } from "@/state/auth";
import { useInstallPrompt } from "@/state/use-install-prompt";
import { usePrefs } from "@/state/use-prefs";
import { useAction, useRemote } from "@/state/use-remote";
import { confirm } from "@/state/use-sign-out";
import { space } from "@/theme";

type Privacy = Pick<MyDetails, "scrapsRead" | "scrapsWrite" | "showVisits" | "shareUpdates">;

/** Cada toque salva na hora. */
function PrivacyCard() {
  const { profile, setSearchable } = useAccess();
  const { data, error, patch } = useRemote("meus-dados", myDetails);
  const action = useAction();
  const save = (change: Partial<Privacy>) => {
    if (!data) return;
    void action.run(async () => {
      await saveMyPrivacy({ ...data, ...change });
      patch((d) => ({ ...d, ...change }));
    });
  };
  return (
    <Card title="privacidade">
      <ErrorLine text={action.error ?? error} />
      {data && (
        <View>
          <Checkbox label="Só amigos leem os meus recados" checked={data.scrapsRead === "friends"} onToggle={() => save({ scrapsRead: data.scrapsRead === "friends" ? "all" : "friends" })} />
          <Checkbox label="Só amigos deixam recados na minha página" checked={data.scrapsWrite === "friends"} onToggle={() => save({ scrapsWrite: data.scrapsWrite === "friends" ? "all" : "friends" })} />
          <Checkbox label="Mostrar minhas visitas (e ver quem me visita)" checked={data.showVisits} onToggle={() => save({ showVisits: !data.showVisits })} />
          <Checkbox label="Mostrar minhas atualizações para os amigos" checked={data.shareUpdates} onToggle={() => save({ shareUpdates: !data.shareUpdates })} />
          <Checkbox label="Aparecer na busca (e poder pesquisar pessoas)" checked={profile?.searchable !== false} onToggle={() => void action.run(() => setSearchable(profile?.searchable === false))} />
        </View>
      )}
      <AppText variant="footnote" color="secondaryLabel">
        {"Quem vê cada campo do seu perfil você escolhe em "}
        <TextLink href="/editar" variant="footnote">
          editar perfil
        </TextLink>
        .
      </AppText>
    </Card>
  );
}

function DeviceCard() {
  const [prefs, setPrefs] = usePrefs();
  const [permission, setPermission] = useState(noticePermission);
  const { mode, install } = useInstallPrompt();
  const action = useAction();
  return (
    <Card title="neste aparelho">
      <Checkbox label="Sons das mensagens e figurinhas" checked={prefs.sounds} onToggle={() => setPrefs({ sounds: !prefs.sounds })} />
      {permission === "undetermined" && <SmallButton label="ligar avisos" loading={action.busy} onPress={() => void action.run(async () => setPermission(await askNotices()))} />}
      {permission === "granted" && <AppText variant="footnote" color="secondaryLabel">Avisos ligados: recados, depoimentos, pedidos de amizade e mensagens.</AppText>}
      {permission === "denied" && <AppText variant="footnote" color="secondaryLabel">Os avisos estão bloqueados. Para ligar, mude a permissão deste site no navegador.</AppText>}
      {mode === "prompt" && <SmallButton label="instalar o Kutuko" onPress={() => void install()} />}
      {mode === "ios" && <AppText variant="footnote" color="secondaryLabel">Para instalar no iPhone: toque em Compartilhar e em “Adicionar à Tela de Início”.</AppText>}
      <ErrorLine text={action.error} />
    </Card>
  );
}

function BlockedCard() {
  const { data, error, reload } = useRemote("bloqueados", myBlocks);
  const action = useAction();
  return (
    <Card title="pessoas bloqueadas" count={data?.length}>
      <ErrorLine text={action.error ?? error} />
      {data?.length === 0 && <Empty>Você não bloqueou ninguém.</Empty>}
      <View>
        {data?.map((p, i) => (
          <PersonRow key={p.id} person={p} index={i}>
            <SmallButton
              label="desbloquear"
              onPress={() =>
                void action.run(async () => {
                  await unblockUser(p.id);
                  await reload();
                })
              }
            />
          </PersonRow>
        ))}
      </View>
    </Card>
  );
}

function AccountCard() {
  const { session, deleteAccount } = useAuth();
  const { profile, refresh } = useAccess();
  const [gift, setGift] = useState(false);
  const action = useAction();
  const remove = () =>
    confirm("Excluir a conta?", "Perfil, recados, depoimentos, fotos e mensagens são apagados. Suas comunidades passam para outra pessoa. Não há como desfazer.", "Continuar", () =>
      confirm("Tem certeza?", "Esta é a última confirmação. A conta é excluída agora.", "Excluir", () =>
        void action.run(async () => {
          const result = await deleteAccount();
          if (!result.ok) throw new Error(result.message);
        }),
      ),
    );
  return (
    <Card title="conta">
      <AppText variant="body">{`E-mail: ${session?.user.email ?? ""}`}</AppText>
      {!profile?.freeAccess && (
        <View style={styles.row}>
          <SmallButton label="ver planos" onPress={() => router.push("/renovar")} />
          <SmallButton label="resgatar código de convite" onPress={() => setGift(true)} />
        </View>
      )}
      <GiftCodeModal
        visible={gift}
        onRedeem={redeemInvite}
        onClose={() => {
          setGift(false);
          void refresh();
        }}
      />
      <View style={styles.row}>
        <SmallButton label="excluir minha conta" danger loading={action.busy} onPress={remove} />
      </View>
      <ErrorLine text={action.error} />
    </Card>
  );
}

export default function SettingsScreen() {
  return (
    <MyPage title="Configurações" current="configuracoes">
      <Card main>
        <AppText variant="title1" accessibilityRole="header" aria-level={1}>
          Configurações
        </AppText>
        <AppText variant="footnote" color="secondaryLabel">
          As mudanças valem assim que você toca.
        </AppText>
      </Card>
      <PrivacyCard />
      <DeviceCard />
      <BlockedCard />
      <AccountCard />
    </MyPage>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: "row", gap: space.sm } });
