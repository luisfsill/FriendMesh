import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Card } from "@/components/card";
import { ErrorLine } from "@/components/load";
import { MyPage } from "@/components/my-page";
import { PhotoCrop } from "@/components/photo-crop";
import { PhotoPicker } from "@/components/photo-picker";
import { ProfileForm } from "@/components/profile-form";
import { SmallButton } from "@/components/small-button";
import { TextField } from "@/components/text-field";
import { UsernameField } from "@/components/username-field";
import type { MyDetails } from "@/domain/pages";
import { pickAvatar } from "@/services/avatar";
import { myDetails, saveMyDetails } from "@/services/people";
import { useAccess } from "@/state/access";
import { useAction, useFresh, useRemote } from "@/state/use-remote";
import { useUsernameCheck } from "@/state/use-username-check";
import { space, useWide } from "@/theme";

/** Nome, @ e foto, que salvam separados do resto. */
function Identity() {
  const { profile, isAdmin, setName, setUsername, setAvatar } = useAccess();
  const [name, setNameText] = useState(profile?.name ?? "");
  const { value, status, change } = useUsernameCheck(isAdmin, profile?.username ?? "");
  const wide = useWide();
  const action = useAction();
  const [saved, setSaved] = useState(false);
  const [picked, setPicked] = useState<Awaited<ReturnType<typeof pickAvatar>>>(null);
  const newName = name.trim() !== "" && name.trim() !== profile?.name;
  const newAt = value !== profile?.username && status === "available";
  const save = () =>
    void action
      .run(async () => {
        if (newName) await setName(name.trim());
        if (newAt) await setUsername(value);
      })
      .then(setSaved);
  return (
    <Card>
      <View style={styles.row}>
        <PhotoPicker
          url={profile?.avatarUrl ?? null}
          onChange={async (choice) => {
            if (choice !== "library") return setAvatar(choice);
            setPicked(await pickAvatar());
          }}
        />
        <TextField label="Nome" value={name} onChangeText={(t) => setNameText(t.slice(0, 80))} autoComplete="name" autoCapitalize="words" style={wide ? styles.field : styles.full} />
        <View style={wide ? styles.field : styles.full}>
          <UsernameField label="@ da busca" value={value} onChange={change} status={value === profile?.username ? "idle" : status} />
        </View>
        <View style={[styles.save, wide && styles.down]}>
          <SmallButton label="salvar nome e @" strong disabled={!newName && !newAt} loading={action.busy} onPress={save} />
          {saved && !newName && !newAt && (
            <AppText variant="footnote" color="successText" accessibilityLiveRegion="polite">
              Salvo.
            </AppText>
          )}
        </View>
      </View>
      {picked && (
        <PhotoCrop
          key={picked.uri}
          photo={picked}
          onCancel={() => setPicked(null)}
          onDone={async (crop) => {
            await setAvatar(picked, crop);
            setPicked(null);
          }}
        />
      )}
      <ErrorLine text={action.error} />
    </Card>
  );
}

function Fields({ initial }: { initial: MyDetails }) {
  const action = useAction();
  return (
    <Card main>
      <AppText variant="title1" accessibilityRole="header" aria-level={1}>
        Editar perfil
      </AppText>
      <AppText variant="footnote" color="secondaryLabel">
        Tudo aqui é opcional. Escolha uma parte, preencha o que quiser e diga, ao lado de cada item, quem pode ver.
      </AppText>
      {/* Campo esvaziado vai como "", que é como o servidor apaga. */}
      <ProfileForm initial={initial} busy={action.busy} error={action.error} onSave={(details, visibility) => action.run(() => saveMyDetails(details, visibility))} />
    </Card>
  );
}

export default function EditProfileScreen() {
  const remote = useRemote("meus-dados", myDetails);
  const fresh = useFresh(remote);
  return (
    <MyPage title="Editar perfil" current="perfil">
      <Identity />
      <ErrorLine text={remote.error} />
      {fresh && <Fields initial={fresh} />}
    </MyPage>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: space.lg },
  field: { flexGrow: 1, flexBasis: 160, maxWidth: 320 },
  // No celular, um campo por linha.
  full: { flexGrow: 1, flexBasis: "100%" },
  save: { flexDirection: "row", alignItems: "center", gap: space.md },
  // Na mesma linha dos campos, que têm o nome em cima.
  down: { alignSelf: "flex-start", paddingTop: 22 },
});
