-- Guarda a data real da compra para calcular a primeira fatura automaticamente.
-- Seguro para rodar sobre o banco atual.

alter table public.dividas
  add column if not exists data_compra date;

update public.dividas
set data_compra = coalesce(data_compra, data_vencimento, created_at::date)
where data_compra is null;

create index if not exists dividas_user_data_compra_idx
  on public.dividas(user_id, data_compra);
