-- Permite registrar despesas recorrentes (assinaturas)

alter table public.dividas
  add column if not exists recorrente boolean not null default false;

create index if not exists dividas_user_recorrente_idx
  on public.dividas(user_id, recorrente);
