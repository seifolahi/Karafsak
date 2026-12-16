"use strict";

const CACHE_NAME = "karafs-food-log-shell-v110";
const SHELL_FILES = [
  "./",
  "./index.html",
  "./styles.css?v=2026-1215-09",
  "./exercise-catalog.js?v=2026-1214-05",
  "./app.js?v=2026-1215-10",
  "./assistant.js?v=2026-1215-10",
  "./manifest.webmanifest?v=2026-1215-09",
  "./icon.svg?v=2026-1213-18",
  "./app-icon.png?v=2026-1213-18",
  "./meals.webp?v=2026-1213-18",
  "./food-catalog.json?v=2026-1213-12",
  "./fonts/iran-yekan/IRANYekanWebRegular.woff2",
  "./fonts/iran-yekan/IRANYekanWebMedium.woff2",
  "./fonts/iran-yekan/IRANYekanWebBold.woff2",
  "./fonts/iran-yekan/IRANYekanWebExtraBold.woff2",
];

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
