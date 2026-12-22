-- =============================================================================
-- RoleLog v2.0 — Migration única (Mapa, Stickers, Desafios, Enquetes, Oscar, Push)
-- Seguro para executar múltiplas vezes no SQL Editor do Supabase.
-- =============================================================================

-- 1. GEOLOCALIZAÇÃO EM EVENTS
alter table public.events add column if not exists lat float8;
alter table public.events add column if not exists lng float8;

-- 2. CUSTOM STICKERS
create table if not exists public.custom_stickers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  url text not null,
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- 3. CHALLENGES (Banco de Desafios)
create table if not exists public.challenges (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  difficulty text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

-- 4. EVENT CHALLENGES (Desafios sorteados em um Rolê/Viagem)
create table if not exists public.event_challenges (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  challenge_id uuid references public.challenges (id) on delete set null,
  title text not null,
  status text not null default 'active' check (status in ('active', 'completed', 'failed')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

-- 5. POLLS (Enquetes para combinar rolês)
create table if not exists public.polls (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  created_by uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'open' check (status in ('open', 'closed', 'converted')),
  converted_event_id uuid references public.events (id) on delete set null,
  created_at timestamptz not null default now()
);

-- 6. POLL OPTIONS
create table if not exists public.poll_options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.polls (id) on delete cascade,
  label text not null,
  votes uuid[] not null default '{}'
);

-- 7. AWARDS (Oscar do Grupo)
create table if not exists public.awards (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  period_label text not null,
  status text not null default 'voting' check (status in ('voting', 'revealed')),
  winner_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

-- 8. AWARD VOTES
create table if not exists public.award_votes (
  id uuid primary key default gen_random_uuid(),
  award_id uuid not null references public.awards (id) on delete cascade,
  voter_id uuid not null references public.profiles (id) on delete cascade,
  nominee_id uuid not null references public.profiles (id) on delete cascade,
  unique (award_id, voter_id)
);

-- 9. PUSH SUBSCRIPTIONS (Notificações PWA)
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

-- =============================================================================
-- ÍNDICES
-- =============================================================================

create index if not exists idx_custom_stickers_created_by on public.custom_stickers (created_by);
create index if not exists idx_event_challenges_event_id on public.event_challenges (event_id);
create index if not exists idx_event_challenges_user_id on public.event_challenges (user_id);
create index if not exists idx_polls_created_by on public.polls (created_by);
create index if not exists idx_poll_options_poll_id on public.poll_options (poll_id);
create index if not exists idx_award_votes_award_id on public.award_votes (award_id);
create index if not exists idx_push_subscriptions_user_id on public.push_subscriptions (user_id);

-- =============================================================================
-- SEED IDEMPOTENTE: 20 Desafios iniciais (insere apenas se a tabela estiver vazia)
-- =============================================================================

do $$
begin
  if not exists (select 1 from public.challenges limit 1) then
    insert into public.challenges (title, difficulty) values
      ('Convencer um estranho a dar uma estrelinha com você', 'hard'),
      ('Virar um copo de cerveja sem pausar', 'medium'),
      ('Pedir uma música específica pro DJ ou banda', 'medium'),
      ('Tirar uma selfie com um grupo aleatório', 'medium'),
      ('Falar com sotaque diferente pelos próximos 10 minutos', 'easy'),
      ('Fazer um brinde dramático em pé na mesa', 'easy'),
      ('Descobrir o nome e a profissão de alguém de outra mesa', 'easy'),
      ('Conseguir um guardanapo autografado pelo garçom ou bartender', 'medium'),
      ('Puxar uma salva de palmas aleatória no ambiente', 'hard'),
      ('Dançar por 30 segundos como se estivesse num videoclipe', 'medium'),
      ('Trocar uma peça de roupa ou acessório com alguém do grupo por 1 hora', 'easy'),
      ('Fazer um discurso motivacional de 30 segundos para o grupo', 'easy'),
      ('Adivinhar o signo de 3 pessoas seguidas', 'medium'),
      ('Criar um drink improvisado e convencer alguém a provar', 'medium'),
      ('Tirar uma foto artística de capa de álbum com todo mundo', 'easy'),
      ('Ficar 15 minutos sem poder falar a palavra "não"', 'easy'),
      ('Pedir para alguém de fora tirar uma foto do grupo fazendo pose de boyband', 'medium'),
      ('Cantar o refrão de um clássico em voz alta no meio do rolê', 'hard'),
      ('Conseguir uma recomendação secreta do bartender ou cozinheiro', 'easy'),
      ('Improvisar uma rima citando o nome de todo mundo presente', 'hard');
  end if;
end $$;

-- =============================================================================
-- PRIVILÉGIOS (GRANT) + ROW LEVEL SECURITY (RLS)
-- =============================================================================

grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to authenticated, service_role;
grant all on all sequences in schema public to authenticated, service_role;
grant all on all routines in schema public to authenticated, service_role;

alter table public.custom_stickers enable row level security;
alter table public.challenges enable row level security;
alter table public.event_challenges enable row level security;
alter table public.polls enable row level security;
alter table public.poll_options enable row level security;
alter table public.awards enable row level security;
alter table public.award_votes enable row level security;
alter table public.push_subscriptions enable row level security;

-- CUSTOM STICKERS
drop policy if exists "custom_stickers_select_authenticated" on public.custom_stickers;
drop policy if exists "custom_stickers_insert_authenticated" on public.custom_stickers;
drop policy if exists "custom_stickers_update_authenticated" on public.custom_stickers;
drop policy if exists "custom_stickers_delete_authenticated" on public.custom_stickers;

create policy "custom_stickers_select_authenticated" on public.custom_stickers for select to authenticated using (auth.uid() is not null);
create policy "custom_stickers_insert_authenticated" on public.custom_stickers for insert to authenticated with check (auth.uid() is not null);
create policy "custom_stickers_update_authenticated" on public.custom_stickers for update to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);
create policy "custom_stickers_delete_authenticated" on public.custom_stickers for delete to authenticated using (auth.uid() is not null);

-- CHALLENGES
drop policy if exists "challenges_select_authenticated" on public.challenges;
drop policy if exists "challenges_insert_authenticated" on public.challenges;
drop policy if exists "challenges_update_authenticated" on public.challenges;
drop policy if exists "challenges_delete_authenticated" on public.challenges;

create policy "challenges_select_authenticated" on public.challenges for select to authenticated using (auth.uid() is not null);
create policy "challenges_insert_authenticated" on public.challenges for insert to authenticated with check (auth.uid() is not null);
create policy "challenges_update_authenticated" on public.challenges for update to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);
create policy "challenges_delete_authenticated" on public.challenges for delete to authenticated using (auth.uid() is not null);

-- EVENT CHALLENGES
drop policy if exists "event_challenges_select_authenticated" on public.event_challenges;
drop policy if exists "event_challenges_insert_authenticated" on public.event_challenges;
drop policy if exists "event_challenges_update_authenticated" on public.event_challenges;
drop policy if exists "event_challenges_delete_authenticated" on public.event_challenges;

create policy "event_challenges_select_authenticated" on public.event_challenges for select to authenticated using (auth.uid() is not null);
create policy "event_challenges_insert_authenticated" on public.event_challenges for insert to authenticated with check (auth.uid() is not null);
create policy "event_challenges_update_authenticated" on public.event_challenges for update to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);
create policy "event_challenges_delete_authenticated" on public.event_challenges for delete to authenticated using (auth.uid() is not null);

