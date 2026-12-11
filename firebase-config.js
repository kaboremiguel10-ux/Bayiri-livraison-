// ÉTAPE 1 : collez ici la configuration de votre projet Firebase (Paramètres du projet > Vos applications > Web)
var FIREBASE_CONFIG = {
  apiKey: "AIzaSyCgnlGJJSoWqPFLtWq_q8M9_Z2yNQiaHsE",
  authDomain: "bayiri-livraison.firebaseapp.com",
  projectId: "bayiri-livraison",
  appId: "1:983459636377:web:fd2f4d8b25d968d8940408"
};
// Lien d’invitation du groupe WhatsApp des livreurs (WhatsApp > groupe > Inviter via un lien). Laissez vide pour le masquer.
var GROUPE_WHATSAPP = "";
var db = null, auth = null;
try {
  if (FIREBASE_CONFIG.apiKey && window.firebase) {
    firebase.initializeApp(FIREBASE_CONFIG);
    db = firebase.firestore();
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
