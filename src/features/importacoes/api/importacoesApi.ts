import { normalizeCategoria } from "@/src/features/dividas/domain/categories";
import { getOrCreateUserId } from "@/src/services/supabase/auth";
import { supabase } from "@/src/services/supabase/client";
import type { Json } from "@/src/services/supabase/database.types";

import type {
  ArquivoFaturaInput,
  ImportacaoFatura,
  ImportacaoFaturaUpdate,
  ImportacaoItem,
  ImportacaoItemInsert,
  ImportacaoItemUpdate,
  ResultadoLeituraFatura,
} from "../types";

export async function listarImportacoesFatura() {
  const userId = await getOrCreateUserId();

  const { data, error } = await supabase
    .from("importacoes_fatura")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function listarItensImportacao(importacaoId: ImportacaoFatura["id"]) {
  const userId = await getOrCreateUserId();

  const { data, error } = await supabase
    .from("importacao_itens")
    .select("*")
    .eq("user_id", userId)
    .eq("importacao_id", importacaoId)
    .order("data_compra", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function criarImportacaoRascunho(
  arquivo: ArquivoFaturaInput,
  cartaoId?: string | null
) {
  const userId = await getOrCreateUserId();

  const { data, error } = await supabase
    .from("importacoes_fatura")
    .insert({
      user_id: userId,
      cartao_id: cartaoId ?? null,
      status: "rascunho",
      tipo_arquivo: arquivo.tipo,
      storage_path: arquivo.storagePath ?? null,
      nome_arquivo: arquivo.nome ?? null,
      mime_type: arquivo.mimeType ?? null,
    })
    .select("*")
    .single();

  if (error) throw error;
  return data;
}

export async function registrarResultadoImportacao(
  importacaoId: ImportacaoFatura["id"],
  resultado: ResultadoLeituraFatura,
  cartaoId?: string | null
) {
  const userId = await getOrCreateUserId();

  const { error: updateError } = await supabase
    .from("importacoes_fatura")
    .update({
      cartao_id: cartaoId ?? null,
      status: "revisao",
      mes_referencia: resultado.mesReferencia,
      vencimento_detectado: resultado.vencimentoDetectado,
      total_detectado: resultado.totalDetectado,
      raw_result: resultado as unknown as Json,
    })
    .eq("id", importacaoId)
    .eq("user_id", userId);

  if (updateError) throw updateError;

  const itens: ImportacaoItemInsert[] = resultado.itens.map((item) => ({
    importacao_id: importacaoId,
    user_id: userId,
    cartao_id: cartaoId ?? null,
    status: item.selecionado ? "selecionado" : "pendente",
    descricao: item.descricao.trim(),
    data_compra: item.dataCompra,
    valor: item.valor,
    total_parcelas: item.totalParcelas,
    parcela_atual: item.parcelaAtual,
    categoria: normalizeCategoria(item.categoria),
    confianca: item.confianca,
    raw_item: item as unknown as Json,
  }));

  const { data, error } = await supabase
    .from("importacao_itens")
    .insert(itens)
    .select("*");

  if (error) throw error;
  return data ?? [];
}

export async function atualizarImportacaoFatura(
  id: ImportacaoFatura["id"],
  updates: ImportacaoFaturaUpdate
) {
  const userId = await getOrCreateUserId();

  const { error } = await supabase
    .from("importacoes_fatura")
    .update(updates)
    .eq("id", id)
    .eq("user_id", userId);

  if (error) throw error;
}

export async function atualizarItemImportacao(
  id: ImportacaoItem["id"],
  updates: ImportacaoItemUpdate
) {
  const userId = await getOrCreateUserId();

  const { error } = await supabase
    .from("importacao_itens")
    .update(
      updates.categoria
        ? { ...updates, categoria: normalizeCategoria(updates.categoria) }
        : updates
    )
    .eq("id", id)
    .eq("user_id", userId);

  if (error) throw error;
}
