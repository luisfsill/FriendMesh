import { useAccess } from "./access";

/** O id da conta aberta. As telas da rede só abrem com o perfil carregado. */
export const useMe = (): string => useAccess().profile?.id ?? "";
