import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useEffectEvent, useState } from "react";

import { AppText } from "@/components/app-text";
import { AuthField } from "@/components/auth-field";
import { Checkbox } from "@/components/checkbox";
import { EntryFrame } from "@/components/entry-frame";
import { PasswordMeter } from "@/components/password-meter";
import { PrimaryButton } from "@/components/primary-button";
import { TextLink } from "@/components/text-link";
import { isValidEmail, passwordChecks } from "@/domain/auth-rules";
import { ADULT, isAdult, maskDate, parseBirthDate } from "@/domain/person";
import { removeEntry, takeSignUp } from "@/services/entry-html";
import { useAuth } from "@/state/auth";
import { useInvite } from "@/state/use-invite";

type Field = "name" | "birth" | "email" | "password" | "invite" | "form";
interface Form { name: string; birth: string; email: string; password: string; accepted: boolean }

function problemOf(form: Form, now: Date): { field: Field; message: string } | null {
  if (!form.name.trim()) return { field: "name", message: "Digite seu nome." };
  const born = parseBirthDate(form.birth, now);
  if (!born) return { field: "birth", message: "Digite a data no formato dia/mês/ano." };
  if (!isAdult(born, now)) return { field: "birth", message: `O Kutuko é só para maiores de ${ADULT} anos.` };
  if (!isValidEmail(form.email)) return { field: "email", message: "Digite um e-mail válido." };
  const checks = passwordChecks(form.password);
  if (!(checks.length && checks.letter && checks.number)) return { field: "password", message: "A senha precisa de 8+ caracteres, com letras e números." };
  return form.accepted ? null : { field: "form", message: "Para criar a conta, aceite os Termos de uso e a Política de privacidade." };
}

export default function SignUpScreen() {
  const auth = useAuth();
  // O Kutuko é só por convite: o link do amigo traz ?convite=CÓDIGO. Sem ele, a pessoa cola o link ou o código.
  const { convite } = useLocalSearchParams<{ convite?: string }>();
  // O que a pessoa já digitou no cadastro em HTML (public/index.html), antes de o app carregar.
  const [{ sent, invite: typedInvite, ...typed }] = useState(takeSignUp);
  const invite = useInvite(convite ?? typedInvite);
  const fromLink = Boolean(convite);
  const [form, setForm] = useState<Form>({ ...typed, birth: maskDate(typed.birth) });
  const [error, setError] = useState<{ field: Field; message: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(0);
  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));
  const errorOf = (field: Field) => (error?.field === field ? error.message : undefined);
  const fail = (next: { field: Field; message: string }) => {
    setError(next);
    setShake((n) => n + 1);
  };

  const submit = async () => {
    const now = new Date();
    const inviteProblem = invite.valid
      ? null
      : { field: "invite" as const, message: invite.error ?? (invite.checking ? "Conferindo o convite. Tente de novo em instantes." : "Cole o link do convite que você recebeu de um amigo.") };
    const invalid = inviteProblem ?? problemOf(form, now);
    if (invalid) return fail(invalid);
    setBusy(true);
    setError(null);
    const result = await auth.signUp({ name: form.name, email: form.email, password: form.password, birthDate: parseBirthDate(form.birth, now) ?? "", invite: invite.code });
    setBusy(false);
    if (result.ok) router.push({ pathname: "/auth/code", params: { email: form.email.trim() } });
    else fail({ field: "form", message: result.message });
  };

  const takeOver = useEffectEvent(() => {
    removeEntry();
    if (sent) queueMicrotask(() => void submit());
  });
  useEffect(() => takeOver(), []);

  return (
    <EntryFrame
      title="Crie a sua conta"
      aside={
        <AppText variant="body" align="center">
          {"Já tem conta? "}
          <TextLink href="/auth" variant="headline">
            Entrar
          </TextLink>
        </AppText>
      }>
      {invite.valid ? (
        <AppText variant="subheadline" color="successText" accessibilityLiveRegion="polite">
          {invite.from ? `Convite de ${invite.from}. Vocês já entram como amigos.` : "Convite da equipe do Kutuko."}
        </AppText>
      ) : (
        <>
          {!fromLink && (
            <AppText variant="footnote" color="secondaryLabel">
              O Kutuko é só por convite. Cole aqui o link que você recebeu de um amigo.
            </AppText>
          )}
          <AuthField label="Link ou código do convite" value={invite.code} onChangeText={invite.setCode} error={errorOf("invite") ?? invite.error} />
        </>
      )}
      <AuthField label="Nome" value={form.name} onChangeText={(name) => set({ name: name.slice(0, 80) })} autoComplete="name" autoCapitalize="words" textContentType="name" error={errorOf("name")} />
      <AuthField label="Data de nascimento" value={form.birth} onChangeText={(birth) => set({ birth: maskDate(birth) })} placeholder="dia/mês/ano" inputMode="numeric" maxLength={10} error={errorOf("birth")} />
      <AuthField label="E-mail" value={form.email} onChangeText={(email) => set({ email })} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" error={errorOf("email")} />
      <AuthField label="Senha" value={form.password} onChangeText={(password) => set({ password })} secure autoComplete="new-password" textContentType="newPassword" error={errorOf("password")} />
      {form.password.length > 0 && <PasswordMeter password={form.password} />}
      <Checkbox checked={form.accepted} onToggle={() => set({ accepted: !form.accepted })} label="Li e aceito os Termos de uso e a Política de privacidade">
        <AppText variant="footnote">
          {"Li e aceito os "}
          <TextLink href="/legal/terms" variant="footnote">
            Termos de uso
          </TextLink>
          {" e a "}
          <TextLink href="/legal/privacy" variant="footnote">
            Política de privacidade
          </TextLink>
          .
        </AppText>
      </Checkbox>
      {errorOf("form") && (
        <AppText variant="footnote" color="danger" align="center" accessibilityLiveRegion="polite">
          {errorOf("form")}
        </AppText>
      )}
      <PrimaryButton label="Criar conta" onPress={() => void submit()} loading={busy} shake={shake} />
    </EntryFrame>
  );
}
