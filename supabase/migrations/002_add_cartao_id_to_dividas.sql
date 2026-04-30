-- Rode este arquivo se voce ja aplicou a 001_manual_mvp.sql antes
-- da tela "Nova compra" passar a escolher um cartao cadastrado.

alter table public.dividas
  add column if not exists cartao_id uuid references public.cartoes(id) on delete set null;

create index if not exists dividas_cartao_id_idx on public.dividas(cartao_id);

drop policy if exists "dividas_insert_own" on public.dividas;
drop policy if exists "dividas_update_own" on public.dividas;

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
