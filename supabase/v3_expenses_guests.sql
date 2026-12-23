-- =============================================================================
-- Role v3.0 — Suporte a Convidados (guest_name) no Racha-Conta
-- Seguro para executar múltiplas vezes.
-- =============================================================================

alter table public.event_expenses
  alter column paid_by drop not null;

alter table public.event_expenses
  add column if not exists paid_by_guest_name text;

alter table public.event_expenses
  drop constraint if exists event_expenses_payer_chk;

alter table public.event_expenses
  add constraint event_expenses_payer_chk
  check (
    paid_by is not null
    or (paid_by_guest_name is not null and btrim(paid_by_guest_name) <> '')
  );

alter table public.event_expense_splits
  alter column user_id drop not null;

alter table public.event_expense_splits
  add column if not exists guest_name text;

alter table public.event_expense_splits
  drop constraint if exists event_expense_splits_participant_chk;

alter table public.event_expense_splits
  add constraint event_expense_splits_participant_chk
  check (
    user_id is not null
    or (guest_name is not null and btrim(guest_name) <> '')
  );
