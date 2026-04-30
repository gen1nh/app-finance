import type { Database, InstituicaoTipo } from "@/src/services/supabase/database.types";
import type { CartaoBandeira } from "./utils/visualIdentity";

export type Instituicao = Database["public"]["Tables"]["instituicoes"]["Row"];
export type Cartao = Database["public"]["Tables"]["cartoes"]["Row"];
export type CartaoUpdate = Database["public"]["Tables"]["cartoes"]["Update"];

export type InstituicaoInput = {
  nome: string;
  tipo?: InstituicaoTipo;
  cor_hex?: string;
  dominio?: string | null;
  logo_url?: string | null;
};

export type CartaoInput = {
  instituicao_id: string;
  nome: string;
  dia_vencimento: number;
  dia_fechamento?: number | null;
  limite?: number | null;
  bandeira?: CartaoBandeira | null;
  ultimos_digitos?: string | null;
  ativo?: boolean;
};

export type CartaoComInstituicao = Cartao & {
  instituicao: Instituicao | null;
};

export type OperationResult<T = void> = {
  data?: T;
  error: Error | null;
};
