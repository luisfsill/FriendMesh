import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";

import { AppText } from "@/components/app-text";
import { AuthField } from "@/components/auth-field";
import { EntryFrame } from "@/components/entry-frame";
import { PrimaryButton } from "@/components/primary-button";
import { TextLink } from "@/components/text-link";
import { UsernameField } from "@/components/username-field";
import { ADULT, isAdult, maskDate, parseBirthDate } from "@/domain/person";
import { usernameCandidates } from "@/domain/username";
import { usernameAvailable } from "@/services/social";
import { useAccess } from "@/state/access";
import { useAction } from "@/state/use-remote";
import { confirm, useSignOut } from "@/state/use-sign-out";
import { useUsernameCheck } from "@/state/use-username-check";
import { useAuth } from "@/state/auth";

function Problem({ text }: { text: string | null }) {
  return text ? (
    <AppText variant="footnote" color="danger" align="center" accessibilityLiveRegion="polite">
      {text}
    </AppText>
  ) : null;
}

/** Contas de antes da rede social ainda não têm data de nascimento. */
function BirthStep() {
  const { setBirthDate } = useAccess();
  const [typed, setTyped] = useState("");
  const action = useAction();
  const born = parseBirthDate(typed, new Date());
  const save = () => {
    if (!born) return;
    confirm("Confirma a data?", `Você nasceu em ${typed}? Depois de salvar, só a equipe do Kutuko consegue corrigir.`, "Confirmar", () => void action.run(() => setBirthDate(born)));
  };
  return (
    <EntryFrame title="Quando você nasceu?">
      <AppText variant="body">{`O Habitus agora é o Kutuko, uma rede social só para maiores de ${ADULT} anos. Sua conta e seus amigos continuam aqui. Sua idade não aparece para ninguém, a não ser que você queira.`}</AppText>
      <AuthField label="Data de nascimento" value={typed} onChangeText={(t) => setTyped(maskDate(t))} placeholder="dia/mês/ano" inputMode="numeric" maxLength={10} />
      <AppText variant="footnote" color="secondaryLabel">
        {"Ao continuar, você aceita os novos "}
        <TextLink href="/legal/terms" variant="footnote">
          Termos de uso
        </TextLink>
        {" e a "}
        <TextLink href="/legal/privacy" variant="footnote">
          Política de privacidade
        </TextLink>
        .
      </AppText>
      <Problem text={action.error} />
      <PrimaryButton label="Continuar" onPress={save} disabled={!born} loading={action.busy} />
    </EntryFrame>
  );
}

/** Obrigatório uma vez por conta: o @ que os amigos buscam. */
function UsernameStep() {
  const { profile, isAdmin, setUsername } = useAccess();
  const { value, status, change } = useUsernameCheck(isAdmin);
  const action = useAction();
  const typed = useRef(false);
  const name = profile?.name ?? "";

  // Preenche com o primeiro @ livre feito do nome, se a pessoa ainda não começou a digitar.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      for (const candidate of usernameCandidates(name)) {
        try {
          if (!(await usernameAvailable(candidate))) continue;
        } catch {
          // A conferência do próprio campo mostra a falha uma vez só.
        }
        if (!cancelled && !typed.current) change(candidate, 0);
        return;
      }
    })();
    return () => {
      cancelled = true;
    };
    // Roda uma vez por nome; change só muda com o cargo da conta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name]);

  return (
    <EntryFrame title="Escolha seu @">
      <AppText variant="body">É assim que seus amigos vão achar você na busca.</AppText>
      <UsernameField
        value={value}
        onChange={(text) => {
          typed.current = true;
          change(text);
        }}
        status={status}
      />
      <Problem text={action.error} />
      <PrimaryButton label="Entrar no Kutuko" onPress={() => void action.run(() => setUsername(value))} disabled={status !== "available"} loading={action.busy} />
    </EntryFrame>
  );
}

/** Conta suspensa ou de menor de idade: daqui só dá para sair ou excluir a conta. */
function Closed({ title, text }: { title: string; text: string }) {
  const { deleteAccount } = useAuth();
  const signOut = useSignOut();
  const action = useAction();
  const remove = () =>
    confirm("Excluir a conta?", "Seus dados, recados e fotos são apagados e não há como desfazer.", "Excluir", () =>
      void action.run(async () => {
        const result = await deleteAccount();
        if (!result.ok) throw new Error(result.message);
      }),
    );
  return (
    <EntryFrame title={title}>
      <AppText variant="body">{text}</AppText>
      <Problem text={action.error} />
      <PrimaryButton label="Sair" onPress={() => void signOut().then(() => router.replace("/auth"))} />
      <PrimaryButton label="Excluir minha conta" variant="plain" destructive onPress={remove} loading={action.busy} />
    </EntryFrame>
  );
}

/** O que falta antes de abrir a rede, um passo por vez. */
export default function WelcomeScreen() {
  const { profile } = useAccess();
  if (!profile) return null;
  if (profile.suspended) return <Closed title="Conta suspensa" text="Sua conta foi suspensa pela equipe do Kutuko por causa das regras de uso. Se você acha que foi engano, fale com a equipe." />;
  if (!profile.birthDate) return <BirthStep />;
  if (!isAdult(profile.birthDate, new Date())) return <Closed title="Só para maiores" text={`O Kutuko é só para maiores de ${ADULT} anos. Se a data de nascimento está errada, fale com a equipe para corrigir.`} />;
  return <UsernameStep />;
}
