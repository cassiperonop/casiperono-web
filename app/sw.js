/* Guarda la app para que funcione sin internet. Cambia VERSION al publicar cambios. */
const VERSION = "casi-v3";
const ARCHIVOS = ["./", "index.html", "app.js", "manifest.webmanifest", "favicon.svg",
  "icono-192.png", "icono-512.png", "icono-maskable-192.png", "icono-maskable-512.png", "apple-192.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Red primero (para recibir mejoras), y si no hay conexión, lo guardado.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then((r) => {
      const copia = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, copia)); return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match("index.html")))
  );
});
