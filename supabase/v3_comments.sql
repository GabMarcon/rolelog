-- =============================================================================
-- Role v3.0 (Fase 2) — Comentários do Rolê ("Resenha do Rolê")
-- Seguro para executar múltiplas vezes.
-- =============================================================================

create table if not exists public.event_comments (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_event_comments_event_created
  on public.event_comments (event_id, created_at);

grant usage on schema public to anon, authenticated, service_role;
grant all on table public.event_comments to authenticated, service_role;

alter table public.event_comments enable row level security;

drop policy if exists "event_comments_select_authenticated" on public.event_comments;
drop policy if exists "event_comments_insert_own" on public.event_comments;
drop policy if exists "event_comments_delete_own" on public.event_comments;

create policy "event_comments_select_authenticated"
  on public.event_comments for select
  to authenticated
  using (auth.uid() is not null);

create policy "event_comments_insert_own"
  on public.event_comments for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "event_comments_delete_own"
  on public.event_comments for delete
  to authenticated
  using (auth.uid() = user_id);
