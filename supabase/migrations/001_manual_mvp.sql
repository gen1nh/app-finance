-- MVP manual atual do app.
-- Este script limpa as tabelas antigas/parciais deste projeto e recria
-- somente o que o app usa hoje: instituicoes, cartoes, dividas e faturas.
--
-- Atencao: ao rodar este arquivo, os dados dessas tabelas serao apagados.

create extension if not exists pgcrypto with schema extensions;

drop table if exists public.importacoes_pdf cascade;
drop table if exists public.faturas cascade;
drop table if exists public.parcelas cascade;
drop table if exists public.compras cascade;
drop table if exists public.dividas cascade;
drop table if exists public.cartoes cascade;
drop table if exists public.instituicoes cascade;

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

create table public.instituicoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nome text not null,
  tipo text not null default 'banco' check (tipo in ('banco', 'carteira', 'outro')),
  cor_hex text not null default '#0F766E',
  dominio text,
  logo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, nome)
);

create table public.cartoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  instituicao_id uuid not null references public.instituicoes(id) on delete cascade,
  nome text not null,
  bandeira text,
  ultimos_digitos text,
  limite numeric(14, 2),
  dia_fechamento integer check (dia_fechamento between 1 and 31),
  dia_vencimento integer not null check (dia_vencimento between 1 and 31),
  ativo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.dividas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  cartao_id uuid references public.cartoes(id) on delete set null,
  banco text not null,
  descricao text not null,
  categoria text not null default 'Outros',
  valor_total numeric(14, 2) not null check (valor_total > 0),
  parcelas_pagas integer not null default 0 check (parcelas_pagas >= 0),
  total_parcelas integer not null check (total_parcelas > 0),
  valor_parcela numeric(14, 2) not null check (valor_parcela > 0),
  data_compra date,
  data_vencimento date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (parcelas_pagas <= total_parcelas)
);

create table public.faturas (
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

create index instituicoes_user_id_idx on public.instituicoes(user_id);
create index instituicoes_user_dominio_idx on public.instituicoes(user_id, dominio);
create index cartoes_user_id_idx on public.cartoes(user_id);
create index cartoes_instituicao_id_idx on public.cartoes(instituicao_id);
create index dividas_user_id_idx on public.dividas(user_id);
create index dividas_cartao_id_idx on public.dividas(cartao_id);
create index dividas_user_banco_idx on public.dividas(user_id, banco);
create index dividas_user_categoria_idx on public.dividas(user_id, categoria);
create index dividas_user_data_compra_idx on public.dividas(user_id, data_compra);
create index faturas_user_mes_idx on public.faturas(user_id, mes_referencia);
create index faturas_cartao_mes_idx on public.faturas(cartao_id, mes_referencia);

create trigger set_updated_at_on_instituicoes
before update on public.instituicoes
for each row execute function public.set_updated_at();

create trigger set_updated_at_on_cartoes
before update on public.cartoes
for each row execute function public.set_updated_at();

create trigger set_updated_at_on_dividas
before update on public.dividas
for each row execute function public.set_updated_at();

create trigger set_updated_at_on_faturas
before update on public.faturas
for each row execute function public.set_updated_at();

alter table public.instituicoes enable row level security;
alter table public.cartoes enable row level security;
alter table public.dividas enable row level security;
alter table public.faturas enable row level security;

create policy "instituicoes_select_own"
on public.instituicoes for select
using (auth.uid() = user_id);

create policy "instituicoes_insert_own"
on public.instituicoes for insert
with check (auth.uid() = user_id);

create policy "instituicoes_update_own"
on public.instituicoes for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "instituicoes_delete_own"
on public.instituicoes for delete
using (auth.uid() = user_id);

create policy "cartoes_select_own"
on public.cartoes for select
using (auth.uid() = user_id);

create policy "cartoes_insert_own"
on public.cartoes for insert
with check (
  auth.uid() = user_id
  and exists (
    select 1
    from public.instituicoes
    where instituicoes.id = cartoes.instituicao_id
      and instituicoes.user_id = auth.uid()
  )
);

create policy "cartoes_update_own"
on public.cartoes for update
using (auth.uid() = user_id)
with check (
  auth.uid() = user_id
  and exists (
    select 1
    from public.instituicoes
    where instituicoes.id = cartoes.instituicao_id
      and instituicoes.user_id = auth.uid()
  )
);

create policy "cartoes_delete_own"
on public.cartoes for delete
using (auth.uid() = user_id);

create policy "dividas_select_own"
on public.dividas for select
using (auth.uid() = user_id);

create policy "dividas_insert_own"
on public.dividas for insert
with check (
  auth.uid() = user_id
  and (
    cartao_id is null
    or exists (
      select 1
      from public.cartoes
      where cartoes.id = dividas.cartao_id
        and cartoes.user_id = auth.uid()
    )
  )
);

create policy "dividas_update_own"
on public.dividas for update
using (auth.uid() = user_id)
with check (
  auth.uid() = user_id
  and (
    cartao_id is null
    or exists (
      select 1
      from public.cartoes
      where cartoes.id = dividas.cartao_id
        and cartoes.user_id = auth.uid()
    )
  )
);

create policy "dividas_delete_own"
on public.dividas for delete
using (auth.uid() = user_id);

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
