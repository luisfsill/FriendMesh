import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";

import { ActionRow } from "@/components/action-row";
import { AdminSide } from "@/components/admin-side";
import { formatDate } from "@/components/admin-user-row";
import { AppText } from "@/components/app-text";
import { Screen } from "@/components/screen";
import { Section } from "@/components/section";
import { StatColumns } from "@/components/stat-columns";
import { ToggleSwitch } from "@/components/toggle-switch";
import { canManage, displayName, parseBrDate, type Profile, roleLabel } from "@/domain/access";
import { isValidEmail } from "@/domain/auth-rules";
import { deleteUser, listProfiles, resetPassword, setRole, updateEmail, updateName } from "@/services/admin";
import { fixBirthDate, suspendUser } from "@/services/moderation";
import { useAccess } from "@/state/access";
import { openWhatsApp } from "@/state/open-whatsapp";
import { confirm } from "@/state/use-sign-out";
import { HIT, space, type, useTheme } from "@/theme";

function newPassword(p: Profile, report: (message: string) => void) {
  resetPassword(p.id)
    .then((pw) => {
      report(`Nova senha provisória: ${pw}`);
      const text = `Olá, ${displayName(p)}! Sua nova senha provisória do Friend Mesh é: ${pw}`;
      confirm("Senha gerada", `Nova senha: ${pw}\n\nEnviar pelo WhatsApp?`, "Enviar", () => openWhatsApp(`https://wa.me/?text=${encodeURIComponent(text)}`));
    })
    .catch((e: Error) => report(e.message));
}

function removeAccount(p: Profile, report: (message: string) => void) {
  confirm("Excluir conta?", `O perfil, os scraps, as mensagens e as fotos de ${displayName(p)} são apagados. As comunidades passam para outra pessoa.`, "Continuar", () =>
    confirm("Tem certeza?", "Não há como desfazer.", "Excluir", () => {
      deleteUser(p.id)
        .then(() => router.replace("/admin"))
        .catch((e: Error) => report(e.message));
    }),
  );
}

