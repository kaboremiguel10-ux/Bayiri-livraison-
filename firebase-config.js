// ÉTAPE 1 : collez ici la configuration de votre projet Firebase (Paramètres du projet > Vos applications > Web)
var FIREBASE_CONFIG = {
  apiKey: "AIzaSyCgnlGJJSoWqPFLtWq_q8M9_Z2yNQiaHsE",
  authDomain: "bayiri-livraison.firebaseapp.com",
  projectId: "bayiri-livraison",
  appId: "1:983459636377:web:fd2f4d8b25d968d8940408"
};
// Lien d’invitation du groupe WhatsApp des livreurs (WhatsApp > groupe > Inviter via un lien). Laissez vide pour le masquer.
var GROUPE_WHATSAPP = "";
// Protection contre les faux envois (facultatif) : clé reCAPTCHA v3 de Firebase > App Check. Laissez vide au début.
var APPCHECK_SITE_KEY = "";
var db = null, auth = null;
try {
  if (FIREBASE_CONFIG.apiKey && window.firebase) {
    firebase.initializeApp(FIREBASE_CONFIG);
    if (APPCHECK_SITE_KEY && firebase.appCheck) firebase.appCheck().activate(APPCHECK_SITE_KEY, true);
    db = firebase.firestore();
    // Certains réseaux mobiles bloquent le flux temps réel : on bascule automatiquement sur une connexion plus simple.
    db.settings({ experimentalAutoDetectLongPolling: true, merge: true });
    db.enablePersistence({ synchronizeTabs: true }).catch(function () {});
    auth = firebase.auth();
  }
} catch (e) { console.error(e); }

function $(id) { return document.getElementById(id); }
function propre(s, max) { return String(s).replace(/[\u0000-\u0008\u000B-\u001F\u007F<>]/g, "").trim().slice(0, max || 200); }
function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
function lien(txt, href, cls) { var a = el("a", cls || "btn o", txt); a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer"; return a; }
function carteUrl(u) { return /^https:\/\/www\.google\.com\/maps\?q=-?[0-9.]+,-?[0-9.]+$/.test(u || "") ? u : ""; }
function telHref(t) { return "tel:" + String(t || "").replace(/[^0-9+]/g, ""); }
function quand(ts) { return ts && ts.toDate ? ts.toDate().toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "à l’instant"; }
var STATUTS = { nouvelle: "Nouvelle", assignee: "Assignée", en_cours: "En cours", livree: "Livrée", annulee: "Annulée" };
function badge(s) { return el("span", "badge " + (s === "livree" ? "v" : s === "nouvelle" ? "o" : ""), STATUTS[s] || s); }
function manque(zone) {
  if (auth) return false;
  zone.textContent = "Configuration Firebase manquante : renseignez firebase-config.js.";
  zone.hidden = false; return true;
}

// ---- Application installée : détection et bouton d'installation ----
var STANDALONE = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
if (STANDALONE) document.documentElement.className += " app";
function installateur(btnId, tipId) {
  if ("serviceWorker" in navigator) window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  var btn = document.getElementById(btnId), tip = document.getElementById(tipId), faq = document.getElementById("faqInstall"), invite = null, K = "bayiri_inst_" + btnId;
  function lu() { try { return localStorage.getItem(K); } catch (e) { return null; } }
  function ecrire() { try { localStorage.setItem(K, "1"); } catch (e) {} }
  if (STANDALONE) { ecrire(); if (faq) faq.hidden = true; return; }
  if (/iphone|ipad|ipod/i.test(navigator.userAgent) && !lu() && tip) tip.hidden = false;
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); invite = e; if (!lu() && btn) btn.hidden = false; });
  window.addEventListener("appinstalled", function () { ecrire(); if (btn) btn.hidden = true; if (tip) tip.hidden = true; });
  if (btn) btn.addEventListener("click", function () {
    if (!invite) return;
    invite.prompt();
    invite.userChoice.then(function (r) { if (r && r.outcome === "accepted") ecrire(); btn.hidden = true; });
    invite = null;
  });
  var x = tip && tip.querySelector("button");
  if (x) x.addEventListener("click", function () { tip.hidden = true; ecrire(); });
}

function sha(t) {
  return crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)).then(function (b) {
    return Array.prototype.map.call(new Uint8Array(b), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
  });
}

function reduire(f, max, q) {
  return new Promise(function (ok, ko) {
    var r = new FileReader();
    r.onload = function () {
      var i = new Image();
      i.onload = function () {
        var k = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement("canvas");
        c.width = Math.round(i.width * k); c.height = Math.round(i.height * k);
        c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); ok(c.toDataURL("image/jpeg", q));
      };
      i.onerror = ko; i.src = r.result;
    };
    r.onerror = ko; r.readAsDataURL(f);
  });
}

