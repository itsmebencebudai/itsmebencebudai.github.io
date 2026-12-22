const CACHE = "bence-portfolio-v20";
const CORE = [
  "/",
  "/index.html",
  "/manifest.webmanifest",
  "/assets/app-icon.svg",
  "/assets/site.css?v=20",
  "/assets/site.js?v=20",
  "/assets/ascii.js?v=20",
  "/assets/scenes.js?v=20",
  "/assets/stack.js?v=20",
  "/assets/work.js?v=20",
  "/assets/core.js?v=20",
  "/assets/projects.js?v=20",
  "/assets/projects.css?v=20",
  "/assets/desk.png?v=20",
  "/assets/clast.txt",
  "/projects/",
  "/projects/clast/",
  "/projects/systems/",
  "/projects/homelab/",
  "/changelog/"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(response => {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request).then(hit => hit || caches.match("/index.html")))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(hit => hit || fetch(request).then(response => {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(request, copy));
      return response;
    }))
  );
});
