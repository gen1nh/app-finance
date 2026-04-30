import type { Database } from "@/src/services/supabase/database.types";
import type { CartaoComInstituicao } from "@/src/features/cartoes/types";

export type Divida = Database["public"]["Tables"]["dividas"]["Row"];
export type DividaInsert = Database["public"]["Tables"]["dividas"]["Insert"];
export type DividaUpdate = Database["public"]["Tables"]["dividas"]["Update"];
export type Fatura = Database["public"]["Tables"]["faturas"]["Row"];
export type FaturaInsert = Database["public"]["Tables"]["faturas"]["Insert"];
export type FaturaUpdate = Database["public"]["Tables"]["faturas"]["Update"];

export type StatusFatura = "aberta" | "parcial" | "paga";

export type CategoriaResumo = {
  nome: string;
  total: number;
  quantidade: number;
};

export type DividasPorCartao = {
  key: string;
  cartaoId: string | null;
  cartao: CartaoComInstituicao | null;
  nomeCartao: string;
  nomeInstituicao: string;
  label: string;
  ativo: boolean;
  dividas: Divida[];
  limite: number;
  totalMes: number;
  totalProximoMes: number;
  faturaPagamento: Fatura | null;
  valorPagoFatura: number;
  jurosPercentual: number;
  valorJuros: number;
  totalComJuros: number;
  saldoFatura: number;
  statusFatura: StatusFatura;
  saldoPendente: number;
  parcelasPendentes: number;
  categorias: CategoriaResumo[];
};

export type ResumoDividas = {
  totalMes: number;
  totalProximoMes: number;
  limiteTotal: number;
  valorPagoMes: number;
  saldoFaturaMes: number;
  jurosMes: number;
  usoLimiteGeral: number;
  saldoPendente: number;
  totalPago: number;
  totalDividas: number;
  totalPendentes: number;
  totalParcelas: number;
  totalParcelasPagas: number;
  progressoGeral: number;
};

export type FaturaPagamentoInput = {
  cartaoId: string;
  mesReferencia: string;
  valorPago: number;
  jurosPercentual: number;
  observacao?: string | null;
};

export type OperationResult = {
  error: Error | null;
};
