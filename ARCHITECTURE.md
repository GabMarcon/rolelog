# Arquitetura — Role

O **Role** é um PWA privado voltado para um grupo fechado de amigos registrarem rolês, fotos, vídeos curtos, pérolas (frases marcantes) e gerarem retrospectivas periódicas (mensais, trimestrais, semestrais e anuais).

## Stack Obrigatória

- **Framework:** Next.js (App Router, TypeScript, diretório `src/`)
- **Gerenciador de Pacotes:** `pnpm` (oficial do projeto; usar sempre `pnpm` / `pnpm dlx`)
- **Estilização e UI:** Tailwind CSS v4, shadcn/ui e Lucide React
- **Backend / Auth / Banco de Dados:** Supabase (`@supabase/ssr` e `@supabase/supabase-js`)
- **Storage de Mídia:** Cloudflare R2 (`@aws-sdk/client-s3` e `@aws-sdk/s3-request-presigner`)

## Estrutura de Pastas

```text
src/
├── app/                # Rotas (App Router), layouts, manifest.ts e Route Handlers
│   ├── layout.tsx      # Layout raiz mobile-first, tema escuro fixo, Header e BottomNav
│   ├── manifest.ts     # Configuração do Web App Manifest (PWA)
│   └── page.tsx        # Entrada principal (Feed)
├── components/         # Componentes reutilizáveis
│   ├── layout/         # Shell da aplicação (Header, BottomNav)
│   └── ui/             # Primitivos gerenciados pelo shadcn/ui
├── hooks/              # Custom React Hooks (sempre client-side)
└── lib/                # Utilitários, clientes Supabase, R2 e helpers de domínio
```

## Diretrizes de Arquitetura

### 1. Server Components por Padrão
- Todos os componentes dentro de `src/app/` e `src/components/` devem ser **React Server Components (RSC)** por padrão.
- Adicione a diretiva `"use client"` apenas na folha mínima necessária (interatividade, estado local, hooks de browser, formulários, navegação ativa ou modais/drawers).
- Buscas de dados sensíveis, geração de URLs pré-assinadas do Cloudflare R2 e leituras autenticadas no Supabase devem acontecer no servidor (RSC, Server Actions ou Route Handlers).

### 2. Mobile-First Real
- A interface é projetada prioritariamente para uso em smartphones instalados como PWA (`display: "standalone"`).
- No desktop, o shell principal permanece centralizado em um container `max-w-md` (`mx-auto min-h-dvh`), preservando a ergonomia de toque e a proporção mobile.
- O conteúdo principal utiliza espaçamento inferior (`pb-24`) para evitar sobreposição com a `BottomNav` fixa.

### 3. Identidade Visual (Tema Escuro Fixo)
- Fundo base: `bg-zinc-950` (`#09090b`)
- Superfícies/cards: `bg-zinc-900/80` com bordas `border-zinc-800`
- Cor de destaque: `pink-500` / `rose-500` (`#ec4899` / `#f43f5e`)
- Cantos arredondados: `rounded-2xl`

### 4. REGRA DE ICONOGRAFIA (ZERO EMOJIS)
- Nunca utilize emojis Unicode em botões, títulos, badges, toasts, estados vazios ou reações da interface.
- Utilize exclusivamente ícones SVG vetoriais modernos do `lucide-react` (com `strokeWidth={1.75}` ou `2`) ou SVGs inline minimalistas e otimizados.

## Versão Atual: v3.2.0 (Role — Polimento Mobile & Performance)

PWA privado completo em produção com:
- **Core v1.0:** Autenticação fechada via Admin API + código de convite, Rolês e Viagens, upload direto para Cloudflare R2 (WebP), Modo Câmera Descartável, reações SVG, Mural de Pérolas e Retrospectivas estilo Stories (Mensal/Trimestral/Semestral/Anual).
- **Expansão v2.0:** Rebrand oficial para **Role** (logo do Ticket, paleta rosa/coral e BottomNav simétrica), edição e exclusão de eventos e pérolas, Foto de Perfil e Figurinhas customizadas no R2, Sistema de Desafios com catálogo, trava 1x, pontuação (10/25/50 pts) e prova em mídia, Mapa Interativo (`/map` com Leaflet + OSM + Nominatim), card Lembrança do Dia, Cartinha de Perfil gamificada (OVR + Elenco), Minigames (`/games`), Enquetes "Bora?", Oscar do Grupo (`/awards`) e Web Push Notifications nativas (`public/sw.js` + VAPID).
- **Expansão v3.0 / v3.1 / v3.2:** Racha-Conta Simplificado (membros + convidados + Chave Pix), Modo Stories / Highlights do Rolê, Resenha do Rolê (`event_comments`), Fila de Upload Offline em IndexedDB + cache offline de imagens R2 (`role-media-v1`), Criador de Figurinhas Inteligente (`react-easy-crop` + `@imgly/background-removal` + Canvas 2D), Álbum de Figurinhas + 1 reação por usuário, Monitor de Armazenamento R2/Supabase (`/api/system/storage`), limpeza automática de arquivos órfãos no R2, Safe-Area PWA (`viewportFit: "cover"`), `error.tsx` / `not-found.tsx` customizados e navegação otimizada (`loading.tsx` + `prefetch={true}`).

### Scripts SQL (`supabase/`)
- `schema.sql` e `fix_v1.sql`: tabelas base, índices, trigger de perfis, `GRANT` e RLS.
- `v2_migration.sql`: geolocalização (`lat`/`lng`) e 8 tabelas da v2 (`custom_stickers`, `challenges` com 20 seeds, `event_challenges`, `polls`, `poll_options`, `awards`, `award_votes`, `push_subscriptions`).
- `v2_challenges_upgrade.sql`: colunas `archived`, `difficulty`, `points` e `proof_media_id` + backfill.
- `v2_security_fix.sql`: RLS restrito por usuário (`auth.uid() = user_id`) em `push_subscriptions`.
- `v3_expenses.sql` e `v3_expenses_guests.sql`: `profiles.pix_key`, `event_expenses` e `event_expense_splits` com suporte a membros e convidados.
- `v3_comments.sql`: tabela `event_comments` com índice e políticas RLS.
- `v3_storage_stats.sql`: função RPC `get_db_size_bytes()` para o monitor de armazenamento no `/profile`.
