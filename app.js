"use strict";

const CHIAVE = "mala-counter";
const GRANI = 108;
const OBIETTIVO = 1000;
const $ = (id) => document.getElementById(id);

// prima: mala fatti prima di usare l'app; giorni: { "AAAA-MM-GG": mala }
const vuoto = () => ({ versione: 1, prima: 0, grano: 0, giorni: {} });

const intero = (v, max) => (Number.isInteger(v) && v >= 0 && v <= max ? v : null);

// Restituisce dati validi, oppure null se il contenuto non è un backup di questa app.
function valida(d) {
  if (!d || d.versione !== 1 || typeof d.giorni !== "object" || d.giorni === null) return null;
  const prima = intero(d.prima, 100000);
  const grano = intero(d.grano, GRANI - 1);
  if (prima === null || grano === null) return null;
  const giorni = {};
  for (const [k, v] of Object.entries(d.giorni)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || intero(v, 1000) === null) return null;
    if (v > 0) giorni[k] = v;
  }
  return { versione: 1, prima, grano, giorni };
}

function leggi() {
  let testo = null;
  try {
    testo = localStorage.getItem(CHIAVE);
    if (testo === null) return vuoto();
    const d = valida(JSON.parse(testo));
    if (d) return d;
  } catch (e) { /* gestito sotto */ }
  // Dati illeggibili: se ne conserva una copia prima di ripartire.
  try { if (testo) localStorage.setItem(CHIAVE + "-illeggibile", testo); } catch (e) {}
  return vuoto();
}

let dati = leggi();
let precedente = null;

const chiaveGiorno = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const daChiave = (k) => { const [a, m, g] = k.split("-").map(Number); return new Date(a, m - 1, g, 12); };
const totale = () => dati.prima + Object.values(dati.giorni).reduce((s, n) => s + n, 0);
const numero = (n) => n.toLocaleString("it-IT", { maximumFractionDigits: 1 });

function avvisa(testo) { $("avviso").textContent = testo; }

function salva() {
  try {
    localStorage.setItem(CHIAVE, JSON.stringify(dati));
    return true;
  } catch (e) {
    avvisa("Il browser non permette di salvare. Esci dalla navigazione privata.");
    return false;
  }
}

function cambia(modifica) {
  precedente = JSON.stringify(dati);
  avvisa("");
  modifica();
  salva();
  disegna();
}

function aggiungiMala() {
  const k = chiaveGiorno();
  dati.giorni[k] = (dati.giorni[k] || 0) + 1;
}

function festeggia() {
  const t = totale();
  if (navigator.vibrate) navigator.vibrate([80, 60, 80]);
  if (t === OBIETTIVO) avvisa("Hai raggiunto i 1000 mala.");
  else if (t % 100 === 0) avvisa(`Mala completato: sei a ${numero(t)}.`);
  else avvisa("Mala completato.");
}

function contaGrano() {
  let finito = false;
  cambia(() => {
    dati.grano += 1;
    if (dati.grano === GRANI) { dati.grano = 0; aggiungiMala(); finito = true; }
  });
  if (finito) festeggia();
  else if (navigator.vibrate) navigator.vibrate(12);
}

// Anello: 108 grani più il grano guru in alto, con il fiocco.
const NS = "http://www.w3.org/2000/svg";
function forma(tipo, attributi) {
  const el = document.createElementNS(NS, tipo);
  for (const [k, v] of Object.entries(attributi)) el.setAttribute(k, v);
  $("anello").appendChild(el);
  return el;
}
const grani = [];
for (let i = 0; i < GRANI; i++) {
  const a = ((i + 1.5) / (GRANI + 2)) * 2 * Math.PI - Math.PI / 2;
  grani.push(forma("circle", { cx: 200 + 182 * Math.cos(a), cy: 248 + 182 * Math.sin(a), r: 4.6, class: "bead" }));
}
forma("path", { d: "M200 54 L200 40 M200 40 L188 8 M200 40 L200 4 M200 40 L212 8", class: "filo" });
forma("circle", { cx: 200, cy: 66, r: 12, class: "guru" });

for (let i = 0; i < 10; i++) $("cammino").appendChild(document.createElement("i"));

function ritmo() {
  const chiavi = Object.keys(dati.giorni).sort();
  if (!chiavi.length) return null;
  const oggi = daChiave(chiaveGiorno());
  const fa = (k) => Math.round((oggi - daChiave(k)) / 86400000);
  const giorni = Math.min(30, Math.max(1, fa(chiavi[0]) + 1));
  const somma = chiavi.filter((k) => fa(k) >= 0 && fa(k) < 30).reduce((s, k) => s + dati.giorni[k], 0);
  return { media: somma / giorni, giorni };
}

function mostraQuanti() { $("quanti").value = dati.giorni[$("giorno").value] || 0; }

