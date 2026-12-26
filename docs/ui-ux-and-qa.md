# UI/UX Mobile, Performance e Protocolo de QA

## 1. Design System e Ergonomia Mobile (`src/app/layout.tsx`, `Header.tsx`, `BottomNav.tsx`)
- **Identidade:** fundo `bg-zinc-950`, cards `bg-zinc-900/80` com `border-zinc-800`, cantos `rounded-2xl`, destaque rosa/coral (`from-pink-500 to-rose-500` / `pink-400`).
- **ZERO EMOJIS:** proibido usar emojis Unicode em qualquer componente ou texto; usar exclusivamente ícones SVG do `lucide-react`.
- **Hierarquia de `z-index`:**
  - `Header` e `BottomNav`: `z-40` (ocultos automaticamente em `/login`).
  - Modais, dialogs, sheets e overlays: `z-50` ou `z-[60]` (sempre acima da `BottomNav`), com `max-h-[90dvh] overflow-y-auto` e `pb-[max(1.5rem,env(safe-area-inset-bottom))]`.
- **Safe-Area PWA (iOS/Android standalone):**
  - `viewport` em `src/app/layout.tsx` define `viewportFit: "cover"`.
  - `Header` aplica `pt-[env(safe-area-inset-top)]`.
  - `BottomNav` aplica `pb-[env(safe-area-inset-bottom)]`.
  - `<main>` aplica `pb-[calc(7rem+env(safe-area-inset-bottom))]` para impedir que o último botão da página fique sob a barra inferior.
- **Anti-zoom no iOS Safari:** todos os `<Input>`, `<Textarea>` e `<select>` mantêm `text-base` (16px) no mobile.
- **Anti-duplo clique no 4G:** todos os formulários de criação/envio desabilitam o botão durante `isPending` / `isSubmitting` com `<Loader2 className="animate-spin" />`.
- **Resiliência de rotas:** `src/app/error.tsx` (com `reset()` + link `/`) e `src/app/not-found.tsx` (link `/`) estilizados na paleta do Role.

## 2. Padrões de Performance
- **Feedback instantâneo:** `loading.tsx` com skeletons leves em `zinc-900/50` presente em `/`, `/events/[id]`, `/quotes`, `/wrapped`, `/profile`, `/map`, `/games` e `/awards`.
- **Sem waterfalls:** Server Components agrupam queries independentes com `Promise.all([...])` e selecionam apenas colunas utilizadas.
- **Prefetch:** todos os 5 `<Link>` da `BottomNav` usam `prefetch={true}`.
- **Middleware enxuto (`src/middleware.ts`):** exclui `_next/static`, `_next/image`, `favicon.ico`, `sw.js`, `manifest.webmanifest` e extensões de imagem; não executa queries ao banco e não redireciona rotas `/api/*`.
- **Code splitting:** `RoleMapClient` (`leaflet`) e `@imgly/background-removal` são carregados sob demanda.

## 3. Protocolo de QA em Produção (`https://rolelog-nine.vercel.app`)
Sempre que validar uma release em produção:
1. **Ambiente:** rodar script temporário (ex: `scripts/tmp-e2e-<versao>.mjs` ou `.ts`) contra `https://rolelog-nine.vercel.app` em viewport mobile `390x844` (quando Playwright estiver disponível) ou via HTTP + Supabase Admin + R2 SDK.
2. **Setup isolado:** criar usuário temporário via Supabase Admin API (`email_confirm: true`) e registros marcados com prefixo `[TESTE-...]`.
3. **Checagens obrigatórias:**
   - Zero `console.error` e zero `pageerror`.
   - Zero overflow horizontal (`scrollWidth <= innerWidth`).
   - Font-size `>= 16px` nos inputs/textareas visíveis.
   - Botões de modais e rodapé clicáveis acima da `BottomNav` (sem sobreposição).
   - Endpoints PWA (`/sw.js` `200`, `/manifest.webmanifest` `200`) e proteção de APIs (`/api/upload/presign` e `/api/system/storage` `401` sem sessão).
4. **Limpeza obrigatória (`try / finally`):**
   - Deletar todos os eventos, comentários, figurinhas e objetos R2 de teste.
   - Deletar o usuário temporário de `public.profiles` e `auth.users`.
   - Apagar o script temporário local e confirmar `git status` limpo.
