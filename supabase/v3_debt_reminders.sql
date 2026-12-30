-- Role v3.4.0: Trava anti-spam (24h) para lembretes manuais de dívida via Web Push

alter table public.event_expense_splits
  add column if not exists last_reminded_at timestamptz;