function disegna() {
  const t = totale();
  $("totale").textContent = numero(t);
  $("grano").textContent = `grano ${dati.grano} di ${GRANI}`;
  $("tocca").setAttribute("aria-label",
    `Conta un grano. ${t} mala su ${OBIETTIVO}, grano ${dati.grano} di ${GRANI}.`);
  grani.forEach((g, i) => g.classList.toggle("on", i < dati.grano));
  $("annulla").disabled = precedente === null;

  [...$("cammino").children].forEach((c, i) =>
    c.style.setProperty("--pieno", Math.max(0, Math.min(100, t - i * 100)) + "%"));
  $("cammino").setAttribute("aria-label", `${t} mala su ${OBIETTIVO}`);
  $("mancano").textContent = t >= OBIETTIVO
    ? "Traguardo raggiunto."
    : `Mancano ${numero(OBIETTIVO - t)} mala. Ogni tacca ne vale 100.`;

  $("oggi").textContent = `${numero(dati.giorni[chiaveGiorno()] || 0)} mala`;
  const r = ritmo();
  $("media").textContent = r && r.media > 0 ? `${numero(r.media)} mala al giorno` : "ancora nessuna";
  let previsione = "servono 7 giorni di pratica";
  if (t >= OBIETTIVO) previsione = "raggiunto";
  else if (r && r.giorni >= 7 && r.media > 0) {
    const fine = new Date();
    fine.setDate(fine.getDate() + Math.ceil((OBIETTIVO - t) / r.media));
    previsione = fine.toLocaleDateString("it-IT", { month: "long", year: "numeric" });
  }
  $("previsione").textContent = previsione;

  const recenti = Object.keys(dati.giorni).sort().reverse().slice(0, 14);
  $("storico").replaceChildren(...recenti.map((k) => {
    const li = document.createElement("li");
    const data = document.createElement("span");
    data.textContent = daChiave(k).toLocaleDateString("it-IT", { weekday: "short", day: "numeric", month: "long", year: "numeric" });
    const n = document.createElement("span");
    n.textContent = `${dati.giorni[k]} mala`;
    li.append(data, n);
    return li;
  }));
  if (!recenti.length) {
    const li = document.createElement("li");
    li.textContent = "Il primo mala che completi comparirà qui.";
    $("storico").replaceChildren(li);
  }
  if (document.activeElement !== $("prima")) $("prima").value = dati.prima;
  if (document.activeElement !== $("quanti")) mostraQuanti();
}

$("tocca").addEventListener("click", contaGrano);
$("intero").addEventListener("click", () => { cambia(aggiungiMala); festeggia(); });
$("annulla").addEventListener("click", () => {
  if (precedente === null) return;
  dati = JSON.parse(precedente);
  precedente = null;
  avvisa("Ultima modifica annullata.");
  salva();
  disegna();
});

$("giorno").max = $("giorno").value = chiaveGiorno();
$("giorno").addEventListener("change", mostraQuanti);
$("fGiorno").addEventListener("submit", (e) => {
  e.preventDefault();
  const k = $("giorno").value, n = Number($("quanti").value);
  cambia(() => { if (n > 0) dati.giorni[k] = n; else delete dati.giorni[k]; });
  avvisa("Giorno salvato.");
});
$("fPrima").addEventListener("submit", (e) => {
  e.preventDefault();
  cambia(() => { dati.prima = Number($("prima").value); });
  avvisa("Numero salvato.");
});

$("esporta").addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(dati, null, 2)], { type: "application/json" }));
  a.download = `mala-backup-${chiaveGiorno()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
$("importa").addEventListener("click", () => $("file").click());
$("file").addEventListener("change", async () => {
  const f = $("file").files[0];
  $("file").value = "";
  if (!f) return;
  let nuovo = null;
  try { nuovo = valida(JSON.parse(await f.text())); } catch (e) {}
  if (!nuovo) { avvisa("Questo file non è un backup di Mala Counter."); return; }
  if (!confirm("Sostituire i dati attuali con quelli del backup?")) return;
  cambia(() => { dati = nuovo; });
  avvisa("Backup ripristinato.");
});

// Barra spaziatrice: un grano, quando non si sta usando un altro controllo.
document.addEventListener("keydown", (e) => {
  if (e.code === "Space" && !e.repeat && e.target === document.body) { e.preventDefault(); contaGrano(); }
});
// Un'altra scheda ha modificato i dati, oppure è cambiato il giorno.
addEventListener("storage", (e) => { if (e.key === CHIAVE) { dati = leggi(); precedente = null; disegna(); } });
document.addEventListener("visibilitychange", () => {
  if (document.hidden) return;
  $("giorno").max = chiaveGiorno();
  disegna();
});

disegna();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
