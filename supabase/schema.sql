-- =============================================================================
-- RoleLog — Schema completo do banco de dados (Supabase / PostgreSQL)
-- =============================================================================

-- 1. PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  nickname text not null,
  avatar_url text,
  created_at timestamptz not null default now()
);

-- 2. EVENTS (Rolês e Viagens)
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null default 'role' check (event_type in ('role', 'trip')),
  title text not null,
  description text,
  event_date date not null,
  end_date date,
  location_name text,
  vibe_tags text[] not null default '{}',
  soundtrack_url text,
  reveal_at timestamptz,
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- 3. EVENT PARTICIPANTS (Membros ou Convidados)
create table if not exists public.event_participants (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  guest_name text,
  status text not null default 'attended' check (status in ('confirmed', 'attended', 'flaked')),
  created_at timestamptz not null default now(),
  constraint event_participants_member_or_guest_chk
    check (user_id is not null or (guest_name is not null and btrim(guest_name) <> ''))
);

-- 4. MEDIA (Fotos e Vídeos curtos)
create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  url text not null,
  type text not null check (type in ('image', 'video')),
  caption text,
  created_at timestamptz not null default now()
);

-- 5. INTERACTIONS (Comentários e Reações semânticas — ZERO EMOJIS)
create table if not exists public.interactions (
  id uuid primary key default gen_random_uuid(),
  media_id uuid not null references public.media (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in ('comment', 'reaction')),
  content text not null,
  created_at timestamptz not null default now()
);

-- 6. QUOTES (Pérolas / Frases)
create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references public.events (id) on delete set null,
  author_id uuid references public.profiles (id) on delete set null,
  author_guest_name text,
  submitted_by uuid not null references public.profiles (id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

-- =============================================================================
-- ÍNDICES (Chaves estrangeiras e datas)
-- =============================================================================

create index if not exists idx_events_event_date on public.events (event_date desc);
create index if not exists idx_events_created_by on public.events (created_by);
create index if not exists idx_events_event_type on public.events (event_type);

create index if not exists idx_event_participants_event_id on public.event_participants (event_id);
create index if not exists idx_event_participants_user_id on public.event_participants (user_id);

create index if not exists idx_media_event_id on public.media (event_id);
create index if not exists idx_media_user_id on public.media (user_id);
create index if not exists idx_media_created_at on public.media (created_at desc);

create index if not exists idx_interactions_media_id on public.interactions (media_id);
create index if not exists idx_interactions_user_id on public.interactions (user_id);

create index if not exists idx_quotes_event_id on public.quotes (event_id);
create index if not exists idx_quotes_author_id on public.quotes (author_id);
create index if not exists idx_quotes_submitted_by on public.quotes (submitted_by);
create index if not exists idx_quotes_created_at on public.quotes (created_at desc);

-- =============================================================================
-- ROW LEVEL SECURITY (RLS) — Leitura e escrita apenas para autenticados
-- =============================================================================

alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.event_participants enable row level security;
alter table public.media enable row level security;
alter table public.interactions enable row level security;
alter table public.quotes enable row level security;

-- PROFILES
create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (true);

create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- EVENTS
create policy "events_select_authenticated"
  on public.events for select
  to authenticated
  using (true);

create policy "events_insert_authenticated"
  on public.events for insert
  to authenticated
  with check ((select auth.uid()) = created_by);

create policy "events_update_authenticated"
  on public.events for update
  to authenticated
  using (true)
  with check (true);

create policy "events_delete_creator"
  on public.events for delete
  to authenticated
  using ((select auth.uid()) = created_by);

-- EVENT PARTICIPANTS
create policy "event_participants_select_authenticated"
  on public.event_participants for select
  to authenticated
  using (true);

create policy "event_participants_insert_authenticated"
  on public.event_participants for insert
  to authenticated
  with check (true);

create policy "event_participants_update_authenticated"
  on public.event_participants for update
  to authenticated
  using (true)
  with check (true);

create policy "event_participants_delete_authenticated"
  on public.event_participants for delete
  to authenticated
  using (true);

-- MEDIA
create policy "media_select_authenticated"
  on public.media for select
  to authenticated
  using (true);

create policy "media_insert_authenticated"
  on public.media for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "media_update_own"
  on public.media for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "media_delete_own"
  on public.media for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- INTERACTIONS
create policy "interactions_select_authenticated"
  on public.interactions for select
  to authenticated
  using (true);

create policy "interactions_insert_authenticated"
  on public.interactions for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "interactions_delete_own"
  on public.interactions for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- QUOTES
create policy "quotes_select_authenticated"
  on public.quotes for select
  to authenticated
  using (true);

create policy "quotes_insert_authenticated"
  on public.quotes for insert
  to authenticated
  with check ((select auth.uid()) = submitted_by);

create policy "quotes_update_own"
  on public.quotes for update
  to authenticated
  using ((select auth.uid()) = submitted_by)
  with check ((select auth.uid()) = submitted_by);

create policy "quotes_delete_own"
  on public.quotes for delete
  to authenticated
  using ((select auth.uid()) = submitted_by);

-- =============================================================================
-- TRIGGER: Criar profile automaticamente ao cadastrar usuário em auth.users
-- =============================================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_nickname text;
begin
  v_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(coalesce(new.email, 'membro'), '@', 1)
  );
  v_nickname := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'nickname'), ''),
    v_name
  );

  insert into public.profiles (id, name, nickname, avatar_url)
  values (
    new.id,
    v_name,
    v_nickname,
    nullif(btrim(new.raw_user_meta_data ->> 'avatar_url'), '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
