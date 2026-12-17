import { useEffect, useState } from "react";

import { INVITE_CODE_LENGTH, normalizeInviteCode } from "@/domain/invites";
import { checkInvite } from "@/services/profile";

/** O convite digitado ou trazido pelo link, conferido assim que tem todos os caracteres. */
export function useInvite(initial: string | undefined) {
  const [code, setCode] = useState(() => normalizeInviteCode(initial ?? ""));
  // days: a licença (null = ilimitada); com error, o código não serve.
  const [checked, setChecked] = useState<{ code: string; days?: number | null; error?: string } | null>(null);
  useEffect(() => {
    if (code.length !== INVITE_CODE_LENGTH) return;
    let live = true;
    checkInvite(code)
      .then((days) => live && setChecked(days === undefined ? { code, error: "Convite inválido, já usado ou vencido." } : { code, days }))
      .catch((e: Error) => live && setChecked({ code, error: e.message }));
    return () => {
      live = false;
    };
  }, [code]);
  const current = checked?.code === code ? checked : null;
  return { code, setCode: (text: string) => setCode(normalizeInviteCode(text)), valid: current !== null && !current.error, days: current?.days, error: current?.error };
}
