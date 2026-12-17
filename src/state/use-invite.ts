import { useEffect, useState } from "react";

import { codeFromPaste, INVITE_CODE_LENGTH } from "@/domain/invites";
import { checkInvite } from "@/services/profile";

/** O convite que veio no link ou foi colado, conferido no servidor assim que tem todos os caracteres. */
export function useInvite(initial: string | undefined) {
  const [code, setCode] = useState(() => codeFromPaste(initial ?? ""));
  const [checked, setChecked] = useState<{ code: string; from?: string | null; error?: string } | null>(null);
  useEffect(() => {
    if (code.length !== INVITE_CODE_LENGTH) return;
    let live = true;
    checkInvite(code)
      .then((found) => live && setChecked(found === undefined ? { code, error: "Este convite não vale mais: já foi usado, venceu ou foi cancelado. Peça um link novo." } : { code, from: found.from }))
      .catch((e: Error) => live && setChecked({ code, error: e.message }));
    return () => {
      live = false;
    };
  }, [code]);
  const current = checked?.code === code ? checked : null;
  return {
    code,
    setCode: (typed: string) => setCode(codeFromPaste(typed)),
    checking: code.length === INVITE_CODE_LENGTH && current === null,
    valid: current !== null && !current.error,
    from: current?.from ?? null,
    error: current?.error,
  };
}
