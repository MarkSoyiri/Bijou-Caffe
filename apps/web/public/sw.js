const CACHE_NAME = "bijou-caffe-v10";
const PRECACHE_URLS = ["/", "/pwa-splash.jpg", "/icons/icon-192x192.png", "/icons/icon-512x512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim()).then(() =>
      self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
        clients.forEach((client) => client.postMessage({ type: "SW_ACTIVATED" }));
      })
    )
  );
});

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    try {
      payload = { title: "Bijou Caffe", body: event.data ? event.data.text() : "You have a new update." };
    } catch {
      payload = { title: "Bijou Caffe", body: "You have a new update." };
    }
  }
  const title = payload.title || "Bijou Caffe";
  const body = payload.body || "You have a new order update.";
  const url = payload.url || "/notifications";
  const tag = payload.tag || (payload.orderReference ? `bijou-order-${payload.orderReference}` : undefined);
  event.waitUntil((async () => {
    try {
      // Avoid duplicate visible notification when the app is already focused (socket/in-app handles it).
      const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const hasFocused = clients.some((c) => c.visibilityState === "visible" && c.focused);
      const isTestPush = payload?.type === "TEST_PUSH" || (typeof tag === "string" && tag.startsWith("bijou-test-"));
      if (hasFocused && !isTestPush) {
        clients.forEach((c) => { try { c.postMessage({ type: "PUSH_RECEIVED", payload: { title, body, url, tag } }); } catch {} });
        return;
      }
    } catch {
      // If client inspection fails, still show the notification.
    }
    await self.registration.showNotification(title, {
      body,
      icon: "/icons/icon-192x192.png",
      badge: "/icons/icon-192x192.png",
      data: { url, ...payload },
      tag,
      renotify: Boolean(tag),
      silent: false,
      vibrate: [120, 60, 120],
      requireInteraction: false,
    });
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const rawUrl = (event.notification.data && event.notification.data.url) || "/notifications";
  const targetUrl = new URL(rawUrl, self.location.origin).href;
  event.waitUntil((async () => {
    const clientList = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of clientList) {
      if (client.url.startsWith(self.location.origin) && "focus" in client) {
        try { await client.navigate(targetUrl); } catch {}
        return client.focus();
      }
    }
    if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
    return undefined;
  })());
});

function offlineNavigationResponse() {
  return new Response(
    "<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>Bijou Caffe</title></head><body style='font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;padding:2rem;line-height:1.5'><h1>Connection issue</h1><p>We couldn’t load this page right now. Please check your connection and try again.</p></body></html>",
    { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } }
  );
}

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  // Never cache API traffic: responses are session-specific and must always
  // reflect the current auth state (otherwise stale 200/401s bounce users).
  if (url.pathname.startsWith("/api/")) return;

  // Network-first for navigations/HTML so updates are picked up.
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(event.request);
          if (cached) return cached;
          const fallback = await caches.match("/");
          if (fallback) return fallback;
          return offlineNavigationResponse();
        })
    );
    return;
  }

  // Stale-while-revalidate for same-origin static assets.
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const network = fetch(event.request)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached || Response.error());
      return cached || network;
    })
  );
});

self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil((async () => {
    try {
      const oldSub = event.oldSubscription;
      const oldEndpoint = oldSub && oldSub.endpoint ? oldSub.endpoint : null;
      let newSub = event.newSubscription || null;
      if (!newSub) {
        // Best-effort resubscribe using server VAPID key.
        const keyRes = await fetch("/api/v1/notifications/push/vapid-public-key", { credentials: "include" });
        if (keyRes.ok) {
          const data = await keyRes.json().catch(() => ({}));
          const publicKey = data && (data.publicKey || (data.data && data.data.publicKey));
          if (publicKey) {
            const padding = "=".repeat((4 - (String(publicKey).length % 4)) % 4);
            const base64 = (String(publicKey) + padding).replace(/-/g, "+").replace(/_/g, "/");
            const raw = atob(base64);
            const appServerKey = new Uint8Array(raw.length);
            for (let i = 0; i < raw.length; i += 1) appServerKey[i] = raw.charCodeAt(i);
            newSub = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: appServerKey });
          }
        }
      }
      if (!newSub) return;
      const json = newSub.toJSON ? newSub.toJSON() : {};
      const body = {
        endpoint: newSub.endpoint,
        keys: { p256dh: json?.keys?.p256dh, auth: json?.keys?.auth },
        expirationTime: newSub.expirationTime ?? null,
        oldEndpoint,
      };
      if (!body.endpoint || !body.keys.p256dh || !body.keys.auth) return;
      await fetch("/api/v1/notifications/push/subscribe", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }).catch(() => undefined);
    } catch {
      // Client will attempt re-sync next time the app is opened.
    }
  })());
});
