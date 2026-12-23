-- =============================================================================
-- Role v3.1 — Função RPC segura para monitorar uso de armazenamento do banco
-- =============================================================================

create or replace function public.get_db_size_bytes()
returns bigint
language sql
security definer
set search_path = public
as $$
  select pg_database_size(current_database());
$$;

revoke all on function public.get_db_size_bytes() from public;
grant execute on function public.get_db_size_bytes() to authenticated;
