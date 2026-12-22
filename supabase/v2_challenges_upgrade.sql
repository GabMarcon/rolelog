-- =============================================================================
-- Role v2.0 — Upgrade do Sistema de Desafios (Catálogo, Trava 1x, Pontos, Prova)
-- Seguro para executar múltiplas vezes no SQL Editor do Supabase.
-- =============================================================================

-- 1. Soft-delete em challenges para preservar histórico de conquistas
alter table public.challenges
  add column if not exists archived boolean not null default false;

-- 2. Dificuldade, pontuação e prova em mídia em event_challenges
alter table public.event_challenges
  add column if not exists difficulty text not null default 'medium'
    check (difficulty in ('easy', 'medium', 'hard'));

alter table public.event_challenges
  add column if not exists points int not null default 25;

alter table public.event_challenges
  add column if not exists proof_media_id uuid references public.media (id) on delete set null;

create index if not exists idx_event_challenges_proof_media_id
  on public.event_challenges (proof_media_id);

-- 3. Backfill de difficulty e points para registros existentes em event_challenges
update public.event_challenges ec
set
  difficulty = coalesce(c.difficulty, ec.difficulty, 'medium'),
  points = case coalesce(c.difficulty, ec.difficulty, 'medium')
    when 'easy' then 10
    when 'hard' then 50
    else 25
  end
from public.challenges c
where ec.challenge_id = c.id;
