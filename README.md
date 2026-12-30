<div align="center">
  <img src="./public/icons/role_horizontal.png" alt="Role" height="72" />
  <br />
  <br />
  <p>
    <strong>PWA privado mobile-first para grupos de amigos registrarem rolês, viagens, mídias, pérolas, desafios, gamificação e retrospectivas.</strong>
  </p>
  <p>
    <img src="https://img.shields.io/badge/Vers%C3%A3o-3.4.0-ec4899?style=flat-square" alt="Versão 3.4.0" />
    <img src="https://img.shields.io/badge/Next.js-15-09090b?style=flat-square&logo=next.js&logoColor=white" alt="Next.js" />
    <img src="https://img.shields.io/badge/TypeScript-5-09090b?style=flat-square&logo=typescript&logoColor=3178c6" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-09090b?style=flat-square&logo=tailwindcss&logoColor=38bdf8" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/Supabase-Auth_%2B_PostgreSQL-09090b?style=flat-square&logo=supabase&logoColor=3ecf8e" alt="Supabase" />
    <img src="https://img.shields.io/badge/Cloudflare_R2-Storage-09090b?style=flat-square&logo=cloudflare&logoColor=f38020" alt="Cloudflare R2" />
    <img src="https://img.shields.io/badge/Vercel-Deploy-09090b?style=flat-square&logo=vercel&logoColor=white" alt="Vercel" />
  </p>
</div>

---

## Funcionalidades (v3.4)

### Racha-Conta Simplificado, Central de Contas e Lembrete Push
- **Divisão Automática (Membros e Convidados):** registro e **edição** de despesas em centavos (`event_expenses` + `event_expense_splits`) com rateio exato entre membros e convidados (`guest_name`), todos marcados por padrão e alternância rápida **"Selecionar todos"** / **"Limpar seleção"**.
- **Simplificação de Dívidas e Resumo:** algoritmo guloso que calcula o saldo líquido e gera o menor número possível de transferências, com botão **"Copiar Pix"** (`profiles.pix_key`), **"Marcar pago"** e **"Copiar resumo"** (texto limpo pronto para o WhatsApp).
- **Central de Contas Pendentes e Lembrete Push (24h):** faixa discreta no topo do Feed (`/`) quando há pendências e atalho no `/profile` abrindo o modal **Central de Acerto Rápido** (**Devo** / **A receber**), com botão **"Lembrar"** enviando Web Push manual ao devedor com trava anti-spam de 24h (`last_reminded_at`).

### Modo Stories, Resenha do Rolê e Álbum Offline
- **Modo Stories / Highlights:** player em tela cheia (**"Assistir Rolê"**) com `object-contain`, barras de progresso (5s para fotos, reprodução com controle de som para vídeos), segurar para pausar e pílula da trilha sonora (oculto enquanto o Modo Câmera Descartável estiver ativo).
- **Resenha do Rolê (`event_comments`):** seção de comentários do evento com envio otimista, ergonomia de teclado virtual no mobile, notificação push e pontuação no atributo **Resenha** da Cartinha.
- **Álbum Offline e Fila de Upload:** fila local em IndexedDB (`pending_uploads`) com sincronização automática ao voltar online e cache offline **Cache First** (`role-media-v1`, até 80 imagens) no Service Worker para fotos do Cloudflare R2.

### Rolês, Viagens e Linha do Tempo
- **Modo Rolê e Modo Viagem:** registros diferenciados com data simples ou intervalo de ida e volta (`end_date`), local/destino, descrição, trilha sonora, tags de vibe e **galeria agrupada visualmente por dia** (`Dia X · DD/MM` + `Pré-viagem`/`Pós-viagem`) em Viagens.
- **Participantes, Convidados e Furos:** marcação de membros cadastrados e convidados avulsos (`guest_name`), com alternância rápida de presença (`attended` / `flaked`) e badge visual de furo.
- **Modo Câmera Descartável:** ocultação das fotos com blur e contador regressivo ao vivo até o dia seguinte às 12:00 (UTC-3).
- **Edição e Exclusão:** edição colaborativa de rolês e viagens (`/events/[id]/edit`) e exclusão permanente restrita ao criador com modal de confirmação.
- **Card Lembrança do Dia:** destaque automático no topo do Feed para eventos ocorridos na mesma data em anos anteriores ou há 1, 3 ou 6 meses.

