import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

// A última resposta de cada página: voltar a ela mostra na hora o que já estava lá, enquanto a nova chega.
const cache = new Map<string, unknown>();
// Sobe a cada troca de conta: resposta pedida pela conta anterior e que chega depois não entra na memória.
let generation = 0;

/** Ao trocar de conta: nada da conta anterior aparece. */
export function clearRemote(): void {
  generation++;
  cache.clear();
}

export interface Remote<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
  reload: () => Promise<void>;
  /** Troca o que está na tela sem esperar o servidor. */
  patch: (change: (data: T) => T) => void;
}

/** Lê uma página do servidor ao abrir e ao voltar para ela. `key` identifica a página (com o id e o número). */
export function useRemote<T>(key: string, load: () => Promise<T>): Remote<T> {
  const [state, setState] = useState<{ key: string; data: T | null; error: string | null; loading: boolean }>(() => ({ key, data: (cache.get(key) as T | undefined) ?? null, error: null, loading: true }));
  const loader = useRef(load);
  useEffect(() => {
    loader.current = load;
  });
  // Só a resposta do pedido mais novo entra na tela.
  const ticket = useRef(0);

  const reload = useCallback(async () => {
    const mine = ++ticket.current;
    const born = generation;
    setState((s) => ({ key, data: s.key === key ? s.data : ((cache.get(key) as T | undefined) ?? null), error: null, loading: true }));
    try {
      const data = await loader.current();
      if (born !== generation) return;
      cache.set(key, data);
      if (mine === ticket.current) setState({ key, data, error: null, loading: false });
    } catch (e) {
      if (mine === ticket.current) setState((s) => ({ ...s, error: (e as Error).message, loading: false }));
    }
  }, [key]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const patch = useCallback(
    (change: (data: T) => T) =>
      setState((s) => {
        if (s.data === null) return s;
        const data = change(s.data);
        cache.set(key, data);
        return { ...s, data };
      }),
    [key],
  );
  // Trocou de página antes de o efeito rodar: nunca mostra os dados da anterior.
  const current = state.key === key ? state : { data: (cache.get(key) as T | undefined) ?? null, error: null, loading: true };
  return { data: current.data, error: current.error, loading: current.loading, reload, patch };
}

/**
 * O ponto de partida de um formulário: a primeira resposta nova do servidor, a mesma até sair da tela. Começar pela cópia
 * guardada faria salvar de volta valores antigos.
 */
export function useFresh<T>({ data, loading }: Remote<T>): T | null {
  const [fresh, setFresh] = useState<T | null>(null);
  if (fresh === null && data !== null && !loading) setFresh(data);
  return fresh;
}

/** Uma ação (salvar, apagar): trava enquanto roda e guarda a mensagem de erro. */
export function useAction(): { busy: boolean; error: string | null; run: (work: () => Promise<unknown>) => Promise<boolean>; clear: () => void } {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const running = useRef(false);
  const run = useCallback(async (work: () => Promise<unknown>) => {
    if (running.current) return false;
    running.current = true;
    setBusy(true);
    setError(null);
    try {
      await work();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, []);
  return { busy, error, run, clear: () => setError(null) };
}
