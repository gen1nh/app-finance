-- Estrutura para importar faturas por PDF, print ou imagem.
-- A importacao sempre passa por revisao antes de virar compra/fatura.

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

create table if not exists public.importacoes_fatura (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  cartao_id uuid references public.cartoes(id) on delete set null,
  status text not null default 'rascunho' check (
    status in ('rascunho', 'processando', 'revisao', 'confirmada', 'erro', 'descartada')
  ),
  tipo_arquivo text not null default 'manual' check (
    tipo_arquivo in ('pdf', 'imagem', 'print', 'manual')
  ),
  storage_path text,
  nome_arquivo text,
  mime_type text,
  mes_referencia date,
  vencimento_detectado date,
  total_detectado numeric(14, 2) check (total_detectado is null or total_detectado >= 0),
  raw_result jsonb,
  erro text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.importacao_itens (
  id uuid primary key default gen_random_uuid(),
  importacao_id uuid not null references public.importacoes_fatura(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  cartao_id uuid references public.cartoes(id) on delete set null,
  divida_id uuid references public.dividas(id) on delete set null,
  status text not null default 'pendente' check (
    status in ('pendente', 'selecionado', 'ignorado', 'confirmado', 'duplicado')
  ),
  descricao text not null,
  data_compra date,
  valor numeric(14, 2) not null check (valor > 0),
  total_parcelas integer not null default 1 check (total_parcelas > 0),
  parcela_atual integer check (parcela_atual is null or parcela_atual > 0),
  categoria text not null default 'Outros',
  confianca numeric(5, 4) check (confianca is null or (confianca >= 0 and confianca <= 1)),
  raw_item jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (parcela_atual is null or parcela_atual <= total_parcelas)
);

create index if not exists importacoes_fatura_user_status_idx
  on public.importacoes_fatura(user_id, status);

create index if not exists importacoes_fatura_user_mes_idx
  on public.importacoes_fatura(user_id, mes_referencia);

create index if not exists importacao_itens_importacao_idx
  on public.importacao_itens(importacao_id);

create index if not exists importacao_itens_user_status_idx
  on public.importacao_itens(user_id, status);

drop trigger if exists set_updated_at_on_importacoes_fatura
  on public.importacoes_fatura;

create trigger set_updated_at_on_importacoes_fatura
before update on public.importacoes_fatura
for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at_on_importacao_itens
  on public.importacao_itens;

create trigger set_updated_at_on_importacao_itens
before update on public.importacao_itens
for each row execute function public.set_updated_at();

alter table public.importacoes_fatura enable row level security;
alter table public.importacao_itens enable row level security;

drop policy if exists "importacoes_fatura_select_own" on public.importacoes_fatura;
drop policy if exists "importacoes_fatura_insert_own" on public.importacoes_fatura;
drop policy if exists "importacoes_fatura_update_own" on public.importacoes_fatura;
drop policy if exists "importacoes_fatura_delete_own" on public.importacoes_fatura;

create policy "importacoes_fatura_select_own"
on public.importacoes_fatura for select
using (auth.uid() = user_id);

create policy "importacoes_fatura_insert_own"
on public.importacoes_fatura for insert
with check (
  auth.uid() = user_id
  and (
    cartao_id is null
    or exists (
      select 1
      from public.cartoes
      where cartoes.id = importacoes_fatura.cartao_id
        and cartoes.user_id = auth.uid()
    )
  )
);

create policy "importacoes_fatura_update_own"
on public.importacoes_fatura for update
using (auth.uid() = user_id)
with check (
  auth.uid() = user_id
  and (
    cartao_id is null
    or exists (
      select 1
      from public.cartoes
      where cartoes.id = importacoes_fatura.cartao_id
        and cartoes.user_id = auth.uid()
    )
  )
);

create policy "importacoes_fatura_delete_own"
on public.importacoes_fatura for delete
using (auth.uid() = user_id);

drop policy if exists "importacao_itens_select_own" on public.importacao_itens;
drop policy if exists "importacao_itens_insert_own" on public.importacao_itens;
drop policy if exists "importacao_itens_update_own" on public.importacao_itens;
drop policy if exists "importacao_itens_delete_own" on public.importacao_itens;

create policy "importacao_itens_select_own"
on public.importacao_itens for select
using (auth.uid() = user_id);

create policy "importacao_itens_insert_own"
on public.importacao_itens for insert
with check (
  auth.uid() = user_id
  and exists (
    select 1
    from public.importacoes_fatura
    where importacoes_fatura.id = importacao_itens.importacao_id
      and importacoes_fatura.user_id = auth.uid()
  )
  and (
    cartao_id is null
    or exists (
      select 1
      from public.cartoes
      where cartoes.id = importacao_itens.cartao_id
        and cartoes.user_id = auth.uid()
    )
  )
);

create policy "importacao_itens_update_own"
on public.importacao_itens for update
using (auth.uid() = user_id)
with check (
  auth.uid() = user_id
  and exists (
    select 1
    from public.importacoes_fatura
    where importacoes_fatura.id = importacao_itens.importacao_id
      and importacoes_fatura.user_id = auth.uid()
  )
  and (
    cartao_id is null
    or exists (
      select 1
      from public.cartoes
      where cartoes.id = importacao_itens.cartao_id
        and cartoes.user_id = auth.uid()
    )
  )
);

create policy "importacao_itens_delete_own"
on public.importacao_itens for delete
using (auth.uid() = user_id);
