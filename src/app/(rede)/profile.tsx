import { Redirect } from "expo-router";

import { useMe } from "@/state/use-me";

/** Avisos de amizade enviados antes da rede social apontam para cá. */
export default function OldFriendsLink() {
  return <Redirect href={`/amigos/${useMe()}`} />;
}
