-- =============================================================================
-- Role v3.0 (Fase 1) — Racha-Conta Simplificado + Chave Pix
-- Seguro para executar múltiplas vezes no SQL Editor do Supabase.
-- =============================================================================

-- 1. Chave Pix opcional em profiles
alter table public.profiles
  add column if not exists pix_key text;

-- 2. Despesas do evento (valores em centavos)
create table if not exists public.event_expenses (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  paid_by uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  amount_cents int not null check (amount_cents > 0),
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- 3. Divisão de cada despesa por participante
create table if not exists public.event_expense_splits (
  id uuid primary key default gen_random_uuid(),
  expense_id uuid not null references public.event_expenses (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  share_cents int not null check (share_cents >= 0),
  settled boolean not null default false,
  settled_at timestamptz,
  unique (expense_id, user_id)
);

-- 4. Índices
create index if not exists idx_event_expenses_event_id
  on public.event_expenses (event_id);

create index if not exists idx_event_expense_splits_expense_user
  on public.event_expense_splits (expense_id, user_id);

-- 5. Privilégios (GRANT) + RLS para usuários autenticados
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to authenticated, service_role;
grant all on all sequences in schema public to authenticated, service_role;

alter table public.event_expenses enable row level security;
alter table public.event_expense_splits enable row level security;

drop policy if exists "event_expenses_select_authenticated" on public.event_expenses;
drop policy if exists "event_expenses_insert_authenticated" on public.event_expenses;
drop policy if exists "event_expenses_update_authenticated" on public.event_expenses;
drop policy if exists "event_expenses_delete_authenticated" on public.event_expenses;

create policy "event_expenses_select_authenticated"
  on public.event_expenses for select to authenticated
  using (auth.uid() is not null);

create policy "event_expenses_insert_authenticated"
  on public.event_expenses for insert to authenticated
  with check (auth.uid() is not null);

create policy "event_expenses_update_authenticated"
  on public.event_expenses for update to authenticated
  using (auth.uid() is not null)
  with check (auth.uid() is not null);

create policy "event_expenses_delete_authenticated"
  on public.event_expenses for delete to authenticated
  using (auth.uid() is not null);

drop policy if exists "event_expense_splits_select_authenticated" on public.event_expense_splits;
drop policy if exists "event_expense_splits_insert_authenticated" on public.event_expense_splits;
drop policy if exists "event_expense_splits_update_authenticated" on public.event_expense_splits;
drop policy if exists "event_expense_splits_delete_authenticated" on public.event_expense_splits;

create policy "event_expense_splits_select_authenticated"
  on public.event_expense_splits for select to authenticated
  using (auth.uid() is not null);

create policy "event_expense_splits_insert_authenticated"
  on public.event_expense_splits for insert to authenticated
  with check (auth.uid() is not null);

create policy "event_expense_splits_update_authenticated"
  on public.event_expense_splits for update to authenticated
  using (auth.uid() is not null)
  with check (auth.uid() is not null);

create policy "event_expense_splits_delete_authenticated"
  on public.event_expense_splits for delete to authenticated
  using (auth.uid() is not null);
