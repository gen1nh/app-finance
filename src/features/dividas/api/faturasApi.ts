import { getOrCreateUserId } from "@/src/services/supabase/auth";
import { supabase } from "@/src/services/supabase/client";

import type { FaturaPagamentoInput } from "../types";

function toMoney(value: number) {
  return Math.max(Number.isFinite(value) ? value : 0, 0);
}

export async function listarFaturas() {
  const userId = await getOrCreateUserId();

  const { data, error } = await supabase
    .from("faturas")
    .select("*")
    .eq("user_id", userId)
    .order("mes_referencia", { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function salvarPagamentoFatura(input: FaturaPagamentoInput) {
  const userId = await getOrCreateUserId();

  const { error } = await supabase.from("faturas").upsert(
    {
      user_id: userId,
      cartao_id: input.cartaoId,
      mes_referencia: input.mesReferencia,
      valor_pago: toMoney(input.valorPago),
      juros_percentual: toMoney(input.jurosPercentual),
      observacao: input.observacao?.trim() || null,
    },
    { onConflict: "user_id,cartao_id,mes_referencia" }
  );

  if (error) throw error;
}
