# Regras de Negócio (Role v3.2.0)

## 1. Rolê vs. Viagem (`src/app/events/`, `src/components/events/`)
- **Tipos:** `role` (data única `event_date`) e `trip` (intervalo `event_date` -> `end_date`, destaque visual, pin `Plane` no mapa e galeria agrupada visualmente por dia em `America/Sao_Paulo` com rótulo `Dia X · DD/MM` ou `DD/MM/YYYY` + `Pré-viagem`/`Pós-viagem` e swipe contínuo no `MediaViewerModal`).
- **Participantes e Furos:** membros (`user_id`) e convidados externos (`guest_name`). Clicar em um membro em `EventParticipantsBar.tsx` alterna `attended` <-> `flaked` ("Furou").
- **Permissões:** edição é colaborativa (qualquer membro autenticado em `/events/[id]/edit`); exclusão é restrita ao criador (`created_by === user.id`) e limpa mídias no R2 (`deleteEventAction`).
- **Modo Câmera Descartável (`reveal_at`):** quando `reveal_at > now()`, fotos ficam com blur + contador regressivo na galeria, o botão **"Assistir Rolê"** (`EventStoriesModal.tsx`) é ocultado e as mídias não entram nos minigames até a revelação.

## 2. Racha-Conta (`src/lib/expenses.ts`, `src/app/events/expense-actions.ts`, `src/components/events/EventExpenses.tsx`)
- **Precisão monetária:** todos os valores são salvos em **centavos** (`amount_cents`, `share_cents`) com distribuição exata de centavos de resto na divisão igualitária.
- **Membros e Convidados:** tanto quem pagou quanto quem divide a conta pode ser membro cadastrado ou convidado do rolê (`guest_name`), facilitando a cobrança por fora.
- **Simplificação de dívidas:** `calculateSettlements` considera apenas splits com `settled = false` e gera o número mínimo de transferências (algoritmo guloso devedores -> credores).
- **Quitação, Pix e Central de Contas:** exibe botão **"Copiar Pix"** quando o credor tem `profiles.pix_key` cadastrado, **"Marcar pago"** (`settled = true`, `settled_at = now()`) e **"Copiar resumo"** (WhatsApp sem emojis). A **Central de Contas Pendentes** (`PendingDebtsSection.tsx` + `src/lib/pending-debts.ts`) exibe faixa compacta no topo do Feed (`/`) apenas quando há pendências e atalho no `/profile`, com abas **Devo** / **A receber** e botão **"Lembrar"** (`sendDebtReminderAction`) disparando Web Push ao devedor com trava anti-spam de 24h (`last_reminded_at`).

## 3. Reações, Figurinhas e Stories (`MediaViewerModal.tsx`, `EventStoriesModal.tsx`, `src/app/stickers/actions.ts`)
- **1 reação por usuário por mídia:** em `interactions` (`type = 'reaction'`), cada usuário tem no máximo 1 reação ativa por foto/vídeo (seja SVG padrão ou figurinha `sticker:<id>`). Clicar na mesma faz toggle off; clicar em outra substitui automaticamente. **Comentários (`type = 'comment'`) não têm limite.**
- **Álbum de Figurinhas:** botão discreto de figurinhas na barra de reações abre um bottom sheet (`z-[60]`) em grid 4 colunas com atalho para o `StickerManagerDialog.tsx`.
- **Exclusão de figurinha:** `deleteStickerAction` permite apagar apenas figurinhas próprias (`created_by === user.id`), removendo o arquivo no R2, as reações vinculadas e o registro no Supabase.
- **Modo Stories:** avança fotos a cada 5s, vídeos no `onEnded`, pausa ao segurar pressionado e exibe pílula clicável da trilha sonora (`soundtrack_url`).

## 4. Resenha do Rolê e Mural de Pérolas (`EventComments.tsx`, `src/app/quotes/`)
- **Resenha do Rolê (`event_comments`):** comentários no nível do evento, com envio otimista, exclusão apenas pelo autor, push para o grupo e bônus no atributo **Resenha** da `PlayerCard`.
- **Mural de Pérolas (`quotes`):** frases atribuídas a membro ou convidado, opcionalmente vinculadas a um rolê/viagem, com edição/exclusão (`EditQuoteDialog.tsx`).

## 5. Desafios, Gamificação, Minigames, Bora?, Oscar e Wrapped
- **Desafios (`EventChallenges.tsx`, `ChallengeCatalogDialog.tsx`, `src/app/events/challenge-actions.ts`):**
  - Pontuação fixa por dificuldade: `easy` = **10 pts**, `medium` = **25 pts**, `hard` = **50 pts**.
  - **Trava 1x por usuário:** cada desafio só pode ser cumprido (`completed`) 1 vez por membro em toda a história; modos **Sortear** e **Escolher** filtram desafios já cumpridos ou arquivados.
  - **Prova do Crime:** mídia opcional (`proof_media_id`) vinculada ao cumprimento.
- **Cartinha de Perfil (`src/lib/gamification.ts`, `PlayerCard.tsx`):** calcula **Presença**, **Paparazzi**, **Resenha** (interações + comentários + pérolas + bônus de desafios), **Comprometimento** (inverso de `flaked`) e **OVR** (0–99), respeitando `profiles.created_at` para não penalizar membros novos.
- **Bora? (`BoraSection.tsx`, `src/app/polls/actions.ts`):** enquete rápida no topo do Feed com conversão direta para `/events/new` pré-preenchido com título e opção vencedora.
- **Minigames (`src/app/games/page.tsx`):** *Quem falou isso?* (`QuoteQuiz.tsx`) e *De quando foi isso?* (`PhotoDateQuiz.tsx`, apenas eventos revelados).
- **Oscar do Grupo (`src/app/awards/page.tsx`, `AwardCard.tsx`):** voto secreto em `award_votes`, apuração ao clicar em **Revelar Vencedores** e troféus exibidos na `PlayerCard`.
- **Retrospectivas (`src/lib/wrapped.ts`, `WrappedStories.tsx`):** períodos `monthly`, `quarterly`, `semiannual` e `annual`, separando Rolês e Viagens, Baladeiro, Furão, Panelinha, Rolês Clandestinos, Paparazzi, Convidado VIP e Foto do Período.
