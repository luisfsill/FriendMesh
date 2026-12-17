import { parseReports, type Report, type ReportKind } from "@/domain/pages";

import { removeImages } from "./images";
import { call } from "./rpc";

export async function reportAbuse(kind: ReportKind, ref: string, why: string): Promise<void> {
  await call("report_abuse", { kind, ref, why });
}
export const adminReports = async (st: "open" | "closed"): Promise<Report[]> => parseReports(await call("admin_reports", { st }));
/** Apagar o conteúdo tira também o arquivo: sem isso, a foto denunciada seguiria abrindo pelo link direto. */
export async function handleReport(report: Report, act: "archive" | "delete" | "suspend"): Promise<void> {
  await call("admin_handle_report", { rid: report.id, act });
  if (act === "delete") await removeImages([report.image]);
}
export async function suspendUser(uid: string, on: boolean): Promise<void> {
  await call("admin_suspend", { uid, on_suspend: on });
}
export async function fixBirthDate(uid: string, born: string): Promise<void> {
  await call("admin_fix_birth", { uid, born });
}
