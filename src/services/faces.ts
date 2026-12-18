import type { Focus } from "@/domain/focus";

/** Só a web reconhece rostos (faces.web.ts). Aqui a miniatura prioriza a parte de cima da foto. */
export const findFocus = (_uri: string): Promise<Focus | null> => Promise.resolve(null);
