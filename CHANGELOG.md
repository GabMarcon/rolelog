# Changelog

Todas as mudanças notáveis deste projeto serão documentadas neste arquivo.

O formato é baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/),
e este projeto adere ao [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [3.4.0] - 2026-12-30

### Adicionado
- **Central de Contas Pendentes (`PendingDebtsSection.tsx` + `src/lib/pending-debts.ts`):**
  - Card compacto no topo do Feed (`/`) exibido apenas quando o usuário possui pendências no Racha-Conta, além de atalho permanente no `/profile`.
  - Modal **Central de Acerto Rápido** (`z-[60]`) com abas **Devo** e **A receber**, link direto para cada evento, cópia de chave Pix e quitação em 1 toque.
- **Lembrete Manual via Web Push com Trava de 24h (`sendDebtReminderAction` + `supabase/v3_debt_reminders.sql`):**
  - Botão **"Lembrar"** na aba **A receber** da Central e na aba **Acerto** de cada evento (apenas para membros cadastrados).
  - Nova coluna `event_expense_splits.last_reminded_at` aplicando trava anti-spam de 1 lembrete a cada 24h por dívida e disparo direto via `sendPushToUser` em `src/lib/push.ts`.

### Corrigido
- **Botão "Criar Viagem" (`EventForm.tsx`):**
  - Adicionado `noValidate` ao formulário para eliminar bloqueios silenciosos da validação HTML5 nativa (como `min={eventDate}` em `end_date` ou `type="url"` em `soundtrack_url` fora da viewport no mobile), substituindo por validação explícita com banner de erro + toast + foco no campo e tratamento `try/catch` no envio.

## [3.3.1] - 2026-12-26

### Adicionado
- **Agrupamento Visual por Dia no Modo Viagem (`MediaGallery.tsx`):**
  - Galeria de viagens agrupa mídias cronologicamente por data local (`America/Sao_Paulo`) com rótulos **`Dia X · DD/MM`**, suporte a **`Pré-viagem`** / **`Pós-viagem`**, contador de mídias e swipe contínuo entre dias no `MediaViewerModal`.

### Corrigido
- **Minigames (`QuoteQuiz.tsx` e `PhotoDateQuiz.tsx`):**
  - Corrigido hydration mismatch (`React error #418`) em `/games` movendo o sorteio inicial (`Math.random()`) para `useEffect` após o mount.

## [3.3.0] - 2026-12-26

### Adicionado
- **Navegação por Swipe e Download no Visualizador (`MediaViewerModal.tsx`):**
  - Suporte a gesto horizontal (swipe) e setas discretas (`ChevronLeft`/`ChevronRight`) com indicador `X / Y` para navegar entre fotos e vídeos sem fechar o modal, sincronizando legenda, reações e comentários.
  - Botão de **Download** (`fetch` -> `blob` -> `<a download>` com fallback e `Loader2`) para salvar mídias originais no celular.
- **Edição de Gastos e Resumo pro WhatsApp no Racha-Conta (`expense-actions.ts` + `EventExpenses.tsx`):**
  - Server Action `updateExpenseAction` (restrita ao criador ou pagador) recalculando splits em centavos com precisão e preservando pagamentos já quitados.
  - Botão **"Copiar resumo"** na aba **Acerto** gerando texto limpo (sem emojis) com total gasto, transferências simplificadas e chaves Pix.
  - Seleção rápida no rateio: todos os participantes marcados por padrão + alternância **"Limpar seleção"** / **"Selecionar todos"**.
- **Ergonomia PWA (`RefreshButton.tsx`):**
  - Botão discreto de atualização (`useRouter().refresh()` + `RefreshCw`) no cabeçalho do Feed (`/`), Página do Evento (`/events/[id]`) e Mural de Pérolas (`/quotes`) para uso em modo PWA standalone.

### Melhorado
- **Mídia no Wrapped e Stories (`WrappedStories.tsx`):**
  - Slide "A Mídia do Período" atualizado para `object-contain` (`max-h-[58dvh] bg-black/40`) sem cortar vídeos verticais ou fotos horizontais, com botão discreto de som/mudo (`Volume2`/`VolumeX`).
- **Progresso de Upload Múltiplo (`MediaGallery.tsx` + `useMediaUpload.ts`):**
  - Barra de progresso em tempo real e contador explícito (*"Preparando X de Y..."* / *"Enviando X de Y..."*) com botão travado durante o envio.
- **Teclado Virtual nos Comentários (`EventComments.tsx` + `MediaViewerModal.tsx`):**
  - `scrollIntoView` suave ao focar o campo de comentário + `scroll-margin-bottom` e `h-[100dvh]` no modal de mídia.

## [3.2.0] - 2026-12-23

### Adicionado
- **Monitor de Armazenamento do Grupo (`/api/system/storage` + `StorageUsageCard.tsx` + `supabase/v3_storage_stats.sql`):**
  - Acompanhamento em tempo real do uso dos planos gratuitos do Cloudflare R2 (10 GB, com breakdown por fotos, vídeos e figurinhas) e do Supabase (500 MB via RPC `get_db_size_bytes`) no `/profile`.
- **Páginas amigáveis de Erro e 404 (`src/app/error.tsx` e `src/app/not-found.tsx`):**
  - Telas customizadas na identidade visual do Role (`zinc-950` + rosa/coral, ZERO emojis) com ações de **"Tentar novamente"** e **"Voltar para o início"**.
- **Limpeza automática de arquivos órfãos no Cloudflare R2 (`src/lib/r2.ts`):**
  - Exclusão de eventos (`deleteEventAction`) agora remove também todas as mídias vinculadas no bucket R2 via `DeleteObjectsCommand` / `DeleteObjectCommand`.
  - Troca de foto de perfil (`updateAvatarAction`) remove automaticamente o avatar anterior do R2 após salvar o novo.

### Melhorado
- **Polimento Mobile & PWA:**
  - Suporte completo a `viewportFit: "cover"` e `env(safe-area-inset-top)` / `env(safe-area-inset-bottom)` no `Header`, `BottomNav` e `<main>` para PWA instalado em iOS/Android.
  - Todos os inputs, textareas e selects mantidos com `text-base` (16px) no mobile para evitar zoom automático no iOS Safari.
  - Proteção contra duplo clique com `disabled` + `Loader2 animate-spin` nos formulários de envio (incluindo comentários do rolê e de mídia).
- **Reações e Figurinhas:**
  - Limite de 1 reação por usuário por mídia (com substituição automática ou toggle off), Álbum/Seletor de Figurinhas em bottom sheet (`z-[60]`) e exclusão da própria figurinha (Supabase + R2).
- **Performance de Navegação:**
  - `loading.tsx` em todas as rotas principais (incluindo `/profile`), `prefetch={true}` na `BottomNav` e queries paralelizadas com `Promise.all`.

## [3.1.0] - 2026-12-22

### Adicionado
- **Criador de Figurinhas Inteligente (`StickerManagerDialog.tsx` + `src/lib/sticker-canvas.ts`):**
  - Enquadramento 1:1 com arrastar e zoom (`react-easy-crop`) reduzindo para `512x512` antes da IA.
  - Remoção de fundo 100% client-side e gratuita via `@imgly/background-removal` (`model: "isnet_quint8"`, importado dinamicamente sob demanda) com feedback de progresso e fallback automático para modo Circular.
  - Prévia em tempo real sobre fundo quadriculado escuro com seletor de formato (**Sem fundo**, **Circular** e **Quadrado**) e switch de **borda branca contínua** (~14px em Canvas 2D).
  - Exportação em `image/webp` (`512x512`) preservando canal alpha/transparência e envio direto para o Cloudflare R2 (pasta `stickers`).

## [3.0.0] - 2026-12-22

### Adicionado
- **Racha-Conta Simplificado (`supabase/v3_expenses.sql` + `supabase/v3_expenses_guests.sql`):**
  - Registro de despesas em centavos (`event_expenses` + `event_expense_splits`) com divisão igualitária exata (distribuição de centavos de resto) e suporte completo a **membros e convidados (`guest_name`)**.
  - Algoritmo guloso de simplificação de dívidas (`calculateSettlements`) reduzindo o acerto ao número mínimo de transferências.
  - Campo opcional **Chave Pix** (`profiles.pix_key`) no `/profile` + botão **"Copiar Pix"** e **"Marcar pago"** na aba de Acerto do evento.
- **Modo Stories / Highlights do Rolê (`EventStoriesModal.tsx`):**
  - Player em tela cheia com barras de progresso (5s automático para fotos, `onEnded` + controle de som para vídeos), segurar pressionado para pausar, toque lateral para avançar/voltar e pílula da trilha sonora.
  - Botão **"Assistir Rolê"** exibido apenas quando o evento tem mídias e não está bloqueado pelo Modo Câmera Descartável.
- **Resenha do Rolê (`supabase/v3_comments.sql` + `EventComments.tsx`):**
  - Seção de comentários do evento (`event_comments`) com envio otimista, notificação push automática, exclusão pelo autor e pontuação integrada ao atributo **Resenha** da `PlayerCard`.
- **Álbum Offline e Fila de Upload (`offline-queue.ts` + `public/sw.js`):**
  - Fila local em IndexedDB (`role-offline-db` / `pending_uploads`) para salvar mídias comprimidas quando sem conexão ou falha de rede, com banner de pendências, botão **"Sincronizar agora"** e sincronização automática ao voltar online.
  - Cache offline **Cache First com atualização em background** (`role-media-v1`, limite de 80 imagens) no Service Worker para imagens do Cloudflare R2, com registro automático do `/sw.js` no carregamento do app.

## [2.0.0] - 2026-12-22

### Adicionado
- **Rebrand Oficial para "Role":** nova identidade visual com logo do Ticket (`role_horizontal.png` recortada), ícones PNG otimizados do PWA (`icon-192x192.png`, `icon-512x512.png`, `apple-touch-icon.png` e `src/app/icon.png`), paleta de destaque rosa/coral (`pink-500` / `rose-500`) e `BottomNav` simétrica de 5 itens com Perfil na barra inferior.
- **Migration v2 (`supabase/v2_migration.sql`):** geolocalização (`lat`/`lng`) em `events`, 8 novas tabelas (`custom_stickers`, `challenges`, `event_challenges`, `polls`, `poll_options`, `awards`, `award_votes`, `push_subscriptions`), seed idempotente de 20 desafios e políticas RLS + `GRANT`.
- **Evolução do Sistema de Desafios (`supabase/v2_challenges_upgrade.sql`):** catálogo completo com filtros e pilha de avatares de quem já cumpriu, modos **Sortear** e **Escolher**, trava de conquista única (1x por usuário), pontuação por dificuldade (`Fácil` 10 pts, `Médio` 25 pts, `Difícil` 50 pts), prova opcional em foto/vídeo (`proof_media_id`) com visualizador e edição/arquivamento inteligente (`archived`).
- **Edição e Exclusão:** edição completa de Rolês e Viagens (`/events/[id]/edit`), exclusão segura pelo criador com modal de confirmação, e edição/exclusão de Pérolas pelo autor do registro.
- **Foto de Perfil e Figurinhas Customizadas:** upload de avatar para R2 (`avatars`) no `/profile` com preview imediato e pack de figurinhas do grupo (`stickers` no R2) utilizáveis como reações (`sticker:<id>`) no `MediaViewerModal`.
- **Mapa Interativo dos Rolês (`/map`):** busca de coordenadas via Nominatim (OpenStreetMap), mapa escuro Leaflet (CartoDB Dark Matter), pinos SVG diferenciando Rolês e Viagens e card flutuante com link para o álbum.
- **Lembrança do Dia:** card automático no topo do Feed relembrando eventos ocorridos na mesma data em anos anteriores ou há 1, 3 ou 6 meses.
- **Gamificação e Cartinha de Perfil:** cálculo de atributos 0–99 (Presença, Paparazzi, Resenha com bônus de pontos de desafio, Comprometimento, OVR) e visualização da Cartinha individual e do Elenco do grupo no `/profile`.
- **Minigames do Grupo (`/games`):** quizzes interativos "Quem falou isso?" (pérolas) e "De quando foi isso?" (fotos reveladas) com placar e sequência.
- **Enquete "Bora?" e Oscar do Grupo (`/awards`):** enquetes rápidas no topo do Feed com conversão direta para `/events/new`, e premiações com votação secreta, revelação de vencedores e troféus exibidos na `PlayerCard`.
- **Web Push Notifications:** Service Worker nativo (`public/sw.js`), VAPID keys, switch "Notificações no Celular" no `/profile` e disparos automáticos para novos rolês, enquetes, pérolas e desafios cumpridos.

### Corrigido e Segurança
- **Segurança RLS (`supabase/v2_security_fix.sql`):** `push_subscriptions` restrito por dono (`auth.uid() = user_id`) em `SELECT`, `INSERT`, `UPDATE` e `DELETE`.
- **Middleware & Service Worker:** `sw.js` liberado no `config.matcher` de `src/middleware.ts`.
- **Avatares e Sincronização:** `AvatarImage` aplicado em `EventCard`, `EventParticipantsBar`, `MediaViewerModal` e `/quotes`; `router.refresh()` ao fechar o `MediaViewerModal`; `.limit(30)` aplicado no Feed inicial.

## [1.0.0] - 2026-12-21

### Adicionado
- **Base PWA Mobile-First:** Next.js (App Router, TypeScript), Tailwind CSS v4, shadcn/ui, tema escuro fixo (`bg-zinc-950` + `violet-500`), Web App Manifest e ícones SVG em `public/icons/`.
- **Autenticação Fechada:** login e cadastro via Supabase SSR (`@supabase/ssr`) com validação de código de convite do grupo (`NEXT_PUBLIC_INVITE_CODE`), middleware de proteção de rotas e tela de Perfil com edição de apelido e logout.
- **Schema Supabase + RLS:** tabelas `profiles`, `events`, `event_participants`, `media`, `interactions` e `quotes`, com índices, políticas RLS para usuários autenticados e trigger automático de criação de perfil.
- **Upload Direto para Cloudflare R2:** rota `POST /api/upload/presign` com Presigned URLs e hook `useMediaUpload` com compressão WebP no navegador, limite de 25MB para vídeos e barra de progresso em lote.
- **Rolês e Viagens:** criação diferenciada (`role` vs `trip` com data de ida/volta), participantes membros + convidados, alternância de presença (`attended` / `flaked` com badge "Furou"), feed com filtros rápidos e agrupamento de mídias por dia em viagens.
- **Modo Câmera Descartável:** ocultação de fotos com blur e contador regressivo ao vivo até o dia seguinte às 12:00 (UTC-3).
- **Reações SVG e Comentários:** visualizador de mídia em tela cheia com reações rápidas em SVG (`fire`, `heart`, `laugh`, `skull`, `trophy`, seguindo a regra Zero Emojis) e comentários otimistas.
- **Mural de Pérolas:** feed tipográfico de frases marcantes com autor (membro ou convidado), vínculo com rolê/viagem e botão flutuante para registro rápido.
- **Retrospectivas (Wrapped):** motor server-side para períodos Mensal, Trimestral, Semestral e Anual (separando Rolês e Viagens, Baladeiro, Furão, Panelinha, Rolês Clandestinos, Paparazzi, Convidado VIP, Mídia do Período e gráfico SVG mensal + Top 3 Pérolas no modo anual) com player interativo estilo Stories.
- **Polimento Mobile:** skeletons (`loading.tsx`) nas principais rotas, `overflow-x-hidden` e inputs `text-base` (16px) para evitar zoom automático no iOS.
