-- Campos visuais para o MVP manual:
-- - dominio/logo_url na instituicao, para exibir logo ou fallback por favicon.
-- - bandeira/ultimos_digitos no cartao, caso a base tenha sido criada antes.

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
