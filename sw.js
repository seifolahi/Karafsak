"use strict";

const CACHE_NAME = "karafs-food-log-shell-v59";
const SHELL_FILES = ["./", "./index.html", "./styles.css?v=2026-1202-09", "./app.js?v=2026-1202-09", "./manifest.webmanifest?v=2026-1202-09", "./icon.svg?v=2026-1202-09", "./food-catalog.json?v=2026-1202-09"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.endsWith("/vosk-model-small-fa-0.42.tar.gz")) {
    event.respondWith(streamVoskModelArchive(request.url));
    return;
  }
  if (request.mode === "navigate") {
    event.respondWith(fetch(request, { cache: "no-cache" }).catch(async () =>
      (await caches.match(request)) ?? (await caches.match("./index.html")) ?? Response.error()));
    return;
  }
  event.respondWith(caches.match(request).then(cached => {
    if (cached) return cached;
    return fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    }).catch(() => Response.error());
  }));
});

function streamVoskModelArchive(archiveUrl) {
  const baseUrl = new URL(".", archiveUrl);
  const parts = ["vosk-model-small-fa-0.42.tar.gz.part-00", "vosk-model-small-fa-0.42.tar.gz.part-01", "vosk-model-small-fa-0.42.tar.gz.part-02"];
  const body = new ReadableStream({
    async start(controller) {
      try {
        for (const part of parts) {
          const response = await fetch(new URL(part, baseUrl));
          if (!response.ok || !response.body) throw new Error(`Model download failed (${response.status})`);
          const reader = response.body.getReader();
          try {
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              controller.enqueue(value);
            }
          } finally {
            reader.releaseLock();
          }
        }
        controller.close();
      } catch (error) {
        controller.error(error);
      }
    }
  });
  return new Response(body, { headers: { "Content-Type": "application/gzip", "Cache-Control": "no-store" } });
}
