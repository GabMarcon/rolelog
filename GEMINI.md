# GEMINI.md — Base de Conhecimento (Role v3.3.1)

## 1. Identidade e Stack
- **Aplicativo:** **Role** (`v3.3.1`) — PWA mobile-first privado de diário social do grupo.
- **Produção:** `https://rolelog-nine.vercel.app` (deploy via GitHub `main` -> Vercel).
- **Stack:** Next.js 15 (App Router, `src/`), TypeScript, Tailwind CSS v4, shadcn/ui, Lucide React, `pnpm`.
- **Backend / Dados:** Supabase (PostgreSQL + Auth + RLS via `@supabase/ssr` e `@supabase/supabase-js`).
- **Storage / Mídia:** Cloudflare R2 (`@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`), `browser-image-compression`, `react-easy-crop`, `@imgly/background-removal`.
- **PWA / Offline / Extras:** Service Worker (`public/sw.js`), IndexedDB (`src/lib/offline-queue.ts`), Web Push (`web-push` + VAPID), Leaflet + CartoDB Dark Matter + Nominatim (OSM).

## 2. Design System e Padrões Técnicos
- **Tema escuro fixo:** `bg-zinc-950`, cards `bg-zinc-900/80` com `border-zinc-800`, cantos `rounded-2xl`, acento rosa/coral (`pink-500` / `rose-500` / `#E11D74`).
- **Iconografia:** exclusivamente SVG do `lucide-react` (`strokeWidth={1.75}` ou `2`) ou SVGs inline limpos.
- **Shell Mobile-First PWA:** container `max-w-md` centralizado no desktop; `BottomNav` fixa em `z-40`; todos os modais/dialogs/sheets/toasts em `z-50` ou `z-[60]` com `max-h-[90dvh] overflow-y-auto`; `<main>` com `pb-[calc(7rem+env(safe-area-inset-bottom))]` (equivalente a `pb-28` + safe-area) e `viewportFit: "cover"`.
- **Performance:** React Server Components por padrão (`"use client"` apenas na folha mínima), `Promise.all()` para queries independentes, `loading.tsx` nas rotas principais, `prefetch={true}` na `BottomNav`, importação dinâmica (`dynamic` / `import()`) para libs pesadas (`leaflet`, `@imgly/background-removal`).

## 3. Comandos Essenciais
- **Desenvolvimento:** `pnpm dev`
- **Build de produção:** `pnpm build` (obrigatório passar 100% limpo antes de commitar)
- **Lint:** `pnpm lint`
- **Deploy:** `git push origin main` (ou `pnpm dlx vercel --prod --yes` quando necessário)
- **Commits:** Conventional Commits (`feat:`, `fix:`, `perf:`, `style:`, `docs:`, `chore(release):`).

## 4. Regras Inegociáveis ("NUNCA FAÇA")
- **NUNCA** use emojis Unicode na UI, títulos, badges, toasts, estados vazios ou docs (regra ZERO EMOJIS — apenas `lucide-react`).
- **NUNCA** use `npm` ou `yarn` neste projeto — use sempre `pnpm` / `pnpm dlx`.
- **NUNCA** crie `<input>`, `<textarea>` ou `<select>` com fonte `< 16px` no mobile — mantenha `text-base` para evitar zoom automático no iOS Safari.
- **NUNCA** deixe botões de submit sem trava contra duplo clique no 4G (`disabled={isPending}` / `isSubmitting` + `Loader2 animate-spin`).
- **NUNCA** crie tabela no Supabase sem RLS ativo para `authenticated` nem exponha `SUPABASE_SERVICE_ROLE_KEY` no client.
- **NUNCA** deixe arquivos órfãos no Cloudflare R2 ao excluir eventos, excluir figurinhas ou trocar avatar (use `deleteR2Keys` / `extractR2KeyFromUrl` em `src/lib/r2.ts`).
- **NUNCA** passe figurinhas WebP transparentes pelo `browser-image-compression` (perde canal alpha).
- **NUNCA** deixe usuários, eventos, objetos R2 ou scripts temporários de teste E2E em produção ou no Git (sempre limpe em `try / finally`).

## 5. Tabela de Roteamento (Carregamento Sob Demanda)
> **Instrução obrigatória:** NÃO leia todos os arquivos de `docs/` de uma vez. Leia **apenas** o documento correspondente à tarefa atual.

| Quando você for mexer em... | Leia primeiro | Conteúdo |
| :--- | :--- | :--- |
| Tabelas, migrations SQL, RLS, RPCs ou queries Supabase | `docs/database-and-rls.md` | Mapa de tabelas `public`, ordem dos scripts `supabase/`, RPC `get_db_size_bytes()` e padrões RLS/cascade |
| Rolês, Viagens, Racha-Conta, Reações, Pérolas, Desafios, Gamificação, Bora?, Oscar, Minigames ou Wrapped | `docs/business-rules.md` | Regras de negócio, Câmera Descartável, algoritmo de dívidas em centavos, trava 1x e cálculo OVR |
| Upload R2, Figurinhas IA, Offline/IndexedDB, Service Worker, Push VAPID, Mapas ou `.env` | `docs/media-pwa-and-integrations.md` | Presigned URLs, limpeza R2, `/api/system/storage`, pipeline de figurinhas, `public/sw.js` e variáveis de ambiente |
| Layout mobile, `z-index`, `BottomNav`, `safe-area`, `error.tsx`/`not-found.tsx`, performance ou QA em produção | `docs/ui-ux-and-qa.md` | Design System, hierarquia de camadas, checklists mobile/4G e protocolo de QA E2E com limpeza |

## 6. Protocolo de Fechamento ("Fechar o dia" / "Atualizar docs")
- Sempre que o usuário disser **"fechar o dia"** ou **"atualizar docs"**:
  1. Leia `git log` desde a última tag / última atualização de documentação (**sem alterar código-fonte**).
  2. Se houve commits de código desde a última tag, aplique **SemVer** (`feat:` -> minor `X.Y+1.0`; `fix:`/`perf:` -> patch `X.Y.Z+1`), atualize `package.json`, `CHANGELOG.md`, `README.md` e apenas o arquivo relevante em `docs/`, faça `git commit -m "chore(release): vX.Y.Z"`, crie a tag anotada `git tag -fa vX.Y.Z -m "Role vX.Y.Z"` e envie com `git push origin main` e `git push origin vX.Y.Z`.
  3. Se houve apenas docs/ajustes sem código, sincronize os docs, faça `git commit -m "docs: atualiza changelog e documentacao"` e `git push origin main`.
