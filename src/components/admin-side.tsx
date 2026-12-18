import { useReportAlert } from "@/state/use-open-reports";

import { Card } from "./card";
import { SideMenu } from "./side-menu";

export type AdminPage = "users" | "reports";

/** Menu das páginas da equipe. */
export function AdminSide({ current }: { current: AdminPage }) {
  const alert = useReportAlert(true);
  return (
    <Card title="equipe">
      <SideMenu
        items={[
          { label: "pessoas", icon: "amigos", href: "/admin", on: current === "users" },
          { label: "denúncias", icon: "denunciar", href: "/admin/reports", on: current === "reports", alert },
        ]}
      />
    </Card>
  );
}
