const MEDIA_CACHE_NAME = "role-media-v1";
const MAX_CACHED_IMAGES = 80;

async function trimCache(cacheName, maxItems) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length > maxItems) {
    const excess = keys.length - maxItems;
    for (let i = 0; i < excess; i++) {
      await cache.delete(keys[i]);
    }
  }
}

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Cache First com atualização em background para imagens do Cloudflare R2
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  const isR2Image =
    url.hostname.endsWith(".r2.dev") &&
    (req.destination === "image" ||
      /\.(webp|png|jpe?g|gif|avif)$/i.test(url.pathname));

  if (!isR2Image) return;

  event.respondWith(
    caches.open(MEDIA_CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(req);

      const networkPromise = fetch(req)
        .then(async (response) => {
          if (response && response.ok) {
            await cache.put(req, response.clone());
            await trimCache(MEDIA_CACHE_NAME, MAX_CACHED_IMAGES);
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkPromise;
    })
  );
});

self.addEventListener("push", (event) => {
  if (!event.data) return;

  let payload = {
    title: "Role",
    body: "Nova atividade no grupo.",
    url: "/",
  };

  try {
    const parsed = event.data.json();
    payload = {
      title: parsed.title || payload.title,
      body: parsed.body || payload.body,
      url: parsed.url || payload.url,
    };
  } catch {
    payload.body = event.data.text() || payload.body;
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: "/icons/icon-192x192.png",
      badge: "/icons/icon-192x192.png",
      data: { url: payload.url },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "/";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if ("focus" in client) {
            client.navigate(targetUrl);
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
      })
  );
});
