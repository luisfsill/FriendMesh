import { router, Slot } from "expo-router";

import { AppFrame } from "@/components/app-frame";
import { TopBar } from "@/components/top-bar";

/** Termos e privacidade abrem com ou sem conta. */
export default function LegalLayout() {
  return (
    <AppFrame bar={<TopBar links={[{ label: "Início", icon: "inicio", href: "/" }]} path="/legal" onSignOut={() => router.replace("/")} bare />}>
      <Slot />
    </AppFrame>
  );
}
