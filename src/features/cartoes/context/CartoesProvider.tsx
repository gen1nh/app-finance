import {
  createContext,
  PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  alternarCartaoAtivo,
  atualizarCartao as atualizarCartaoApi,
  criarCartao as criarCartaoApi,
  criarInstituicao as criarInstituicaoApi,
  listarCartoes,
  listarInstituicoes,
} from "../api/cartoesApi";
import type {
  Cartao,
  CartaoComInstituicao,
  CartaoInput,
  CartaoUpdate,
  Instituicao,
  InstituicaoInput,
  OperationResult,
} from "../types";

type RefreshOptions = {
  silent?: boolean;
};

type CartoesContextValue = {
  instituicoes: Instituicao[];
  cartoes: Cartao[];
  cartoesComInstituicao: CartaoComInstituicao[];
  cartoesAtivos: CartaoComInstituicao[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  pendingIds: Set<string>;
  refresh: (options?: RefreshOptions) => Promise<OperationResult>;
  addInstituicao: (
    instituicao: InstituicaoInput
  ) => Promise<OperationResult<Instituicao>>;
  addCartao: (cartao: CartaoInput) => Promise<OperationResult<Cartao>>;
  updateCartao: (
    id: Cartao["id"],
    updates: CartaoUpdate
  ) => Promise<OperationResult>;
  toggleCartaoAtivo: (cartao: Cartao) => Promise<OperationResult>;
  isOperacaoEmAndamento: (id: Cartao["id"]) => boolean;
};

const CartoesContext = createContext<CartoesContextValue | null>(null);

function toError(error: unknown) {
  if (error instanceof Error) return error;

  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return new Error(error.message);
  }

  return new Error("Nao foi possivel concluir a operacao. Tente novamente.");
}

export function CartoesProvider({ children }: PropsWithChildren) {
  const [instituicoes, setInstituicoes] = useState<Instituicao[]>([]);
  const [cartoes, setCartoes] = useState<Cartao[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());
  const pendingIdsRef = useRef(new Set<string>());
  const hasLoadedRef = useRef(false);

  const beginOperation = useCallback((id: Cartao["id"]) => {
    if (pendingIdsRef.current.has(id)) return false;

    pendingIdsRef.current.add(id);
    setPendingIds(new Set(pendingIdsRef.current));
    return true;
  }, []);

  const finishOperation = useCallback((id: Cartao["id"]) => {
    pendingIdsRef.current.delete(id);
    setPendingIds(new Set(pendingIdsRef.current));
  }, []);

  const refresh = useCallback(async (options?: RefreshOptions) => {
    const shouldShowSpinner = !options?.silent;

    if (shouldShowSpinner) {
      if (hasLoadedRef.current) setRefreshing(true);
      else setLoading(true);
    }

    setError(null);

    try {
      const [instituicoesData, cartoesData] = await Promise.all([
        listarInstituicoes(),
        listarCartoes(),
      ]);

      setInstituicoes(instituicoesData);
      setCartoes(cartoesData);
      hasLoadedRef.current = true;
      return { error: null };
    } catch (caughtError) {
      const normalizedError = toError(caughtError);
      setError(normalizedError.message);
      return { error: normalizedError };
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const addInstituicao = useCallback(
    async (instituicao: InstituicaoInput) => {
      setError(null);

      try {
        const data = await criarInstituicaoApi(instituicao);
        await refresh({ silent: true });
        return { data, error: null };
      } catch (caughtError) {
        const normalizedError = toError(caughtError);
        setError(normalizedError.message);
        return { error: normalizedError };
      }
    },
    [refresh]
  );

  const addCartao = useCallback(
    async (cartao: CartaoInput) => {
      setError(null);

      try {
        const data = await criarCartaoApi(cartao);
        await refresh({ silent: true });
        return { data, error: null };
      } catch (caughtError) {
        const normalizedError = toError(caughtError);
        setError(normalizedError.message);
        return { error: normalizedError };
      }
    },
    [refresh]
  );

  const updateCartao = useCallback(
    async (id: Cartao["id"], updates: CartaoUpdate) => {
      if (!beginOperation(id)) return { error: null };

      setError(null);

      try {
        await atualizarCartaoApi(id, updates);
        return refresh({ silent: true });
      } catch (caughtError) {
        const normalizedError = toError(caughtError);
        setError(normalizedError.message);
        return { error: normalizedError };
      } finally {
        finishOperation(id);
      }
    },
    [beginOperation, finishOperation, refresh]
  );

  const toggleCartaoAtivo = useCallback(
    async (cartao: Cartao) => {
      if (!beginOperation(cartao.id)) return { error: null };

      setError(null);

      try {
        await alternarCartaoAtivo(cartao);
        return refresh({ silent: true });
      } catch (caughtError) {
        const normalizedError = toError(caughtError);
        setError(normalizedError.message);
        return { error: normalizedError };
      } finally {
        finishOperation(cartao.id);
      }
    },
    [beginOperation, finishOperation, refresh]
  );

  const instituicoesPorId = useMemo(() => {
    return new Map(instituicoes.map((instituicao) => [instituicao.id, instituicao]));
  }, [instituicoes]);

  const cartoesComInstituicao = useMemo(
    () =>
      cartoes.map((cartao) => ({
        ...cartao,
        instituicao: instituicoesPorId.get(cartao.instituicao_id) ?? null,
      })),
    [cartoes, instituicoesPorId]
  );

  const cartoesAtivos = useMemo(
    () => cartoesComInstituicao.filter((cartao) => cartao.ativo),
    [cartoesComInstituicao]
  );

  const isOperacaoEmAndamento = useCallback(
    (id: Cartao["id"]) => pendingIds.has(id),
    [pendingIds]
  );

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo(
    () => ({
      instituicoes,
      cartoes,
      cartoesComInstituicao,
      cartoesAtivos,
      loading,
      refreshing,
      error,
      pendingIds,
      refresh,
      addInstituicao,
      addCartao,
      updateCartao,
      toggleCartaoAtivo,
      isOperacaoEmAndamento,
    }),
    [
      addCartao,
      addInstituicao,
      cartoes,
      cartoesAtivos,
      cartoesComInstituicao,
      error,
      instituicoes,
      isOperacaoEmAndamento,
      loading,
      pendingIds,
      refresh,
      refreshing,
      updateCartao,
      toggleCartaoAtivo,
    ]
  );

  return (
    <CartoesContext.Provider value={value}>{children}</CartoesContext.Provider>
  );
}

export function useCartoes() {
  const context = useContext(CartoesContext);

  if (!context) {
    throw new Error("useCartoes precisa ser usado dentro de CartoesProvider.");
  }

  return context;
}
