import { getOrCreateUserId } from "@/src/services/supabase/auth";
import { supabase } from "@/src/services/supabase/client";

import type {
  Cartao,
  CartaoInput,
  CartaoUpdate,
  InstituicaoInput,
} from "../types";
import { resolveInstituicaoVisual } from "../utils/visualIdentity";

function nowIso() {
  return new Date().toISOString();
}

function cleanOptionalText(value?: string | null) {
  const cleaned = value?.trim();
  return cleaned ? cleaned : null;
}

export async function listarInstituicoes() {
  const userId = await getOrCreateUserId();

  const { data, error } = await supabase
    .from("instituicoes")
    .select("*")
    .eq("user_id", userId)
    .order("nome", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function listarCartoes() {
  const userId = await getOrCreateUserId();

  const { data, error } = await supabase
    .from("cartoes")
    .select("*")
    .eq("user_id", userId)
    .order("ativo", { ascending: false })
    .order("nome", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function criarInstituicao(instituicao: InstituicaoInput) {
  const userId = await getOrCreateUserId();
  const visual = resolveInstituicaoVisual(instituicao.nome);

  const { data, error } = await supabase
    .from("instituicoes")
    .insert({
      user_id: userId,
      nome: instituicao.nome.trim(),
      tipo: instituicao.tipo ?? "banco",
      cor_hex: instituicao.cor_hex ?? "#0F766E",
      dominio: visual.dominio ?? undefined,
      logo_url: visual.logo_url ?? undefined,
    })
    .select("*")
    .single();

  if (error) throw error;
  return data;
}

export async function criarCartao(cartao: CartaoInput) {
  const userId = await getOrCreateUserId();

  const { data, error } = await supabase
    .from("cartoes")
    .insert({
      user_id: userId,
      instituicao_id: cartao.instituicao_id,
      nome: cartao.nome.trim(),
      dia_vencimento: cartao.dia_vencimento,
      dia_fechamento: cartao.dia_fechamento ?? null,
      limite: cartao.limite ?? null,
      bandeira: cleanOptionalText(cartao.bandeira) ?? undefined,
      ultimos_digitos: cleanOptionalText(cartao.ultimos_digitos) ?? undefined,
      ativo: cartao.ativo ?? true,
    })
    .select("*")
    .single();

  if (error) throw error;
  return data;
}

export async function atualizarCartao(id: Cartao["id"], updates: CartaoUpdate) {
  const userId = await getOrCreateUserId();

  const { error } = await supabase
    .from("cartoes")
    .update({ ...updates, updated_at: nowIso() })
    .eq("id", id)
    .eq("user_id", userId);

  if (error) throw error;
}

export async function alternarCartaoAtivo(cartao: Cartao) {
  return atualizarCartao(cartao.id, { ativo: !cartao.ativo });
}
