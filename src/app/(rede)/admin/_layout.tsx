import { Redirect, Slot } from "expo-router";

import { useAccess } from "@/state/access";

/** Só a equipe passa daqui; os outros voltam para o início. */
export default function AdminLayout() {
  const { isAdmin, ready } = useAccess();
  return ready && !isAdmin ? <Redirect href="/" /> : <Slot />;
}
