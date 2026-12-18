import { router } from "expo-router";
import { useEffect, useEffectEvent, useState } from "react";

import { AppText } from "@/components/app-text";
import { AuthField } from "@/components/auth-field";
import { EntryFrame } from "@/components/entry-frame";
import { PrimaryButton } from "@/components/primary-button";
import { TextLink } from "@/components/text-link";
import { isValidEmail } from "@/domain/auth-rules";
import { removeEntry, takeEntry } from "@/services/entry-html";
import { useAuth } from "@/state/auth";

export default function SignInScreen() {
  const auth = useAuth();
  // O que a pessoa já digitou na entrada em HTML (public/index.html), antes de o app carregar.
  const [typed] = useState(takeEntry);
  const [email, setEmail] = useState(typed.email);
  const [password, setPassword] = useState(typed.password);
  const [error, setError] = useState<{ field: "email" | "password" | "form"; message: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(0);
  const errorOf = (field: "email" | "password" | "form") => (error?.field === field ? error.message : undefined);

  const submit = async () => {
    const invalid = !isValidEmail(email) ? ({ field: "email", message: "Digite um e-mail válido." } as const) : !password ? ({ field: "password", message: "Digite sua senha." } as const) : null;
    setError(invalid);
    if (invalid) return setShake((n) => n + 1);
    setBusy(true);
    const result = await auth.signIn(email, password);
    setBusy(false);
    if ("needsCode" in result) return router.push({ pathname: "/auth/code", params: { email: email.trim() } });
    if (result.ok) return; // A sessão chega e o layout raiz abre o app.
    setError({ field: "form", message: result.message });
    setShake((n) => n + 1);
  };

  const takeOver = useEffectEvent(() => {
    removeEntry();
    if (typed.sent) queueMicrotask(() => void submit());
  });
  useEffect(() => takeOver(), []);

  return (
    <EntryFrame
      title="Entre no Friend Mesh com a sua conta"
      aside={
        <>
          <AppText variant="body" align="center">
            Ainda não tem conta?
          </AppText>
          <AppText variant="headline" align="center">
            <TextLink href="/auth/criar" variant="headline">
              CRIAR CONTA
            </TextLink>
          </AppText>
        </>
      }>
      <AuthField label="E-mail" value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" error={errorOf("email")} />
      <AuthField
        label="Senha"
        value={password}
        onChangeText={setPassword}
        secure
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={() => void submit()}
        error={errorOf("password")}
      />
      {errorOf("form") && (
        <AppText variant="footnote" color="danger" align="center" accessibilityLiveRegion="polite">
          {errorOf("form")}
        </AppText>
      )}
      <PrimaryButton label="Entrar" onPress={() => void submit()} loading={busy} shake={shake} />
      <AppText variant="footnote" align="center">
        <TextLink href="/auth/forgot" variant="footnote">
          Não consegue acessar a sua conta?
        </TextLink>
      </AppText>
    </EntryFrame>
  );
}
