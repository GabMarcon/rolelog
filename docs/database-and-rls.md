# Banco de Dados e RLS (Supabase)

## 1. Mapa de Tabelas (`public`)

| Tabela | Responsabilidade Principal | Colunas-chave / Observações |
| :--- | :--- | :--- |
| `profiles` | Perfis dos membros do grupo | `id` (ref `auth.users`), `name`, `nickname`, `avatar_url`, `pix_key`, `created_at` |
| `events` | Rolês e Viagens | `event_type` (`role` \| `trip`), `event_date`, `end_date`, `location_name`, `lat`, `lng`, `vibe_tags`, `soundtrack_url`, `reveal_at`, `created_by` |
| `event_participants` | Presença, furos e convidados | `event_id`, `user_id` (nullable), `guest_name` (nullable), `status` (`confirmed` \| `attended` \| `flaked`); constraint exige `user_id` ou `guest_name` |
| `media` | Fotos e vídeos no R2 | `event_id`, `user_id`, `url`, `type` (`image` \| `video`), `caption` |
| `interactions` | Reações SVG, figurinhas e comentários de mídia | `media_id`, `user_id`, `type` (`reaction` \| `comment`), `content` (`fire`, `heart`, `sticker:<id>`, texto) |
| `event_comments` | Resenha do Rolê (comentários do evento) | `event_id`, `user_id`, `content`, `created_at` |
| `event_expenses` | Despesas do Racha-Conta | `event_id`, `paid_by` (nullable), `paid_by_guest_name` (nullable), `title`, `amount_cents` (> 0), `created_by` |
| `event_expense_splits` | Rateio por membro ou convidado | `expense_id`, `user_id` (nullable), `guest_name` (nullable), `share_cents` (>= 0), `settled`, `settled_at`, `last_reminded_at` |
| `quotes` | Mural de Pérolas | `content`, `author_id` (nullable), `author_guest_name` (nullable), `event_id` (nullable), `created_by` |
| `custom_stickers` | Figurinhas customizadas do grupo | `name`, `url`, `created_by`, `created_at` |
| `challenges` | Catálogo de desafios (20 seeds oficiais) | `title`, `difficulty` (`easy` \| `medium` \| `hard`), `archived` (soft-delete), `created_by` (nullable = oficial) |
| `event_challenges` | Desafios sorteados/escolhidos no rolê | `event_id`, `user_id`, `challenge_id`, `title`, `difficulty`, `points`, `proof_media_id`, `status` (`active` \| `completed` \| `failed`) |
| `polls` / `poll_options` | Enquete "Bora?" | `status` (`open` \| `closed` \| `converted`), `converted_event_id`; opções com `votes uuid[]` |
| `awards` / `award_votes` | Oscar do Grupo | `status` (`voting` \| `revealed`), `winner_id`; voto único `unique(award_id, voter_id)` |
| `push_subscriptions` | Inscrições Web Push por dispositivo | `user_id`, `endpoint`, `p256dh`, `auth` |

## 2. Ordem dos Scripts SQL (`supabase/`)
Executar no SQL Editor do Supabase nesta ordem exata para ambientes novos:
1. `supabase/schema.sql` — tabelas base v1, índices, trigger de `profiles` e RLS inicial.
2. `supabase/fix_v1.sql` — backfill de `profiles` órfãos, `GRANT` e normalização de RLS v1.
3. `supabase/v2_migration.sql` — `events.lat`/`lng` e 8 tabelas da v2 (com seed idempotente de 20 desafios).
4. `supabase/v2_challenges_upgrade.sql` — `challenges.archived`, `event_challenges.difficulty`, `points`, `proof_media_id` e backfill.
5. `supabase/v2_security_fix.sql` — restringe `push_subscriptions` para `auth.uid() = user_id`.
6. `supabase/v3_expenses.sql` — `profiles.pix_key`, `event_expenses` e `event_expense_splits`.
7. `supabase/v3_expenses_guests.sql` — adiciona suporte a convidados (`paid_by_guest_name`, `guest_name`) no Racha-Conta.
8. `supabase/v3_comments.sql` — cria `event_comments` com índice e RLS.
9. `supabase/v3_storage_stats.sql` — cria função RPC `public.get_db_size_bytes()` (`security definer`, `grant execute to authenticated`) usada por `src/app/api/system/storage/route.ts`.
10. `supabase/v3_debt_reminders.sql` — adiciona coluna `last_reminded_at timestamptz` em `event_expense_splits` para trava anti-spam de 24h em `sendDebtReminderAction`.

## 3. Padrões de RLS, Cascade e Auth
- **Todas** as tabelas em `public` têm `rowsecurity = true` com políticas explícitas para `authenticated` (`auth.uid() IS NOT NULL`).
- **Exclusões restritas ao autor/criador:** `events` (`created_by`), `event_comments` (`user_id`), `custom_stickers` (`created_by`), `push_subscriptions` (`user_id`), `quotes` (`created_by`).
- **Cascades:** excluir um `event` remove em cascata `event_participants`, `media`, `interactions`, `event_comments`, `event_expenses`, `event_expense_splits` e `event_challenges`.
- **Soft-delete em `challenges`:** se algum membro já cumpriu (`status = 'completed'`), marca `archived = true` em vez de `DELETE` para preservar histórico e pontos.
- **Cadastro sem rate-limit de e-mail:** `src/app/login/actions.ts` valida `NEXT_PUBLIC_INVITE_CODE`, cria o usuário via Admin API (`SUPABASE_SERVICE_ROLE_KEY`, `email_confirm: true`), faz `upsert` em `profiles` e realiza `signInWithPassword`.
