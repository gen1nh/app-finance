import { getOrCreateUserId } from "@/src/services/supabase/auth";
import { supabase } from "@/src/services/supabase/client";

import type {
  Cartao,
  CartaoInput,
  CartaoUpdate,
  InstituicaoInput,
} from "../types";
import { resolveInstituicaoVisual } from "../utils/visualIdentity";

const INSTITUICOES_PADRAO: InstituicaoInput[] = [
  { nome: "Nubank", cor_hex: "#7C3AED" },
  { nome: "Itau", cor_hex: "#D97706" },
  { nome: "Inter", cor_hex: "#F97316" },
  { nome: "Bradesco", cor_hex: "#B91C1C" },
  { nome: "Santander", cor_hex: "#DC2626" },
  { nome: "Banco do Brasil", cor_hex: "#2563EB" },
  { nome: "Caixa", cor_hex: "#0EA5E9" },
  { nome: "C6 Bank", cor_hex: "#27272A" },
  { nome: "BTG Pactual", cor_hex: "#111827" },
  { nome: "Mercado Pago", cor_hex: "#0EA5E9" },
  { nome: "PicPay", cor_hex: "#16A34A" },
  { nome: "Porto Bank", cor_hex: "#2563EB" },
];

function nowIso() {
  return new Date().toISOString();
}

function cleanOptionalText(value?: string | null) {
  const cleaned = value?.trim();
  return cleaned ? cleaned : null;
}

function normalizeName(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function buildInstituicaoPayload(userId: string, instituicao: InstituicaoInput) {
  const visual = resolveInstituicaoVisual(instituicao.nome);

  return {
    user_id: userId,
    nome: instituicao.nome.trim(),
    tipo: instituicao.tipo ?? "banco",
    cor_hex: instituicao.cor_hex ?? "#0F766E",
    dominio: instituicao.dominio ?? visual.dominio ?? undefined,
    logo_url: instituicao.logo_url ?? visual.logo_url ?? undefined,
  };
}

export async function listarInstituicoes() {
  const userId = await getOrCreateUserId();

  const { data, error } = await supabase
    .from("instituicoes")
    .select("*")
    .eq("user_id", userId)
    .order("nome", { ascending: true });

  if (error) throw error;
  const existingNames = new Set((data ?? []).map((item) => normalizeName(item.nome)));
  const missingInstituicoes = INSTITUICOES_PADRAO.filter(
    (instituicao) => !existingNames.has(normalizeName(instituicao.nome))
  );

  if (missingInstituicoes.length === 0) return data ?? [];

  const { error: seedError } = await supabase
    .from("instituicoes")
    .insert(
      missingInstituicoes.map((instituicao) =>
        buildInstituicaoPayload(userId, instituicao)
      )
    )
    .select("id");

  if (seedError) throw seedError;

  const { data: refreshedData, error: refreshError } = await supabase
    .from("instituicoes")
    .select("*")
    .eq("user_id", userId)
    .order("nome", { ascending: true });

  if (refreshError) throw refreshError;
  return refreshedData ?? [];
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

  const { data, error } = await supabase
    .from("instituicoes")
    .insert(buildInstituicaoPayload(userId, instituicao))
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