### Mapa Interativo (`/map`)
- **Busca de Coordenadas:** consulta gratuita via OpenStreetMap (Nominatim) direto no formulário de criação/edição para salvar `lat` e `lng`.
- **Mapa Escuro (Leaflet + CartoDB Dark Matter):** marcadores SVG diferenciando Rolês e Viagens com card flutuante contendo capa, data e link direto para o álbum.

### Galeria em Nuvem, Reações e Figurinhas
- **Upload Direto para Cloudflare R2:** geração de Presigned URLs autenticadas (`/api/upload/presign`), compressão automática de imagens para WebP no navegador, suporte a vídeos curtos (até 25MB), barra de progresso com contador explícito em lote e limpeza automática de arquivos órfãos no R2 ao excluir eventos/figurinhas ou trocar avatar.
- **Visualizador em Tela Cheia:** navegação por **swipe horizontal e setas**, botão de **Download**, no máximo 1 reação por usuário por mídia, Álbum Seletor de Figurinhas, comentários otimistas e **Criador de Figurinhas Inteligente** (`react-easy-crop` + `@imgly/background-removal` client-side + borda branca em WebP `512x512` transparente).
- **Monitor de Armazenamento e Ergonomia PWA:** acompanhamento em tempo real do uso gratuito do Cloudflare R2 (10 GB) e Supabase (500 MB) em `/profile`, `RefreshButton` para modo PWA standalone, `safe-area` (`viewportFit: "cover"`), telas customizadas `error.tsx`/`not-found.tsx` e `loading.tsx` em todas as rotas principais.

### Mural de Pérolas (`/quotes`)
- Feed tipográfico para eternizar frases marcantes com autor (membro ou convidado), vínculo opcional ao rolê/viagem, registro rápido via botão flutuante e edição/exclusão pelo autor do registro.

### Sistema de Desafios
- **Catálogo Completo:** listagem de desafios ativos com filtro por dificuldade, indicação do autor ("Oficial do Role" ou membro), pilha de avatares de quem já cumpriu e gerenciamento (editar ou excluir/arquivar automaticamente se já houver conquistas).
- **Sortear vs. Escolher:** sorteio aleatório ou escolha manual dentro do rolê, com **trava de conquista única (1x por usuário)** — desafios em que o membro arregou (`failed`) continuam liberados para nova tentativa.
- **Pontuação e Prova em Mídia:** pontuação por dificuldade (**Fácil:** 10 pts, **Médio:** 25 pts, **Difícil:** 50 pts) e anexo opcional de foto ou vídeo como prova vinculada à galeria do evento.

### Gamificação, Minigames, Enquetes e Oscar
- **Cartinha de Perfil (`/profile`):** atributos calculados de 0 a 99 (**Presença**, **Paparazzi**, **Resenha** com bônus de pontos de desafio e **Comprometimento**), **Overall (OVR)**, contagem de desafios/pontos, troféus ganhos e visualização do **Elenco** completo do grupo.
- **Minigames (`/games`):** quizzes de mesa de bar **"Quem falou isso?"** (pérolas) e **"De quando foi isso?"** (fotos já reveladas), com placar e sequência de acertos.
- **Enquete "Bora?":** enquetes rápidas no topo do Feed com votação ao vivo em barras de porcentagem e botão **"Fechar e Virar Rolê"** que pré-preenche `/events/new`.
- **Oscar do Grupo (`/awards`):** criação de categorias por período, votação secreta em `award_votes` e revelação de vencedores com troféus exibidos automaticamente na Cartinha.

