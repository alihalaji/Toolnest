/* Toolnest service worker — installable + offline.
   Bump CACHE_VERSION on any deploy that changes the app shell; the
   versioned cache is wiped on activate, so old files can never linger.
   Fetch strategy (the deploy-safety rule):
   - navigation + .js + .json + .css: NETWORK FIRST, cache as fallback.
     A push therefore reaches users on their next visit — a stale
     tools.json or app.js is never served when the network is up.
   - images / fonts / wasm / manifest: stale-while-revalidate.
   - cross-origin GET (CDN libraries): stale-while-revalidate, so tools
     keep working offline once loaded. */
var CACHE_VERSION = "toolnest-v2";
var CORE = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "assets/icons/icon.svg",
  "assets/icons/icon-maskable.svg",
  "assets/css/main.css",
  "assets/js/data.js",
  "assets/js/i18n.js",
  "assets/js/app.js",
  "assets/js/shared.js",
  "assets/js/tools-shared.js",
  "assets/js/tools/text.js",
  "assets/js/tools/data.js",
  "assets/js/tools/developer.js",
  "assets/js/tools/utilities.js",
  "assets/js/tools/images.js",
  "assets/js/tools/pdf.js",
  "assets/js/tools/files.js",
  "assets/js/tools/design.js",
  "assets/js/tools/business.js",
  "assets/js/tools/social.js",
  "assets/js/tools/security.js",
  "assets/js/tools/media.js",
  "assets/js/tools/leap-ocr.js",
  "assets/js/tools/leap-heic.js",
  "assets/js/tools/leap-resume.js",
  "assets/js/tools/leap-batch.js",
  "assets/js/lang-picker.js",
  "assets/js/scale.js"
];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE_VERSION).then(function (c) { return c.addAll(CORE); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE_VERSION; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("message", function (e) {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});

function isNetFirst(url) {
  if (url.pathname === "/" || url.pathname.endsWith("/index.html")) return true;
  return /\.(js|json|css)$/.test(url.pathname);
}

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  // Navigations are network-first with the cached shell as offline fallback.
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE_VERSION).then(function (c) { c.put("index.html", copy); });
        return res;
      }).catch(function () {
        return caches.match("index.html", { ignoreSearch: true });
      })
    );
    return;
  }
  if (url.origin === self.location.origin && isNetFirst(url)) {
    // Network-first: a new deploy reaches users on the next visit.
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && (res.ok || res.type === "opaque")) {
          var copy = res.clone();
          caches.open(CACHE_VERSION).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return caches.match(req, { ignoreSearch: true }); })
    );
    return;
  }
  // Everything else (same-origin media/fonts/wasm + cross-origin CDN libs):
  // stale-while-revalidate — instant offline, fresh in the background.
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (cached) {
      var net = fetch(req).then(function (res) {
        if (res && (res.ok || res.type === "opaque")) {
          var copy = res.clone();
          caches.open(CACHE_VERSION).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return cached; });
      return cached || net;
    })
  );
});