-- POLLS
drop policy if exists "polls_select_authenticated" on public.polls;
drop policy if exists "polls_insert_authenticated" on public.polls;
drop policy if exists "polls_update_authenticated" on public.polls;
drop policy if exists "polls_delete_authenticated" on public.polls;

create policy "polls_select_authenticated" on public.polls for select to authenticated using (auth.uid() is not null);
create policy "polls_insert_authenticated" on public.polls for insert to authenticated with check (auth.uid() is not null);
create policy "polls_update_authenticated" on public.polls for update to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);
create policy "polls_delete_authenticated" on public.polls for delete to authenticated using (auth.uid() is not null);

-- POLL OPTIONS
drop policy if exists "poll_options_select_authenticated" on public.poll_options;
drop policy if exists "poll_options_insert_authenticated" on public.poll_options;
drop policy if exists "poll_options_update_authenticated" on public.poll_options;
drop policy if exists "poll_options_delete_authenticated" on public.poll_options;

create policy "poll_options_select_authenticated" on public.poll_options for select to authenticated using (auth.uid() is not null);
create policy "poll_options_insert_authenticated" on public.poll_options for insert to authenticated with check (auth.uid() is not null);
create policy "poll_options_update_authenticated" on public.poll_options for update to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);
create policy "poll_options_delete_authenticated" on public.poll_options for delete to authenticated using (auth.uid() is not null);

-- AWARDS
drop policy if exists "awards_select_authenticated" on public.awards;
drop policy if exists "awards_insert_authenticated" on public.awards;
drop policy if exists "awards_update_authenticated" on public.awards;
drop policy if exists "awards_delete_authenticated" on public.awards;

create policy "awards_select_authenticated" on public.awards for select to authenticated using (auth.uid() is not null);
create policy "awards_insert_authenticated" on public.awards for insert to authenticated with check (auth.uid() is not null);
create policy "awards_update_authenticated" on public.awards for update to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);
create policy "awards_delete_authenticated" on public.awards for delete to authenticated using (auth.uid() is not null);

-- AWARD VOTES
drop policy if exists "award_votes_select_authenticated" on public.award_votes;
drop policy if exists "award_votes_insert_authenticated" on public.award_votes;
drop policy if exists "award_votes_update_authenticated" on public.award_votes;
drop policy if exists "award_votes_delete_authenticated" on public.award_votes;

create policy "award_votes_select_authenticated" on public.award_votes for select to authenticated using (auth.uid() is not null);
create policy "award_votes_insert_authenticated" on public.award_votes for insert to authenticated with check (auth.uid() is not null);
create policy "award_votes_update_authenticated" on public.award_votes for update to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);
create policy "award_votes_delete_authenticated" on public.award_votes for delete to authenticated using (auth.uid() is not null);

-- PUSH SUBSCRIPTIONS
drop policy if exists "push_subscriptions_select_authenticated" on public.push_subscriptions;
drop policy if exists "push_subscriptions_insert_authenticated" on public.push_subscriptions;
drop policy if exists "push_subscriptions_update_authenticated" on public.push_subscriptions;
drop policy if exists "push_subscriptions_delete_authenticated" on public.push_subscriptions;

create policy "push_subscriptions_select_authenticated" on public.push_subscriptions for select to authenticated using (auth.uid() is not null);
create policy "push_subscriptions_insert_authenticated" on public.push_subscriptions for insert to authenticated with check (auth.uid() is not null);
create policy "push_subscriptions_update_authenticated" on public.push_subscriptions for update to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);
create policy "push_subscriptions_delete_authenticated" on public.push_subscriptions for delete to authenticated using (auth.uid() is not null);