### Retrospectivas (`/wrapped`) e Push Notifications
- **Stories Interativos:** retrospectivas **Mensal**, **Trimestral**, **Semestral** e **Anual** separando Rolês e Viagens, com destaques (Baladeiro, Furão, Panelinha, Rolês Clandestinos, Paparazzi, Convidado VIP, Mídia do Período e gráfico SVG mensal + Top 3 Pérolas no modo anual).
- **Web Push Nativo:** Service Worker (`public/sw.js`) com chaves VAPID, switch no `/profile` e disparos automáticos para novos rolês/viagens, enquetes, pérolas e desafios cumpridos.

---

## Stack Tecnológica

| Camada | Tecnologia | Papel no Projeto |
| :--- | :--- | :--- |
| Framework | Next.js 15 (App Router, TypeScript) | Roteamento, Server Components, Server Actions e Route Handlers |
| Estilização e UI | Tailwind CSS v4, shadcn/ui, Lucide React | Interface mobile-first, tema escuro fixo (`zinc-950`) e iconografia 100% SVG |
| Banco e Auth | Supabase (`@supabase/ssr`, `@supabase/supabase-js`) | PostgreSQL com RLS, autenticação fechada por código de convite e Admin API |
| Storage de Mídia | Cloudflare R2 (`@aws-sdk/client-s3`, `s3-request-presigner`) | Armazenamento de fotos, vídeos, avatares e figurinhas via Presigned URLs |
| Compressão e Figurinhas IA | `browser-image-compression`, `react-easy-crop`, `@imgly/background-removal` | Compressão WebP, enquadramento 1:1 e remoção de fundo client-side (Canvas 2D) |
| Offline e PWA | IndexedDB (`src/lib/offline-queue.ts`) + Service Worker (`public/sw.js`) | Fila local de upload offline, cache de imagens R2 (`role-media-v1`) e Web Push via VAPID |
| Mapas | `leaflet`, `react-leaflet`, OpenStreetMap (Nominatim) | Geocodificação gratuita e mapa escuro interativo dos rolês |
| Gerenciador / Deploy | `pnpm` e Vercel | Gerenciamento de pacotes e hospedagem em produção |

---

## Configuração do Ambiente (`.env.local`)

Crie um arquivo `.env.local` na raiz do projeto com base no `.env.example`:

| Variável | Escopo | Descrição |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Pública (client + server) | URL do projeto no Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Pública (client + server) | Chave pública (`anon` / `publishable`) do Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Privada (somente server) | Chave `service_role` usada no cadastro via Admin API e no disparo de Push |
| `NEXT_PUBLIC_INVITE_CODE` | Pública (client + server) | Código de convite exigido para criar novas contas no grupo |
| `R2_ACCOUNT_ID` | Privada (somente server) | Account ID da Cloudflare para o endpoint S3 do R2 |
| `R2_ACCESS_KEY_ID` | Privada (somente server) | Access Key ID do token S3 do Cloudflare R2 |
| `R2_SECRET_ACCESS_KEY` | Privada (somente server) | Secret Access Key do token S3 do Cloudflare R2 |
| `R2_BUCKET_NAME` | Privada (somente server) | Nome do bucket no R2 (ex: `rolelog-media`) |
| `NEXT_PUBLIC_R2_PUBLIC_URL` | Pública (client + server) | URL pública do bucket R2 para servir imagens, vídeos e figurinhas |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Pública (client + server) | Chave pública VAPID para inscrição no `PushManager` do navegador |
| `VAPID_PRIVATE_KEY` | Privada (somente server) | Chave privada VAPID usada pelo `web-push` no servidor |

Para gerar um novo par de chaves VAPID:

```bash
pnpm dlx web-push generate-vapid-keys
```

---

## Banco de Dados (Supabase)

Execute os scripts da pasta `supabase/` no **SQL Editor** do Supabase exatamente nesta ordem:

