/* Kuralagam service worker (CLAUDE.md §10). Same-origin GET only; versioned caches; old caches
 * deleted on activate; never caches opaque or non-OK responses; kill-switch via /sw-kill.json.
 * scripts/postbuild.ts fills in the version and precache list below and writes out/sw.js. */
const VERSION = "__VERSION__";
const PRECACHE = __PRECACHE__;
const SHELL = `kuralagam-shell-${VERSION}`;
const PAGES = `kuralagam-pages-${VERSION}`;
const DATA = "kuralagam-data-v1"; // language packs survive releases; entries revalidate in the background
const KEEP = new Set([SHELL, PAGES, DATA]);
const KILL_CHECK_MS = 60 * 60 * 1000;
let lastKillCheck = 0;

self.addEventListener("install", (event) => {
  event.waitUntil(
    killed()
      .then((stop) => {
        if (stop) throw new Error("kill switch is on");
        return caches.open(SHELL);
      })
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("kuralagam-") && !KEEP.has(k))
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

// Only complete (200) same-origin responses: never partial (206) audio ranges, errors or opaque.
const cacheable = (res) => res && res.status === 200 && res.type === "basic";

async function put(cacheName, request, response) {
  if (!cacheable(response)) return;
  const cache = await caches.open(cacheName);
  await cache.put(request, response.clone());
}

async function killed() {
  try {
    const res = await fetch("/sw-kill.json", { cache: "no-store" });
    return res.ok && (await res.json())?.kill === true;
  } catch {
    return false; // offline: try again later
  }
}

async function killSwitch() {
  const now = Date.now();
  if (now - lastKillCheck < KILL_CHECK_MS) return;
  lastKillCheck = now;
  if (!(await killed())) return;
  const keys = await caches.keys();
  await Promise.all(keys.filter((k) => k.startsWith("kuralagam-")).map((k) => caches.delete(k)));
  await self.registration.unregister();
}

/** Links inside the app fetch route data, not pages, so the page itself is stored on request. */
async function storePage(path) {
  const cache = await caches.open(PAGES);
  if (await cache.match(path)) return;
  try {
    await put(PAGES, path, await fetch(path));
  } catch {
    /* offline: nothing to store */
  }
}

async function pageStrategy(request) {
  try {
    const res = await fetch(request);
    await put(PAGES, request, res);
    return res;
  } catch {
    const cached = await caches.match(request, { ignoreSearch: true });
    return cached || (await caches.match("/offline")) || Response.error();
  }
}

async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const res = await fetch(request);
  await put(cacheName, request, res);
  return res;
}

async function networkFirst(request) {
  try {
    const res = await fetch(request);
    await put(SHELL, request, res);
    return res;
  } catch {
    return (await caches.match(request)) || Response.error();
  }
}

async function staleWhileRevalidate(request) {
  const cached = await caches.match(request);
  const network = fetch(request)
    .then(async (res) => {
      await put(DATA, request, res);
      return res;
    })
    .catch(() => cached || Response.error());
  return cached || network;
}

self.addEventListener("message", (event) => {
  const { type, path } = event.data ?? {};
  if (type !== "visited" || typeof path !== "string" || !/^\/(?!\/)[\w/-]*$/u.test(path)) return;
  event.waitUntil(storePage(path));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  // Media range requests (seeking in <audio>) go straight to the network.
  if (request.headers.has("range")) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/sw-kill.json" || url.pathname === "/sw.js") return;

  if (request.mode === "navigate") {
    event.waitUntil(killSwitch());
    event.respondWith(pageStrategy(request));
  } else if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.endsWith(".woff2")
  ) {
    event.respondWith(cacheFirst(request, SHELL));
  } else if (url.pathname.startsWith("/data/")) {
    event.respondWith(staleWhileRevalidate(request));
  } else if (PRECACHE.includes(url.pathname)) {
    event.respondWith(networkFirst(request)); // theme script, manifest, favicon
  }
});