/** A label on the left and an editable value on the right; `onApply` adds an "Aplicar" button once there is text. */
function FieldRow({ label, onApply, ...input }: { label: string; onApply?: () => void } & React.ComponentProps<typeof TextInput>) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <AppText variant="body">{label}</AppText>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.secondaryLabel}
        returnKeyType="done"
        onSubmitEditing={onApply}
        {...input}
        style={[type.body, styles.input, { color: colors.label }]}
      />
      {onApply && input.value ? (
        <Pressable onPress={onApply} accessibilityRole="button" accessibilityLabel={`Aplicar ${label.toLowerCase()}`} hitSlop={8}>
          <AppText variant="body" color="accentText" style={styles.bold}>
            Aplicar
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Rede social: idade informada, correção (uma vez) e suspensão. */
function NetworkSection({ p, run, report }: { p: Profile; run: (action: () => Promise<unknown>, done: string) => Promise<void>; report: (message: string) => void }) {
  const [born, setBorn] = useState("");
  const fix = () => {
    const day = parseBrDate(born);
    if (!day) return report("Data inválida. Use DD/MM/AAAA.");
    void run(() => fixBirthDate(p.id, day), "Data de nascimento corrigida.");
  };
  return (
    <Section title="Rede social">
      <View>
        <AppText variant="body">{`Nascimento: ${p.birthDate ? p.birthDate.split("-").reverse().join("/") : "não informado"}`}</AppText>
        <FieldRow label="Corrigir data (uma vez)" value={born} onChangeText={setBorn} onApply={fix} placeholder="DD/MM/AAAA" />
      </View>
      <View style={styles.row}>
        <AppText variant="body">Conta suspensa</AppText>
        <ToggleSwitch value={p.suspended} onValueChange={(on) => void run(() => suspendUser(p.id, on), on ? "Conta suspensa." : "Suspensão retirada.")} accessibilityLabel="Conta suspensa" />
      </View>
      <AppText variant="footnote" color="secondaryLabel">
        A suspensão esconde a conta e tudo o que ela escreveu. Retirar devolve tudo.
      </AppText>
    </Section>
  );
}

/** Só o dono dá ou tira o cargo; para os outros é só informação. */
function RoleSection({ p, me, run }: { p: Profile; me: Profile; run: (action: () => Promise<unknown>, done: string) => Promise<void> }) {
  const self = me.id === p.id;
  const switchable = me.owner && !self;
  return (
    <Section title="Cargo">
      <View style={styles.row}>
        <AppText variant="body">{switchable ? "Administrador" : roleLabel(p)}</AppText>
        {switchable && (
          <ToggleSwitch
            value={p.role === "admin"}
            onValueChange={(on) => void run(() => setRole(p.id, on ? "admin" : "user"), on ? "Agora é administrador." : "Agora é usuário comum.")}
            accessibilityLabel="Administrador"
          />
        )}
      </View>
      <AppText variant="footnote" color="secondaryLabel">
        {switchable
          ? "Administradores veem e editam as contas de usuários, convidam sem limite e cuidam das denúncias. Não mexem na sua conta nem dão este cargo a outras pessoas."
          : "Só o dono dá ou tira o cargo de administrador."}
      </AppText>
    </Section>
  );
}

/** Everything about one account: status at a glance, details, role, birth date, suspension and account actions. */
export default function AdminUserScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile: me } = useAccess();
  const [p, setP] = useState<Profile | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const self = me?.id === id;

  const show = useCallback(
    (list: Profile[]) => {
      const found = list.find((x) => x.id === id) ?? null;
      setP(found);
      if (!found) setStatus("Conta não encontrada.");
      setName(found?.name ?? "");
      setEmail(found?.email ?? "");
    },
    [id],
  );
  const load = () => listProfiles().then(show);

  useEffect(() => {
    listProfiles()
      .then(show)
      .catch((e: Error) => setStatus(e.message));
  }, [show]);

  const run = async (action: () => Promise<unknown>, done: string) => {
    try {
      await action();
      await load();
      setStatus(done);
    } catch (e) {
      setStatus((e as Error).message);
    }
  };

  if (!p || !me) {
    return (
      <Screen title="Usuário" left={<AdminSide current="users" />}>
        <AppText variant="body" color="secondaryLabel">{status ?? "Carregando…"}</AppText>
      </Screen>
    );
  }

  const allowed = canManage(me, p);
  const saveName = () => {
    if (name.trim() && name.trim() !== p.name) void run(() => updateName(p.id, name.trim()), "Nome salvo.");
  };
  const saveEmail = () => {
    if (email.trim() === p.email) return;
    if (!isValidEmail(email)) return setStatus("E-mail inválido.");
    void run(() => updateEmail(p.id, email.trim()), "E-mail trocado.");
  };

  return (
    <Screen title={displayName(p)} subtitle={`Conta criada em ${formatDate(p.createdAt)}`} left={<AdminSide current="users" />}>
      <StatColumns
        stats={[
          { value: p.suspended ? "Suspensa" : "Ativa", label: "situação", color: p.suspended ? "danger" : "successText" },
          { value: p.birthDate ? p.birthDate.split("-").reverse().join("/") : "—", label: "nascimento" },
          { value: roleLabel(p), label: "cargo" },
        ]}
      />
      {status && (
        <AppText variant="subheadline" color="accentText" selectable accessibilityLiveRegion="polite">
          {status}
        </AppText>
      )}

      <Section title="Dados">
        <View>
          <FieldRow label="Nome" editable={allowed} value={name} onChangeText={setName} onBlur={saveName} onSubmitEditing={saveName} autoCapitalize="words" placeholder="Nome" />
          <FieldRow label="E-mail" editable={allowed} value={email} onChangeText={setEmail} onBlur={saveEmail} onSubmitEditing={saveEmail} keyboardType="email-address" autoCapitalize="none" placeholder="email@exemplo.com" />
        </View>
        <AppText variant="footnote" color="secondaryLabel">{allowed ? "As mudanças salvam ao sair do campo." : "Só o dono mexe na conta de um administrador."}</AppText>
      </Section>

      <RoleSection p={p} me={me} run={run} />

      {allowed && !self && <NetworkSection p={p} run={run} report={setStatus} />}

      {allowed && (
        <Section title="Conta">
          <View>
            <ActionRow label="Gerar nova senha provisória" icon={{ ios: "key", android: "key" }} onPress={() => newPassword(p, setStatus)} />
            {!self && <ActionRow label="Excluir conta" icon={{ ios: "trash", android: "delete" }} destructive onPress={() => removeAccount(p, setStatus)} />}
          </View>
        </Section>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: HIT, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.md },
  input: { flex: 1, textAlign: "right", minHeight: HIT },
  bold: { fontWeight: "600" },
});
