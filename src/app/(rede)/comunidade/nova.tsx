import { router } from "expo-router";

import { AppText } from "@/components/app-text";
import { Card } from "@/components/card";
import { CommunityForm, NEW_COMMUNITY } from "@/components/community-form";
import { Crumbs } from "@/components/crumbs";
import { Page } from "@/components/page";
import { saveCommunity } from "@/services/communities";
import { pickImages } from "@/services/images";
import { useMe } from "@/state/use-me";
import { useAction } from "@/state/use-remote";

export default function NewCommunityScreen() {
  const me = useMe();
  const action = useAction();
  return (
    <Page title="Criar comunidade">
      <Card main>
        <AppText variant="title1" accessibilityRole="header" aria-level={1}>
          Criar comunidade
        </AppText>
        <Crumbs trail={[{ label: "Início", href: "/" }, { label: "Comunidades", href: "/comunidades" }]} current="Criar" />
        <CommunityForm
          initial={NEW_COMMUNITY}
          submit="criar comunidade"
          busy={action.busy}
          error={action.error}
          onPickImage={async () => (await pickImages())[0] ?? null}
          onSubmit={(values, image) => void action.run(async () => router.replace(`/comunidade/${await saveCommunity(me, null, values, image)}`))}
        />
      </Card>
    </Page>
  );
}
