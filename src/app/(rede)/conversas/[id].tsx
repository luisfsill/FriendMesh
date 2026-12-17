import { Redirect, useLocalSearchParams } from "expo-router";

/** Avisos enviados antes da rede social apontam para cá. */
export default function OldChatLink() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Redirect href={`/mensagens/${id}`} />;
}
