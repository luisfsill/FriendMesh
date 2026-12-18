import { useState } from "react";

import { AppText } from "@/components/app-text";
import { Card } from "@/components/card";
import { IdentityFields } from "@/components/identity-fields";
import { ErrorLine } from "@/components/load";
import { MyPage } from "@/components/my-page";
import { PhotoCrop } from "@/components/photo-crop";
import { type DetailsChange, ProfileForm } from "@/components/profile-form";
import type { MyDetails } from "@/domain/pages";
import { identityProblem } from "@/domain/username";
import { pickAvatar } from "@/services/avatar";
import { myDetails, saveMyDetails } from "@/services/people";
import { useAccess } from "@/state/access";
import { useAction, useFresh, useRemote } from "@/state/use-remote";
import { useUsernameCheck } from "@/state/use-username-check";

/** `onChanged`: salvou algo que aparece na coluna da esquerda. */
function Fields({ initial, onChanged }: { initial: MyDetails; onChanged: () => void }) {
  const { profile, isAdmin, setName, setUsername, setAvatar } = useAccess();
  const now = { name: profile?.name ?? "", username: profile?.username ?? "", photo: profile?.avatarUrl ?? null };
  const [name, setNameText] = useState(now.name);
  const at = useUsernameCheck(isAdmin, now.username);
  const [picked, setPicked] = useState<Awaited<ReturnType<typeof pickAvatar>>>(null);
  const [photoNote, setPhotoNote] = useState("");
  const action = useAction();
  const newName = name.trim() !== now.name;
  const newAt = at.value !== now.username;

  const changePhoto = async (...photo: Parameters<typeof setAvatar>) => {
    await setAvatar(...photo);
    setPhotoNote(photo[0] ? "Foto trocada." : "Foto tirada.");
    onChanged();
  };
  const save = async (change: DetailsChange | null) => {
    const ok = await action.run(async () => {
      if (newName) await setName(name.trim());
      if (newAt) await setUsername(at.value);
      // Campo esvaziado vai como "", que é como o servidor apaga.
      if (change) await saveMyDetails(change.details, change.visibility);
    });
    // Mesmo com erro no meio, o nome já pode ter mudado.
    onChanged();
    return ok;
  };
  const identity = {
    count: `${[now.photo, name.trim(), at.value].filter(Boolean).length} de 3`,
    changed: newName || newAt,
    problem: identityProblem(name, at.value, now.username, at.status),
    content: (
      <IdentityFields
        hasPhoto={now.photo !== null}
        photoNote={photoNote}
        onPhoto={async (choice) => {
          setPhotoNote("");
          if (choice === null) return changePhoto(null);
          setPicked(await pickAvatar());
        }}
        name={name}
        onName={setNameText}
        username={at.value}
        status={newAt ? at.status : "idle"}
        onUsername={at.change}
      />
    ),
  };
  return (
    <Card main>
      <AppText variant="title1" accessibilityRole="header" aria-level={1}>
        Editar perfil
      </AppText>
      <AppText variant="footnote" color="secondaryLabel">
        Tudo aqui é opcional. Escolha uma parte, preencha o que quiser e diga, ao lado de cada item, quem pode ver.
      </AppText>
      <ProfileForm initial={initial} identity={identity} busy={action.busy} error={action.error} onSave={save} />
      {picked && (
        <PhotoCrop
          key={picked.uri}
          photo={picked}
          onCancel={() => setPicked(null)}
          onDone={async (crop) => {
            await changePhoto(picked, crop);
            setPicked(null);
          }}
        />
      )}
    </Card>
  );
}

export default function EditProfileScreen() {
  const remote = useRemote("meus-dados", myDetails);
  const fresh = useFresh(remote);
  const [changed, setChanged] = useState(0);
  return (
    <MyPage title="Editar perfil" current="perfil" refresh={changed}>
      <ErrorLine text={remote.error} />
      {fresh && <Fields initial={fresh} onChanged={() => setChanged((n) => n + 1)} />}
    </MyPage>
  );
}
