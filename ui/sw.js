// Service worker for the web version: lets the app open offline and be
// installed. Only the app's own files are cached; calls to Edulink are never
// touched, so homework and the timetable always come fresh from Edulink.
"use strict";

const CACHE = "edl-v6";
const SHELL = [
  "./", "index.html", "styles.css", "boot.js", "model.js", "mock.js", "web-backend.js",
  "api.js", "app.js", "features.js", "play.js", "lessons.js", "learn-nn.js", "learn-model.js", "learn.js", "extras.js", "logo.png", "manifest.webmanifest", "fonts/bricolage-grotesque-latin.woff2", "fonts/bricolage-grotesque-latin-ext.woff2",
  "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png",
];

self.addEventListener("install", (ev) => {
  ev.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (ev) => {
  ev.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Network first, so a new version shows up straight away; the cache is only
// used when offline.
self.addEventListener("fetch", (ev) => {
  const url = new URL(ev.request.url);
  if (ev.request.method !== "GET" || url.origin !== self.location.origin) return;
  ev.respondWith(
    fetch(ev.request)
      .then((resp) => {
        if (resp.ok) { const copy = resp.clone(); caches.open(CACHE).then((c) => c.put(ev.request, copy)); }
        return resp;
      })
      .catch(() => caches.match(ev.request, { ignoreSearch: true }).then((r) => r || caches.match("index.html"))),
  );
});

// Clicking a reminder brings the app's window to the front.
self.addEventListener("notificationclick", (ev) => {
  ev.notification.close();
  ev.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    const w = list[0];
    return w ? w.focus() : self.clients.openWindow("./");
  }));
});
