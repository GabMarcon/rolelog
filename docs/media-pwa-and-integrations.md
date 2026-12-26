# Mídia (R2), PWA Offline, Push e Integrações

## 1. Cloudflare R2 (`src/lib/r2.ts`, `src/app/api/upload/presign/route.ts`, `src/hooks/useMediaUpload.ts`)
- **Fluxo de upload:** `POST /api/upload/presign` valida sessão Supabase (retorna `401` se anônimo), valida MIME (`image/*`, `video/mp4`, `video/webm`, `video/quicktime`) e limites (imagem até 5 MB, vídeo até 25 MB) e devolve `{ uploadUrl, publicUrl }`. O client envia via `PUT` direto no R2 com progresso XHR.
- **Compressão:** `useMediaUpload.ts` comprime fotos comuns para WebP (`maxWidthOrHeight: 1600`, `maxSizeMB: 0.35`, `useWebWorker: true`). **Exceção obrigatória:** figurinhas já exportadas em WebP transparente **não** passam pelo `browser-image-compression`.
- **Prefixos / Pastas no bucket:** `events/<eventId>/...`, `avatars/...`, `stickers/...`.
- **Limpeza automática de órfãos:** `extractR2KeyFromUrl` e `deleteR2Keys` (`DeleteObjectCommand` / `DeleteObjectsCommand`) são acionados ao:
  - Excluir um evento (`deleteEventAction` em `src/app/events/actions.ts`).
  - Trocar foto de perfil (`updateAvatarAction` em `src/app/profile/actions.ts`).
  - Excluir figurinha (`deleteStickerAction` em `src/app/stickers/actions.ts`).
- **Monitor de Armazenamento (`src/app/api/system/storage/route.ts` + `StorageUsageCard.tsx`):** lista objetos do R2 (`ListObjectsV2Command` paginado), soma tamanho por categoria (fotos, vídeos, figurinhas, avatares), consulta `supabase.rpc("get_db_size_bytes")` e compara com limites gratuitos (**10 GB R2** / **500 MB Supabase**). Resposta cacheada com `Cache-Control: private, max-age=300`.

## 2. Criador de Figurinhas IA (`src/components/stickers/StickerManagerDialog.tsx`, `src/lib/sticker-canvas.ts`)
- **Etapa 1 — Enquadramento:** `react-easy-crop` (aspect `1:1` + zoom) gera recorte `512x512` (`cropImageToBlob`) antes da IA.
- **Etapa 2 — Recorte e Acabamento:**
  - `@imgly/background-removal` é importado dinamicamente (`await import("@imgly/background-removal")`, `model: "isnet_quint8"`) apenas ao clicar em **Recortar fundo (IA)**, com fallback automático para modo Circular em caso de erro.
  - `renderFinalSticker` desenha em Canvas 2D (`512x512`, `image/webp` com alpha) nos modos `cutout`, `circle` ou `square` e opção de **borda branca contínua** (~14px).

## 3. Modo Offline, Service Worker e Web Push (`src/lib/offline-queue.ts`, `public/sw.js`, `src/lib/push.ts`)
- **Fila IndexedDB:** store `pending_uploads` (`id`, `eventId`, `fileName`, `fileType`, `mediaType`, `blob`, `createdAt`). Em `MediaGallery.tsx`, falhas de rede ou `!navigator.onLine` enfileiram mídias já comprimidas, exibem banner com botão **Sincronizar agora** e disparam sync automático no evento `window.addEventListener("online")`.
- **Service Worker (`public/sw.js`):** registrado automaticamente por `ServiceWorkerRegistrar.tsx` no layout raiz; liberado no `matcher` de `src/middleware.ts`.
  - Cache `role-media-v1`: estratégia Cache First + atualização em background para imagens `GET` vindas de `r2.dev` (limite de 80 itens mais recentes).
  - Listeners `push` e `notificationclick` para abrir a URL direto no PWA.
- **Web Push (`src/app/api/push/subscribe/route.ts`, `src/lib/push.ts`, `PushToggle.tsx`):** `sendPushToGroup(excludeUserId, payload)` dispara em background (removendo inscrições expiradas `410 Gone`) ao criar evento, abrir enquete Bora?, registrar pérola, enviar comentário no rolê ou cumprir desafio.

## 4. Mapas e Variáveis de Ambiente
- **Mapas (`RoleMap.tsx`, `RoleMapClient.tsx`):** carregado via `next/dynamic` (`ssr: false`) com tiles **CartoDB Dark Matter** e busca de coordenadas via **Nominatim (OpenStreetMap)** em `EventForm.tsx`.
- **Variáveis de ambiente (nunca commitar valores reais):**

| Variável | Escopo | Uso |
| :--- | :---: | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Público | Cliente Supabase SSR/Browser |
| `SUPABASE_SERVICE_ROLE_KEY` | Servidor | Cadastro Admin API (`email_confirm: true`) e disparo de Push |
| `NEXT_PUBLIC_INVITE_CODE` | Público | Código de convite para novos membros em `/login` |
| `R2_ACCOUNT_ID` / `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` / `R2_BUCKET_NAME` | Servidor | Cliente S3 Cloudflare R2 (`src/lib/r2.ts`) |
| `NEXT_PUBLIC_R2_PUBLIC_URL` | Público | URL pública das mídias R2 e extração de keys |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | Público / Servidor | Assinatura e disparo de Web Push (`web-push`) |
