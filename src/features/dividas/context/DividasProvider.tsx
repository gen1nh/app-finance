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

import { useCartoes } from "@/src/features/cartoes/context/CartoesProvider";

import {
  atualizarDivida as atualizarDividaApi,
  criarDivida as criarDividaApi,
  excluirDivida as excluirDividaApi,
  listarDividas,
} from "../api/dividasApi";
import {
  listarFaturas,
  salvarPagamentoFatura,
} from "../api/faturasApi";
import { normalizeCategoria } from "../domain/categories";
import {
  calcularParcelasLancadas,
  calcularParcelasRestantes,
  mesReferenciaValue,
  projetarMeses,
  temParcelaNoMes,
  type ProjecaoMensal,
} from "../domain/installments";
import type {
  Divida,
  DividaInsert,
  DividasPorCartao,
  DividaUpdate,
  Fatura,
  FaturaPagamentoInput,
  OperationResult,
  ResumoDividas,
} from "../types";

type RefreshOptions = {
  silent?: boolean;
};

type DividasContextValue = {
  dividas: Divida[];
  dividasPendentes: Divida[];
  faturas: Fatura[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  pendingIds: Set<string>;
  resumo: ResumoDividas;
  projecaoMeses: ProjecaoMensal[];
  totalMes: number;
  mesAtualReferencia: string;
  porCartao: DividasPorCartao[];
  porCartaoAtivo: DividasPorCartao[];
  porCartaoInativo: DividasPorCartao[];
  refresh: (options?: RefreshOptions) => Promise<OperationResult>;
  addDivida: (divida: DividaInsert) => Promise<OperationResult>;
  updateDivida: (
    id: Divida["id"],
    updates: DividaUpdate
  ) => Promise<OperationResult>;
  deleteDivida: (id: Divida["id"]) => Promise<OperationResult>;
  pagarFatura: (input: FaturaPagamentoInput) => Promise<OperationResult>;
  isOperacaoEmAndamento: (id: Divida["id"]) => boolean;
};

const DividasContext = createContext<DividasContextValue | null>(null);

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

function getNextMonth() {
  const hoje = new Date();
  return new Date(hoje.getFullYear(), hoje.getMonth() + 1, 1);
}

function getFaturaStatus(totalComJuros: number, valorPago: number) {
  if (valorPago <= 0) return "aberta";
  if (valorPago + 0.009 >= totalComJuros) return "paga";
  return "parcial";
}

export function DividasProvider({ children }: PropsWithChildren) {
  const { cartoesComInstituicao } = useCartoes();
  const [dividas, setDividas] = useState<Divida[]>([]);
  const [faturas, setFaturas] = useState<Fatura[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());
  const pendingIdsRef = useRef(new Set<string>());
  const hasLoadedRef = useRef(false);

  const beginOperation = useCallback((id: Divida["id"]) => {
    if (pendingIdsRef.current.has(id)) return false;

    pendingIdsRef.current.add(id);
    setPendingIds(new Set(pendingIdsRef.current));
    return true;
  }, []);

  const finishOperation = useCallback((id: Divida["id"]) => {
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
      const [dividasData, faturasData] = await Promise.all([
        listarDividas(),
        listarFaturas(),
      ]);
      setDividas(dividasData);
      setFaturas(faturasData);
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

  const runMutation = useCallback(
    async (operation: () => Promise<void>) => {
      setError(null);

      try {
        await operation();
        return refresh({ silent: true });
      } catch (caughtError) {
        const normalizedError = toError(caughtError);
        setError(normalizedError.message);
        return { error: normalizedError };
      }
    },
    [refresh]
  );

  const addDivida = useCallback(
    (divida: DividaInsert) => runMutation(() => criarDividaApi(divida)),
    [runMutation]
  );

  const updateDivida = useCallback(
    (id: Divida["id"], updates: DividaUpdate) =>
      runMutation(() => atualizarDividaApi(id, updates)),
    [runMutation]
  );

  const deleteDivida = useCallback(
    async (id: Divida["id"]) => {
      if (!beginOperation(id)) return { error: null };

      try {
        return await runMutation(() => excluirDividaApi(id));
      } finally {
        finishOperation(id);
      }
    },
    [beginOperation, finishOperation, runMutation]
  );

  const pagarFatura = useCallback(
    async (input: FaturaPagamentoInput) => {
      const operationId = `fatura:${input.cartaoId}:${input.mesReferencia}`;
      if (!beginOperation(operationId)) return { error: null };

      try {
        return await runMutation(() => salvarPagamentoFatura(input));
      } finally {
        finishOperation(operationId);
      }
    },
    [beginOperation, finishOperation, runMutation]
  );

  const dividasPendentes = useMemo(
    () => dividas.filter((divida) => calcularParcelasRestantes(divida) > 0),
    [dividas]
  );

  const cartoesPorId = useMemo(() => {
    return new Map(
      cartoesComInstituicao.map((cartao) => [cartao.id, cartao])
    );
  }, [cartoesComInstituicao]);

  const mesAtualReferencia = useMemo(() => mesReferenciaValue(), []);

  const faturasPorCartaoMes = useMemo(() => {
    return new Map(
      faturas.map((fatura) => [
        `${fatura.cartao_id}:${fatura.mes_referencia}`,
        fatura,
      ])
    );
  }, [faturas]);

  const porCartao = useMemo(() => {
    const mesAtual = new Date();
    const proximoMes = getNextMonth();
    const agrupado = new Map<string, DividasPorCartao>();

    for (const divida of dividasPendentes) {
      const cartao = divida.cartao_id
        ? cartoesPorId.get(divida.cartao_id) ?? null
        : null;
      const key = divida.cartao_id ?? `legacy:${divida.banco}`;
      const label =
        cartao && cartao.instituicao
          ? `${cartao.instituicao.nome} - ${cartao.nome}`
          : divida.banco;

      if (!agrupado.has(key)) {
        agrupado.set(key, {
          key,
          cartaoId: divida.cartao_id,
          cartao,
          nomeCartao: cartao?.nome ?? "Cartao sem vinculo",
          nomeInstituicao: cartao?.instituicao?.nome ?? divida.banco,
          label,
          ativo: cartao?.ativo ?? false,
          dividas: [],
          limite: cartao?.limite ?? 0,
          totalMes: 0,
          totalProximoMes: 0,
          faturaPagamento: null,
          valorPagoFatura: 0,
          jurosPercentual: 0,
          valorJuros: 0,
          totalComJuros: 0,
          saldoFatura: 0,
          statusFatura: "aberta",
          saldoPendente: 0,
          parcelasPendentes: 0,
          categorias: [],
        });
      }

      const grupo = agrupado.get(key);
      if (!grupo) continue;

      const parcelasRestantes = calcularParcelasRestantes(divida);

      grupo.dividas.push(divida);
      grupo.parcelasPendentes += parcelasRestantes;
      grupo.saldoPendente += parcelasRestantes * divida.valor_parcela;

      if (temParcelaNoMes(divida, mesAtual)) {
        const categoria = normalizeCategoria(divida.categoria);
        const resumoCategoria = grupo.categorias.find(
          (item) => item.nome === categoria
        );
        if (resumoCategoria) {
          resumoCategoria.total += divida.valor_parcela;
          resumoCategoria.quantidade += 1;
        } else {
          grupo.categorias.push({
            nome: categoria,
            total: divida.valor_parcela,
            quantidade: 1,
          });
        }
        grupo.totalMes += divida.valor_parcela;
      }

      if (temParcelaNoMes(divida, proximoMes)) {
        grupo.totalProximoMes += divida.valor_parcela;
      }
    }

    for (const grupo of agrupado.values()) {
      const pagamento = grupo.cartaoId
        ? faturasPorCartaoMes.get(`${grupo.cartaoId}:${mesAtualReferencia}`) ??
          null
        : null;
      grupo.faturaPagamento = pagamento;
      grupo.valorPagoFatura = pagamento?.valor_pago ?? 0;
      grupo.jurosPercentual = pagamento?.juros_percentual ?? 0;
      grupo.valorJuros = grupo.totalMes * (grupo.jurosPercentual / 100);
      grupo.totalComJuros = grupo.totalMes + grupo.valorJuros;
      grupo.saldoFatura = Math.max(
        grupo.totalComJuros - grupo.valorPagoFatura,
        0
      );
      grupo.statusFatura = getFaturaStatus(
        grupo.totalComJuros,
        grupo.valorPagoFatura
      );
      grupo.categorias.sort((a, b) => b.total - a.total);
    }

    return Array.from(agrupado.values()).sort((a, b) => {
      if (b.totalMes !== a.totalMes) return b.totalMes - a.totalMes;
      return a.label.localeCompare(b.label);
    });
  }, [cartoesPorId, dividasPendentes, faturasPorCartaoMes, mesAtualReferencia]);

  const porCartaoAtivo = useMemo(
    () => porCartao.filter((grupo) => grupo.ativo),
    [porCartao]
  );

  const porCartaoInativo = useMemo(
    () => porCartao.filter((grupo) => !grupo.ativo),
    [porCartao]
  );

  const resumo = useMemo(() => {
    const totalParcelas = dividas.reduce(
      (sum, divida) => sum + Math.max(divida.total_parcelas, 0),
      0
    );
    const totalParcelasPagas = dividas.reduce(
      (sum, divida) => sum + calcularParcelasLancadas(divida),
      0
    );
    const projecao = projetarMeses(dividasPendentes, 2);
    const totalMes = porCartao.reduce((sum, grupo) => sum + grupo.totalMes, 0);
    const valorPagoMes = porCartao.reduce(
      (sum, grupo) => sum + grupo.valorPagoFatura,
      0
    );
    const jurosMes = porCartao.reduce(
      (sum, grupo) => sum + grupo.valorJuros,
      0
    );
    const saldoFaturaMes = porCartao.reduce(
      (sum, grupo) => sum + grupo.saldoFatura,
      0
    );
    const limiteTotal = cartoesComInstituicao
      .filter((cartao) => cartao.ativo)
      .reduce((sum, cartao) => sum + (cartao.limite ?? 0), 0);
    const saldoPendente = dividasPendentes.reduce((sum, divida) => {
      const parcelasRestantes = calcularParcelasRestantes(divida);
      return sum + parcelasRestantes * divida.valor_parcela;
    }, 0);
    const totalPago = valorPagoMes;
    const totalComJurosMes = totalMes + jurosMes;
    return {
      totalMes,
      totalProximoMes: projecao[1]?.total ?? 0,
      limiteTotal,
      valorPagoMes,
      saldoFaturaMes,
      jurosMes,
      usoLimiteGeral: limiteTotal > 0 ? totalMes / limiteTotal : 0,
      saldoPendente,
      totalPago,
      totalDividas: dividas.length,
      totalPendentes: dividasPendentes.length,
      totalParcelas,
      totalParcelasPagas,
      progressoGeral:
        totalComJurosMes > 0 ? valorPagoMes / totalComJurosMes : 0,
    };
  }, [cartoesComInstituicao, dividas, dividasPendentes, porCartao]);

  const projecaoMeses = useMemo(
    () => projetarMeses(dividasPendentes, 6),
    [dividasPendentes]
  );

  const isOperacaoEmAndamento = useCallback(
    (id: Divida["id"]) => pendingIds.has(id),
    [pendingIds]
  );

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo(
    () => ({
      dividas,
      dividasPendentes,
      faturas,
      loading,
      refreshing,
      error,
      pendingIds,
      resumo,
      projecaoMeses,
      totalMes: resumo.totalMes,
      mesAtualReferencia,
      porCartao,
      porCartaoAtivo,
      porCartaoInativo,
      refresh,
      addDivida,
      updateDivida,
      deleteDivida,
      pagarFatura,
      isOperacaoEmAndamento,
    }),
    [
      addDivida,
      deleteDivida,
      dividas,
      dividasPendentes,
      faturas,
      error,
      isOperacaoEmAndamento,
      loading,
      mesAtualReferencia,
      pagarFatura,
      pendingIds,
      porCartao,
      porCartaoAtivo,
      porCartaoInativo,
      projecaoMeses,
      refresh,
      refreshing,
      resumo,
      updateDivida,
    ]
  );

  return (
    <DividasContext.Provider value={value}>{children}</DividasContext.Provider>
  );
}

export function useDividas() {
  const context = useContext(DividasContext);

  if (!context) {
    throw new Error("useDividas precisa ser usado dentro de DividasProvider.");
  }

  return context;
}
