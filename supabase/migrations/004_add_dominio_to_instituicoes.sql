-- Garante os campos de identidade visual usados pelo app atual.
-- Seguro para rodar mesmo se as colunas ja existirem.

alter table public.instituicoes
  add column if not exists dominio text;

alter table public.instituicoes
  add column if not exists logo_url text;

alter table public.cartoes
  add column if not exists bandeira text;

alter table public.cartoes
  add column if not exists ultimos_digitos text;

create index if not exists instituicoes_user_dominio_idx
  on public.instituicoes(user_id, dominio);
