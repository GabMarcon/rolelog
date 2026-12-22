-- =============================================================================
-- RoleLog v1.0 — Script de correção de Privilégios (GRANT), Perfis e RLS
-- Seguro para rodar múltiplas vezes no SQL Editor do Supabase.
-- =============================================================================

-- 0. PRIVILÉGIOS DE SCHEMA E TABELAS (corrige "permission denied for table ...")
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to authenticated, service_role;
grant all on all sequences in schema public to authenticated, service_role;
grant all on all routines in schema public to authenticated, service_role;
alter default privileges in schema public grant all on tables to authenticated, service_role;
alter default privileges in schema public grant all on sequences to authenticated, service_role;

-- 1. BACKFILL DE PROFILES:
-- Insere em public.profiles qualquer usuário já existente em auth.users
-- que ainda não tenha perfil (evita erro de FK em events.created_by / quotes.submitted_by).
insert into public.profiles (id, name, nickname, avatar_url)
select
  u.id,
  coalesce(
    nullif(btrim(u.raw_user_meta_data ->> 'name'), ''),
    split_part(coalesce(u.email, 'membro'), '@', 1)
  ) as name,
  coalesce(
    nullif(btrim(u.raw_user_meta_data ->> 'nickname'), ''),
    nullif(btrim(u.raw_user_meta_data ->> 'name'), ''),
    split_part(coalesce(u.email, 'membro'), '@', 1)
  ) as nickname,
  nullif(btrim(u.raw_user_meta_data ->> 'avatar_url'), '') as avatar_url
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null
on conflict (id) do nothing;

-- 2. GARANTIR RLS ATIVADO EM TODAS AS TABELAS
alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.event_participants enable row level security;
alter table public.media enable row level security;
alter table public.interactions enable row level security;
alter table public.quotes enable row level security;

-- 3. RECRIAR POLÍTICAS DE RLS (SELECT, INSERT, UPDATE, DELETE para autenticados)

-- PROFILES
drop policy if exists "profiles_select_authenticated" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_insert_authenticated" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
drop policy if exists "profiles_update_authenticated" on public.profiles;
drop policy if exists "profiles_delete_authenticated" on public.profiles;

create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (auth.uid() is not null);

create policy "profiles_insert_authenticated"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() is not null);

create policy "profiles_update_authenticated"
  on public.profiles for update
  to authenticated
  using (auth.uid() is not null)
  with check (auth.uid() is not null);

create policy "profiles_delete_authenticated"
  on public.profiles for delete
  to authenticated
  using (auth.uid() is not null);

-- EVENTS
drop policy if exists "events_select_authenticated" on public.events;
drop policy if exists "events_insert_authenticated" on public.events;
drop policy if exists "events_update_authenticated" on public.events;
drop policy if exists "events_delete_creator" on public.events;
drop policy if exists "events_delete_authenticated" on public.events;

create policy "events_select_authenticated"
  on public.events for select
  to authenticated
  using (auth.uid() is not null);

create policy "events_insert_authenticated"
  on public.events for insert
  to authenticated
  with check (auth.uid() is not null);

create policy "events_update_authenticated"
  on public.events for update
  to authenticated
  using (auth.uid() is not null)
  with check (auth.uid() is not null);

create policy "events_delete_authenticated"
  on public.events for delete
  to authenticated
  using (auth.uid() is not null);

-- EVENT PARTICIPANTS
drop policy if exists "event_participants_select_authenticated" on public.event_participants;
drop policy if exists "event_participants_insert_authenticated" on public.event_participants;
drop policy if exists "event_participants_update_authenticated" on public.event_participants;
drop policy if exists "event_participants_delete_authenticated" on public.event_participants;

create policy "event_participants_select_authenticated"
  on public.event_participants for select
  to authenticated
  using (auth.uid() is not null);

create policy "event_participants_insert_authenticated"
  on public.event_participants for insert
  to authenticated
  with check (auth.uid() is not null);

create policy "event_participants_update_authenticated"
  on public.event_participants for update
  to authenticated
  using (auth.uid() is not null)
  with check (auth.uid() is not null);

create policy "event_participants_delete_authenticated"
  on public.event_participants for delete
  to authenticated
  using (auth.uid() is not null);

-- MEDIA
drop policy if exists "media_select_authenticated" on public.media;
drop policy if exists "media_insert_authenticated" on public.media;
drop policy if exists "media_update_own" on public.media;
drop policy if exists "media_update_authenticated" on public.media;
drop policy if exists "media_delete_own" on public.media;
drop policy if exists "media_delete_authenticated" on public.media;

create policy "media_select_authenticated"
  on public.media for select
  to authenticated
  using (auth.uid() is not null);

create policy "media_insert_authenticated"
  on public.media for insert
  to authenticated
  with check (auth.uid() is not null);

create policy "media_update_authenticated"
  on public.media for update
  to authenticated
  using (auth.uid() is not null)
  with check (auth.uid() is not null);

create policy "media_delete_authenticated"
  on public.media for delete
  to authenticated
  using (auth.uid() is not null);

-- INTERACTIONS
drop policy if exists "interactions_select_authenticated" on public.interactions;
drop policy if exists "interactions_insert_authenticated" on public.interactions;
drop policy if exists "interactions_update_authenticated" on public.interactions;
drop policy if exists "interactions_delete_own" on public.interactions;
drop policy if exists "interactions_delete_authenticated" on public.interactions;

create policy "interactions_select_authenticated"
  on public.interactions for select
  to authenticated
  using (auth.uid() is not null);

create policy "interactions_insert_authenticated"
  on public.interactions for insert
  to authenticated
  with check (auth.uid() is not null);

create policy "interactions_update_authenticated"
  on public.interactions for update
  to authenticated
  using (auth.uid() is not null)
  with check (auth.uid() is not null);

create policy "interactions_delete_authenticated"
  on public.interactions for delete
  to authenticated
  using (auth.uid() is not null);

-- QUOTES
drop policy if exists "quotes_select_authenticated" on public.quotes;
drop policy if exists "quotes_insert_authenticated" on public.quotes;
drop policy if exists "quotes_update_own" on public.quotes;
drop policy if exists "quotes_update_authenticated" on public.quotes;
drop policy if exists "quotes_delete_own" on public.quotes;
drop policy if exists "quotes_delete_authenticated" on public.quotes;

create policy "quotes_select_authenticated"
  on public.quotes for select
  to authenticated
  using (auth.uid() is not null);

create policy "quotes_insert_authenticated"
  on public.quotes for insert
  to authenticated
  with check (auth.uid() is not null);

create policy "quotes_update_authenticated"
  on public.quotes for update
  to authenticated
  using (auth.uid() is not null)
  with check (auth.uid() is not null);

create policy "quotes_delete_authenticated"
  on public.quotes for delete
  to authenticated
  using (auth.uid() is not null);
