-- =============================================================================
-- Role v2.0 — Ajuste de Segurança RLS em push_subscriptions
-- Restringe SELECT, INSERT, UPDATE e DELETE ao próprio dono (auth.uid() = user_id).
-- O disparo de notificações usa service_role (ignora RLS).
-- =============================================================================

alter table public.push_subscriptions enable row level security;

drop policy if exists "push_subscriptions_select_authenticated" on public.push_subscriptions;
drop policy if exists "push_subscriptions_insert_authenticated" on public.push_subscriptions;
drop policy if exists "push_subscriptions_update_authenticated" on public.push_subscriptions;
drop policy if exists "push_subscriptions_delete_authenticated" on public.push_subscriptions;

drop policy if exists "push_subscriptions_select_own" on public.push_subscriptions;
drop policy if exists "push_subscriptions_insert_own" on public.push_subscriptions;
drop policy if exists "push_subscriptions_update_own" on public.push_subscriptions;
drop policy if exists "push_subscriptions_delete_own" on public.push_subscriptions;

create policy "push_subscriptions_select_own"
  on public.push_subscriptions for select
  to authenticated
  using (auth.uid() = user_id);

create policy "push_subscriptions_insert_own"
  on public.push_subscriptions for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "push_subscriptions_update_own"
  on public.push_subscriptions for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "push_subscriptions_delete_own"
  on public.push_subscriptions for delete
  to authenticated
  using (auth.uid() = user_id);
