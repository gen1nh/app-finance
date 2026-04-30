import { supabase } from "@/src/services/supabase/client";
import { getOrCreateUserId } from "@/src/services/supabase/auth";

import type { Divida, DividaInsert, DividaUpdate } from "../types";
import { normalizeCategoria } from "../domain/categories";

function nowIso() {
  return new Date().toISOString();
}

export async function listarDividas() {
  const userId = await getOrCreateUserId();

  const { data, error } = await supabase
    .from("dividas")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function criarDivida(divida: DividaInsert) {
  const userId = await getOrCreateUserId();

  const { error } = await supabase.from("dividas").insert({
    ...divida,
    user_id: userId,
    banco: divida.banco.trim(),
    descricao: divida.descricao.trim(),
    categoria: normalizeCategoria(divida.categoria),
    parcelas_pagas: divida.parcelas_pagas ?? 0,
    data_compra: divida.data_compra ?? null,
    data_vencimento: divida.data_vencimento ?? null,
  });

  if (error) throw error;
}

export async function atualizarDivida(id: Divida["id"], updates: DividaUpdate) {
  const userId = await getOrCreateUserId();

  const { error } = await supabase
    .from("dividas")
    .update({
      ...updates,
      categoria:
        updates.categoria !== undefined
          ? normalizeCategoria(updates.categoria)
          : undefined,
      updated_at: nowIso(),
    })
    .eq("id", id)
    .eq("user_id", userId);

  if (error) throw error;
}

export async function excluirDivida(id: Divida["id"]) {
  const userId = await getOrCreateUserId();

  const { error } = await supabase
    .from("dividas")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);

  if (error) throw error;
}
