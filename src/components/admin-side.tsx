import { Card } from "./card";
import { SideMenu } from "./side-menu";

export type AdminPage = "users" | "reports" | "invites" | "plans" | "payments";

/** Menu das páginas da equipe. */
export function AdminSide({ current }: { current: AdminPage }) {
  return (
    <Card title="equipe">
      <SideMenu
        items={[
          { label: "pessoas", icon: "amigos", href: "/admin", on: current === "users" },
          { label: "denúncias", icon: "denunciar", href: "/admin/reports", on: current === "reports" },
          { label: "convites", icon: "mensagens", href: "/admin/invites", on: current === "invites" },
          { label: "planos", icon: "grupos", href: "/admin/plans", on: current === "plans" },
          { label: "pagamentos", icon: "enquete", href: "/admin/payments", on: current === "payments" },
        ]}
      />
    </Card>
  );
}
