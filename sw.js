// Guarda uma cópia do app no aparelho para abrir sem internet.
// Keeps a copy of the app on the device so it opens with no internet.
//
// O nome do cache leva VERSION: cada versão tem a sua própria cópia.
// The cache name carries VERSION: each version has its own copy.
const PREFIX = "lucro-do-frete-";
const VERSION = "4";
const CACHE = PREFIX + VERSION;

const FILES = [
  "./",
  "css/styles.css",
  "js/app.js",
  "js/calc.js",
  "js/db.js",
  "js/i18n.js",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  // "reload" ignora o cache comum do navegador / skips the ordinary browser cache
  const requests = FILES.map((file) => new Request(file, { cache: "reload" }));
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(requests))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  // Apaga só as cópias antigas deste app / Deletes only this app's old copies
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith(PREFIX) && key !== CACHE).map((key) => caches.delete(key)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) { return; }
  const key = request.mode === "navigate" ? "./" : request;
  event.respondWith(
    caches.open(CACHE)
      .then((cache) => cache.match(key))
      .then((cached) => cached ?? fetch(request)),
  );
});
