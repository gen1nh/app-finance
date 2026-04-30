-- Evolucao do MVP: pagamento por fatura mensal e categorias nas compras.
-- Seguro para rodar sobre o banco atual.

create extension if not exists pgcrypto with schema extensions;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- =========================
-- DIVIDAS: adicionar categoria
-- =========================
alter table public.dividas
  add column if not exists categoria text not null default 'Outros';

create index if not exists dividas_user_categoria_idx
  on public.dividas(user_id, categoria);

-- =========================
-- FATURAS: tabela
-- =========================
create table if not exists public.faturas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  cartao_id uuid not null references public.cartoes(id) on delete cascade,
  mes_referencia date not null,
  valor_pago numeric(14, 2) not null default 0 check (valor_pago >= 0),
  juros_percentual numeric(7, 4) not null default 0 check (juros_percentual >= 0),
  observacao text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, cartao_id, mes_referencia)
);

create index if not exists faturas_user_mes_idx
  on public.faturas(user_id, mes_referencia);

create index if not exists faturas_cartao_mes_idx
  on public.faturas(cartao_id, mes_referencia);

-- =========================
-- TRIGGER updated_at
-- =========================
drop trigger if exists set_updated_at_on_faturas on public.faturas;

create trigger set_updated_at_on_faturas
before update on public.faturas
for each row execute function public.set_updated_at();

-- =========================
-- RLS
-- =========================
alter table public.faturas enable row level security;

-- =========================
-- POLICIES (corrigido)
-- =========================
drop policy if exists "faturas_select_own" on public.faturas;
drop policy if exists "faturas_insert_own" on public.faturas;
drop policy if exists "faturas_update_own" on public.faturas;
drop policy if exists "faturas_delete_own" on public.faturas;

create policy "faturas_select_own"
on public.faturas for select
using (auth.uid() = user_id);

create policy "faturas_insert_own"
on public.faturas for insert
with check (
  auth.uid() = user_id
  and exists (
    select 1
    from public.cartoes
    where cartoes.id = faturas.cartao_id
      and cartoes.user_id = auth.uid()
  )
);

create policy "faturas_update_own"
on public.faturas for update
using (auth.uid() = user_id)
with check (
  auth.uid() = user_id
  and exists (
    select 1
    from public.cartoes
    where cartoes.id = faturas.cartao_id
      and cartoes.user_id = auth.uid()
  )
);

create policy "faturas_delete_own"
on public.faturas for delete
using (auth.uid() = user_id);
