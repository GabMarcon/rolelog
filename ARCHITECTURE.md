# Arquitetura — RoleLog

O **RoleLog** é um PWA privado voltado para um grupo fechado de amigos registrarem rolês, fotos, vídeos curtos, pérolas (frases marcantes) e gerarem retrospectivas periódicas (mensais, trimestrais, semestrais e anuais).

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
- Cor de destaque: `violet-500`
- Cantos arredondados: `rounded-2xl`

### 4. REGRA DE ICONOGRAFIA (ZERO EMOJIS)
- Nunca utilize emojis Unicode em botões, títulos, badges, toasts, estados vazios ou reações da interface.
- Utilize exclusivamente ícones SVG vetoriais modernos do `lucide-react` (com `strokeWidth={1.75}` ou `2`) ou SVGs inline minimalistas e otimizados.

## Versão Atual: v1.0.0

Lançamento inicial completo em produção (PWA mobile-first com autenticação fechada, Rolês e Viagens, upload direto para Cloudflare R2, Modo Câmera Descartável, reações SVG, Mural de Pérolas e Retrospectivas estilo Stories).

## Roadmap v2.0

- **Mapa de Rolês:** visualização geográfica dos locais e destinos visitados pelo grupo.
- **Figurinhas Customizadas:** pack de stickers internos do grupo para usar em mídias e comentários.
- **Avatar no R2:** upload e recorte de foto de perfil armazenada no Cloudflare R2.
- **Push Notifications:** notificações PWA para novos rolês, revelação da Câmera Descartável e pérolas.
- **Oscar / Minigames:** votações anuais de categorias do grupo e minigames interativos baseados no histórico.
