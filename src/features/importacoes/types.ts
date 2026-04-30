import type { Database } from "@/src/services/supabase/database.types";

export type ImportacaoFatura =
  Database["public"]["Tables"]["importacoes_fatura"]["Row"];
export type ImportacaoFaturaInsert =
  Database["public"]["Tables"]["importacoes_fatura"]["Insert"];
export type ImportacaoFaturaUpdate =
  Database["public"]["Tables"]["importacoes_fatura"]["Update"];
export type ImportacaoItem =
  Database["public"]["Tables"]["importacao_itens"]["Row"];
export type ImportacaoItemInsert =
  Database["public"]["Tables"]["importacao_itens"]["Insert"];
export type ImportacaoItemUpdate =
  Database["public"]["Tables"]["importacao_itens"]["Update"];

export type ArquivoFaturaInput = {
  tipo: ImportacaoFatura["tipo_arquivo"];
  nome?: string | null;
  mimeType?: string | null;
  storagePath?: string | null;
};

export type ItemDetectado = {
  clientId: string;
  descricao: string;
  dataCompra: string | null;
  valor: number;
  totalParcelas: number;
  parcelaAtual: number | null;
  categoria: string;
  confianca: number;
  selecionado: boolean;
};

export type ResultadoLeituraFatura = {
  nomeArquivo: string;
  tipoArquivo: ImportacaoFatura["tipo_arquivo"];
  mesReferencia: string | null;
  vencimentoDetectado: string | null;
  totalDetectado: number;
  itens: ItemDetectado[];
};
