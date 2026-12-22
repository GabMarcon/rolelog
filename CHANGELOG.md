# Changelog

Todas as mudanças notáveis deste projeto serão documentadas neste arquivo.

O formato é baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/),
e este projeto adere ao [Versionamento Semântico](https://semver.org/lang/pt-BR/).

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