function miniCarte(titre, url) {
  var box = el("div"), m = /q=(-?[0-9.]+),(-?[0-9.]+)$/.exec(carteUrl(url) || "");
  if (!m) return box;
  var lat = +m[1], lng = +m[2], ouvert = false;
  var b = el("button", "btn o sm", "🗺️ " + titre + " sur la carte"); b.type = "button";
  b.addEventListener("click", function () {
    ouvert = !ouvert;
    Array.prototype.forEach.call(box.querySelectorAll("iframe"), function (x) { x.remove(); });
    if (ouvert) {
      var f = el("iframe");
      f.src = "https://www.openstreetmap.org/export/embed.html?bbox=" + [lng - 0.004, lat - 0.003, lng + 0.004, lat + 0.003].join("%2C") + "&layer=mapnik&marker=" + lat + "%2C" + lng;
      f.style.cssText = "width:100%;height:220px;border:0;border-radius:10px;margin-top:6px"; f.setAttribute("loading", "lazy"); box.appendChild(f);
    }
  });
  box.insertBefore(b, box.firstChild); return box;
}

// ---- Alertes (ntfy), ouverture du service ----
var NTFY = "", SERVICE = { ouvert: true, auto: false, debut: 7, fin: 22, msg: "" };
function alerteAdmin(titre, texte) {
  if (!NTFY) return;
  try { fetch("https://ntfy.sh/" + encodeURIComponent(NTFY) + "?title=" + encodeURIComponent(titre) + "&priority=high&tags=bell", { method: "POST", body: texte || titre }).catch(function () {}); } catch (e) {}
}
function serviceOuvert() {
  if (SERVICE.ouvert === false) return false;
  if (SERVICE.auto) {
    var h = new Date().getHours();
    return SERVICE.debut <= SERVICE.fin ? (h >= SERVICE.debut && h < SERVICE.fin) : (h >= SERVICE.debut || h < SERVICE.fin);
  }
  return true;
}
function chargerPublic(apres) {
  if (!db) return;
  db.collection("config").doc("public").get().then(function (d) {
    if (d.exists) {
      var x = d.data();
      NTFY = x.ntfyTopic || "";
      SERVICE = { ouvert: x.ouvert !== false, auto: !!x.auto, debut: typeof x.debut === "number" ? x.debut : 7, fin: typeof x.fin === "number" ? x.fin : 22, msg: x.msgFerme || "" };
    }
    if (apres) apres();
  }).catch(function () { if (apres) apres(); });
}

// ---- Version affichée en bas de chaque page (pour vérifier que la mise à jour est en ligne) ----
var VERSION = "2026.12.22-4";
document.addEventListener("DOMContentLoaded", function () {
  var p = document.createElement("p"); p.className = "note"; p.style.cssText = "text-align:center;margin:18px 0 8px";
  p.textContent = "Version " + VERSION; document.body.appendChild(p);
});
// Utilise la session déjà ouverte (client sécurisé, etc.) avant d'en créer une anonyme.
function connexionClient() {
  return new Promise(function (ok) { var off = auth.onAuthStateChanged(function (u) { off(); ok(u); }); })
    .then(function (u) { return u ? { user: u } : auth.signInAnonymously(); });
}

// ---- Bandeau « hors connexion » ----
(function () {
  var b = document.createElement("div");
  b.textContent = "📴 Hors connexion : vos actions seront envoyées au retour du réseau";
  b.style.cssText = "position:fixed;left:8px;right:8px;top:calc(8px + env(safe-area-inset-top,0px));z-index:70;background:#c0392b;color:#fff;padding:8px 12px;border-radius:12px;font:600 .8rem system-ui,sans-serif;text-align:center;display:none";
  function maj() { b.style.display = navigator.onLine ? "none" : "block"; }
  document.addEventListener("DOMContentLoaded", function () { document.body.appendChild(b); maj(); });
  window.addEventListener("online", maj); window.addEventListener("offline", maj);
})();

// Liens de position acceptés (cartes connues uniquement)
function lienCarte(u) {
  return /^https:\/\/(maps\.app\.goo\.gl|goo\.gl|g\.co|(www\.)?google\.[a-z.]+|maps\.google\.[a-z.]+|www\.openstreetmap\.org|maps\.apple\.com|(www\.)?waze\.com)\//.test(u || "") ? u : "";
}
