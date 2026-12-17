import { useEffect, useState } from "react";

import type { ReportKind } from "@/domain/pages";

export interface ReportAsk { kind: ReportKind; ref: string; what: string }
let show: ((ask: ReportAsk) => void) | null = null;

/** Abre a janela de denúncia. `what` completa a frase: "este recado", "esta foto". */
export function askReport(kind: ReportKind, ref: string | number, what: string): void {
  show?.({ kind, ref: String(ref), what });
}

/** A denúncia aberta, para a janela montada no layout da rede. */
export function useReportHost(): [ReportAsk | null, () => void] {
  const [ask, setAsk] = useState<ReportAsk | null>(null);
  useEffect(() => {
    show = setAsk;
    return () => {
      show = null;
    };
  }, []);
  return [ask, () => setAsk(null)];
}