1. `supabase/schema.sql` — cria tabelas base (`profiles`, `events`, `event_participants`, `media`, `interactions`, `quotes`), índices, RLS inicial e trigger `handle_new_user`.
2. `supabase/fix_v1.sql` — aplica `GRANT` de privilégios no schema `public`, faz backfill de perfis órfãos e padroniza políticas RLS da v1.
3. `supabase/v2_migration.sql` — adiciona `lat`/`lng` em `events`, cria as 8 tabelas da v2 (`custom_stickers`, `challenges`, `event_challenges`, `polls`, `poll_options`, `awards`, `award_votes`, `push_subscriptions`), insere o seed inicial de 20 desafios e configura RLS.
4. `supabase/v2_challenges_upgrade.sql` — adiciona `archived` em `challenges` e `difficulty`, `points` e `proof_media_id` em `event_challenges`, com backfill automático.
5. `supabase/v2_security_fix.sql` — restringe o RLS de `push_subscriptions` para que cada usuário acesse apenas os próprios registros (`auth.uid() = user_id`).
6. `supabase/v3_expenses.sql` — adiciona `profiles.pix_key` e cria `event_expenses` e `event_expense_splits` com RLS.
7. `supabase/v3_expenses_guests.sql` — libera suporte a convidados (`paid_by_guest_name` e `guest_name`) no Racha-Conta.
8. `supabase/v3_comments.sql` — cria `event_comments` para a seção Resenha do Rolê com índice e RLS.
9. `supabase/v3_storage_stats.sql` — cria a função RPC `public.get_db_size_bytes()` usada pelo Monitor de Armazenamento (`/api/system/storage`).
10. `supabase/v3_debt_reminders.sql` — adiciona `last_reminded_at` em `event_expense_splits` para trava anti-spam de 24h nos lembretes Push.

---

## Como Rodar Localmente

### Pré-requisitos
- Node.js 20+
- `pnpm` instalado globalmente

### Comandos

```bash
# 1. Instalar dependências
pnpm install

# 2. Iniciar servidor de desenvolvimento
pnpm dev

# 3. Validar build de produção
pnpm build
```

A aplicação ficará disponível em `http://localhost:3000`.

---

## Estrutura de Pastas e Documentação

```text
.
├── docs/               # Base de conhecimento técnica sob demanda (database-and-rls, business-rules, media-pwa-and-integrations, ui-ux-and-qa)
├── public/
│   ├── icons/          # Logo horizontal, ícones PNG do PWA e apple-touch-icon
│   └── sw.js           # Service Worker (Web Push VAPID + cache offline role-media-v1 para R2)
├── src/
│   ├── app/            # Rotas App Router (/, /login, /profile, /events, /quotes, /wrapped, /map, /games, /awards, /api, error.tsx, not-found.tsx, loading.tsx, manifest.ts)
│   ├── components/     # Componentes por domínio (events, challenges, quotes, wrapped, map, games, polls, awards, stickers, profile, layout, ui)
│   ├── hooks/          # Custom hooks client-side (useMediaUpload)
│   ├── lib/            # Clientes Supabase/R2, expenses, gamification, wrapped, offline-queue, sticker-canvas, push e helpers
│   └── middleware.ts   # Proteção de rotas autenticadas (liberando estáticos, /api/* e sw.js)
├── supabase/           # Scripts SQL de schema, migrations, RPC e segurança RLS
├── GEMINI.md           # Guia enxuto de regras, comandos e roteamento da base de conhecimento
├── ARCHITECTURE.md     # Diretrizes de arquitetura, Server Components e regra Zero Emojis
└── CHANGELOG.md        # Histórico detalhado de versões (Keep a Changelog)
```

### Documentação Complementar
- [GEMINI.md](./GEMINI.md)
- [docs/database-and-rls.md](./docs/database-and-rls.md)
- [docs/business-rules.md](./docs/business-rules.md)
- [docs/media-pwa-and-integrations.md](./docs/media-pwa-and-integrations.md)
- [docs/ui-ux-and-qa.md](./docs/ui-ux-and-qa.md)
- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [CHANGELOG.md](./CHANGELOG.md)
