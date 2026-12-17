import { router } from "expo-router";

import { AppText } from "@/components/app-text";
import { PrimaryButton } from "@/components/primary-button";
import { Screen } from "@/components/screen";

/** Endereço que não existe, inclusive os do antigo app de hábitos guardados nos favoritos. */
export default function NotFoundScreen() {
  return (
    <Screen title="Página não encontrada">
      <AppText variant="body">Este endereço não existe ou mudou.</AppText>
      <PrimaryButton label="Ir para o início" onPress={() => router.replace("/")} />
    </Screen>
  );
}
