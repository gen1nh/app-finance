export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type InstituicaoTipo = "banco" | "carteira" | "outro";
export type ImportacaoArquivoTipo = "pdf" | "imagem" | "print" | "manual";
export type ImportacaoFaturaStatus =
  | "rascunho"
  | "processando"
  | "revisao"
  | "confirmada"
  | "erro"
  | "descartada";
export type ImportacaoItemStatus =
  | "pendente"
  | "selecionado"
  | "ignorado"
  | "confirmado"
  | "duplicado";

export type Database = {
  public: {
    Tables: {
      cartoes: {
        Row: {
          id: string;
          user_id: string;
          instituicao_id: string;
          nome: string;
          bandeira: string | null;
          ultimos_digitos: string | null;
          limite: number | null;
          dia_fechamento: number | null;
          dia_vencimento: number;
          ativo: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          instituicao_id: string;
          nome: string;
          bandeira?: string | null;
          ultimos_digitos?: string | null;
          limite?: number | null;
          dia_fechamento?: number | null;
          dia_vencimento: number;
          ativo?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          instituicao_id?: string;
          nome?: string;
          bandeira?: string | null;
          ultimos_digitos?: string | null;
          limite?: number | null;
          dia_fechamento?: number | null;
          dia_vencimento?: number;
          ativo?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      dividas: {
        Row: {
          id: string;
          user_id: string;
          cartao_id: string | null;
          banco: string;
          descricao: string;
          categoria: string;
          valor_total: number;
          parcelas_pagas: number;
          total_parcelas: number;
          valor_parcela: number;
          data_compra: string | null;
          data_vencimento: string | null;
          recorrente: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          cartao_id?: string | null;
          banco: string;
          descricao: string;
          categoria?: string;
          valor_total: number;
          parcelas_pagas?: number;
          total_parcelas: number;
          valor_parcela: number;
          data_compra?: string | null;
          data_vencimento?: string | null;
          recorrente?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          cartao_id?: string | null;
          banco?: string;
          descricao?: string;
          categoria?: string;
          valor_total?: number;
          parcelas_pagas?: number;
          total_parcelas?: number;
          valor_parcela?: number;
          data_compra?: string | null;
          data_vencimento?: string | null;
          recorrente?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      faturas: {
        Row: {
          id: string;
          user_id: string;
          cartao_id: string;
          mes_referencia: string;
          valor_pago: number;
          juros_percentual: number;
          observacao: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          cartao_id: string;
          mes_referencia: string;
          valor_pago?: number;
          juros_percentual?: number;
          observacao?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          cartao_id?: string;
          mes_referencia?: string;
          valor_pago?: number;
          juros_percentual?: number;
          observacao?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      importacao_itens: {
        Row: {
          id: string;
          importacao_id: string;
          user_id: string;
          cartao_id: string | null;
          divida_id: string | null;
          status: ImportacaoItemStatus;
          descricao: string;
          data_compra: string | null;
          valor: number;
          total_parcelas: number;
          parcela_atual: number | null;
          categoria: string;
          confianca: number | null;
          raw_item: Json | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          importacao_id: string;
          user_id: string;
          cartao_id?: string | null;
          divida_id?: string | null;
          status?: ImportacaoItemStatus;
          descricao: string;
          data_compra?: string | null;
          valor: number;
          total_parcelas?: number;
          parcela_atual?: number | null;
          categoria?: string;
          confianca?: number | null;
          raw_item?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          importacao_id?: string;
          user_id?: string;
          cartao_id?: string | null;
          divida_id?: string | null;
          status?: ImportacaoItemStatus;
          descricao?: string;
          data_compra?: string | null;
          valor?: number;
          total_parcelas?: number;
          parcela_atual?: number | null;
          categoria?: string;
          confianca?: number | null;
          raw_item?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      importacoes_fatura: {
        Row: {
          id: string;
          user_id: string;
          cartao_id: string | null;
          status: ImportacaoFaturaStatus;
          tipo_arquivo: ImportacaoArquivoTipo;
          storage_path: string | null;
          nome_arquivo: string | null;
          mime_type: string | null;
          mes_referencia: string | null;
          vencimento_detectado: string | null;
          total_detectado: number | null;
          raw_result: Json | null;
          erro: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          cartao_id?: string | null;
          status?: ImportacaoFaturaStatus;
          tipo_arquivo?: ImportacaoArquivoTipo;
          storage_path?: string | null;
          nome_arquivo?: string | null;
          mime_type?: string | null;
          mes_referencia?: string | null;
          vencimento_detectado?: string | null;
          total_detectado?: number | null;
          raw_result?: Json | null;
          erro?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          cartao_id?: string | null;
          status?: ImportacaoFaturaStatus;
          tipo_arquivo?: ImportacaoArquivoTipo;
          storage_path?: string | null;
          nome_arquivo?: string | null;
          mime_type?: string | null;
          mes_referencia?: string | null;
          vencimento_detectado?: string | null;
          total_detectado?: number | null;
          raw_result?: Json | null;
          erro?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      instituicoes: {
        Row: {
          id: string;
          user_id: string;
          nome: string;
          tipo: InstituicaoTipo;
          cor_hex: string;
          dominio: string | null;
          logo_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          nome: string;
          tipo?: InstituicaoTipo;
          cor_hex?: string;
          dominio?: string | null;
          logo_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          nome?: string;
          tipo?: InstituicaoTipo;
          cor_hex?: string;
          dominio?: string | null;
          logo_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
