// Service worker Bayiri : l'application s'ouvre sans réseau.
var VERSION = "bayiri-2026.12.17-6";
var LOCAL = ["./", "index.html", "livreur.html", "admin.html", "partenaire.html", "regles.html", "conditions.html", "diagnostic.html", "style.css", "firebase-config.js",
  "manifest.webmanifest", "manifest-livreur.webmanifest", "manifest-admin.webmanifest", "manifest-partenaire.webmanifest",
  "icon-192.png", "icon-512.png", "icon-livreur-192.png", "icon-admin-192.png", "icon-partenaire-192.png"];
var CDN = ["https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js", "https://www.gstatic.com/firebasejs/10.12.2/firebase-app-check-compat.js",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js", "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js",
  "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js", "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return Promise.all(LOCAL.map(function (u) { return c.add(u).catch(function () {}); })
      .concat(CDN.map(function (u) { return c.add(new Request(u, { mode: "no-cors" })).catch(function () {}); })));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET") return;
  var u = new URL(r.url);
  var cdn = (u.hostname === "www.gstatic.com" && u.pathname.indexOf("/firebasejs/") === 0) || u.hostname === "cdnjs.cloudflare.com";
  if (cdn) {
    // bibliothèques à version fixe : d'abord la copie du téléphone
    e.respondWith(caches.match(r).then(function (c) {
      return c || fetch(r).then(function (res) { var cp = res.clone(); caches.open(VERSION).then(function (k) { k.put(r, cp); }); return res; });
    }));
    return;
  }
  if (u.origin === self.location.origin) {
    // nos pages : d'abord le réseau (mises à jour immédiates), sinon la copie du téléphone
    e.respondWith(fetch(r).then(function (res) {
      if (res && res.ok) { var cp = res.clone(); caches.open(VERSION).then(function (k) { k.put(r, cp); }); }
      return res;
    }).catch(function () {
      return caches.match(r, { ignoreSearch: true }).then(function (c) { return c || caches.match("index.html"); });
    }));
  }
});
