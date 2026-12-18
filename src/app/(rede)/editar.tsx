import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Card } from "@/components/card";
import { AudiencePicker, FieldEditor } from "@/components/field-editor";
import { ErrorLine } from "@/components/load";
import { MyPage } from "@/components/my-page";
import { PhotoCrop } from "@/components/photo-crop";
import { PhotoPicker } from "@/components/photo-picker";
import { SegmentedTabs } from "@/components/segmented-tabs";
import { SmallButton } from "@/components/small-button";
import { TextField } from "@/components/text-field";
import { UsernameField } from "@/components/username-field";
import type { MyDetails } from "@/domain/pages";
import { birthdayLabel } from "@/domain/person";
import { columnsFor, defaultVisibility, PROFILE_SECTIONS, type SectionKey, type Visibility } from "@/domain/profile-fields";
import { pickAvatar } from "@/services/avatar";
import { myDetails, saveMyDetails } from "@/services/people";
import { useAccess } from "@/state/access";
import { useAction, useFresh, useRemote } from "@/state/use-remote";
import { useUsernameCheck } from "@/state/use-username-check";
import { space, useTheme } from "@/theme";

/** Nome, @ e foto, que salvam separados do resto. */
function Identity() {
  const { profile, isAdmin, setName, setUsername, setAvatar } = useAccess();
  const [name, setNameText] = useState(profile?.name ?? "");
  const { value, status, change } = useUsernameCheck(isAdmin, profile?.username ?? "");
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
    <Card title="foto e nome">
      <PhotoPicker
        url={profile?.avatarUrl ?? null}
        onChange={async (choice) => {
          if (choice !== "library") return setAvatar(choice);
          setPicked(await pickAvatar());
        }}
      />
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
      <View style={styles.pair}>
        <TextField label="Nome" value={name} onChangeText={(t) => setNameText(t.slice(0, 80))} autoComplete="name" autoCapitalize="words" />
        <View style={styles.at}>
          <UsernameField label="@ da busca" value={value} onChange={change} status={value === profile?.username ? "idle" : status} />
        </View>
      </View>
      <View style={styles.save}>
        <SmallButton label="salvar nome e @" strong disabled={!newName && !newAt} loading={action.busy} onPress={save} />
        {saved && !newName && !newAt && (
          <AppText variant="footnote" color="successText" accessibilityLiveRegion="polite">
            Salvo.
          </AppText>
        )}
      </View>
      <ErrorLine text={action.error} />
    </Card>
  );
}

function Fields({ initial }: { initial: MyDetails }) {
  const { colors } = useTheme();
  const [tab, setTab] = useState<SectionKey>("social");
  const [details, setDetails] = useState(initial.details);
  const [visibility, setVisibility] = useState(initial.visibility);
  const [dirty, setDirty] = useState(false);
  const [width, setWidth] = useState(0);
  const action = useAction();
  const cell = (long: boolean) => ({ width: `${100 / columnsFor(width, long)}%` as const, paddingRight: space.lg });
  const section = PROFILE_SECTIONS.find((s) => s.key === tab) ?? PROFILE_SECTIONS[0];
  const audienceOf = (key: string): Visibility => visibility[key] ?? defaultVisibility(key);
  const touch = (run: () => void) => {
    run();
    setDirty(true);
  };
  // Sair com mudanças por salvar: o navegador pergunta antes.
  useEffect(() => {
    if (!dirty || typeof window === "undefined" || !window.addEventListener) return;
    const ask = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [dirty]);
  const save = () =>
    void action
      .run(async () => {
        // Campo esvaziado vai como "", que é como o servidor apaga.
        await saveMyDetails(details, visibility);
      })
      .then((ok) => ok && setDirty(false));
  const bar = (
    <View style={styles.save}>
      <SmallButton label="salvar perfil" strong disabled={!dirty} loading={action.busy} onPress={save} />
      {dirty ? (
        <AppText variant="footnote" color="warm">
          Há mudanças por salvar.
        </AppText>
      ) : null}
    </View>
  );
  const dates = [
    { key: "aniversario", label: "aniversário", value: birthdayLabel(initial.birthDate?.slice(5) ?? null) ?? "" },
    { key: "idade", label: "idade", value: "calculada pela data de nascimento" },
  ];
  return (
    <Card main>
      <AppText variant="title1" accessibilityRole="header" aria-level={1}>
        Editar perfil
      </AppText>
      <AppText variant="footnote" color="secondaryLabel">
        Tudo aqui é opcional. Ao lado de cada item você escolhe quem vê: todos, amigos ou só eu.
      </AppText>
      <SegmentedTabs options={PROFILE_SECTIONS.map((s) => ({ value: s.key, label: s.title }))} value={tab} onChange={setTab} />
      {bar}
      <ErrorLine text={action.error} />
      <View style={styles.grid} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {tab === "social" &&
          dates.map((d) => (
            <View key={d.key} style={[styles.date, cell(false), { borderColor: colors.separator }]}>
              <View style={styles.grow}>
                <AppText variant="headline">{d.label}</AppText>
                <AppText variant="footnote" color="secondaryLabel">
                  {d.value}
                </AppText>
              </View>
              <AudiencePicker label={d.label} value={audienceOf(d.key)} onChange={(v) => touch(() => setVisibility({ ...visibility, [d.key]: v }))} />
            </View>
          ))}
        {[false, true].map((long) =>
          section.fields
            .filter((f) => !!f.long === long)
            .map((f) => (
              <FieldEditor
                key={f.key}
                field={f}
                style={cell(long)}
                value={details[f.key] ?? ""}
                visibility={audienceOf(f.key)}
                onValue={(t) => touch(() => setDetails({ ...details, [f.key]: t }))}
                onVisibility={(v) => touch(() => setVisibility({ ...visibility, [f.key]: v }))}
              />
            )),
        )}
      </View>
      {bar}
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
  pair: { flexDirection: "row", flexWrap: "wrap", gap: space.lg },
  at: { flexGrow: 1, flexBasis: 160 },
  save: { flexDirection: "row", alignItems: "center", gap: space.md },
  // A margem negativa compensa o respiro à direita da última coluna.
  grid: { flexDirection: "row", flexWrap: "wrap", marginRight: -space.lg },
  date: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: space.sm, paddingVertical: space.md, borderTopWidth: 1 },
  grow: { flexGrow: 1 },
});
