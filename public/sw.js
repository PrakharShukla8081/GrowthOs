/*
 * GrowthOS service worker. It does two things:
 *   1. shows reminders sent by the server, and
 *   2. shows a simple "you're offline" page when a page can't be loaded.
 * It never stores pages, records or API answers, because those are private.
 */
const CACHE = "growthos-offline-v1";
const OFFLINE = "/offline";

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const page = await fetch(OFFLINE, { cache: "reload" });
      const html = await page.clone().text();
      await cache.put(OFFLINE, page);
      // The styles and scripts this one page needs.
      const assets = [...new Set(html.match(/\/_next\/static\/[^"'\\\s<>]+?\.(?:css|js)/g) ?? [])];
      await Promise.all(assets.map((url) => cache.add(url).catch(() => undefined)));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key.startsWith("growthos-") && key !== CACHE) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(async () => (await caches.match(OFFLINE)) ?? Response.error()));
  } else if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(fetch(request).catch(async () => (await caches.match(request)) ?? Response.error()));
  }
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data?.json() ?? {};
  } catch {
    // Not ours. A notification still has to be shown, or the browser may show its own.
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "GrowthOS", {
      body: data.body || "You have a new reminder.",
      tag: data.tag, // the same event replaces itself instead of stacking up
      icon: "/pwa/icon-192.png",
      badge: "/pwa/badge.png",
      data: { href: typeof data.href === "string" && /^\/app(\/|\?|$)/.test(data.href) ? data.href : "/app" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const href = new URL(event.notification.data?.href ?? "/app", self.location.origin).href;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const open = windows.find((w) => new URL(w.url).origin === self.location.origin);
      if (open) {
        await open.focus();
        if ("navigate" in open) await open.navigate(href).catch(() => self.clients.openWindow(href));
      } else await self.clients.openWindow(href);
    })(),
  );
});
