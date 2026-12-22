# Changelog

Todas as mudanças notáveis deste projeto serão documentadas neste arquivo.

O formato é baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/),
e este projeto adere ao [Versionamento Semântico](https://semver.org/lang/pt-BR/).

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
