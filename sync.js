// Collegamento tra i dispositivi e promemoria. Senza server o senza codice l'app funziona lo stesso.
import { statoGrezzo, assorbi, quandoSalva } from "./progressi.js";
// L'indirizzo del Worker di Cloudflare (vedi cloudflare-worker.js). Non è un segreto: il segreto è il codice.
export const SERVER = "https://eureka.matteo-4a4.workers.dev";
const CHIAVE = "eureka-collegamento";

export function collegamento() {
  try { return JSON.parse(localStorage.getItem(CHIAVE)) || {}; } catch (e) { return {}; }
}
function ricordati(cosa) {
  try { localStorage.setItem(CHIAVE, JSON.stringify({ ...collegamento(), ...cosa })); } catch (e) { /* resta scollegato */ }
}
export const disponibile = () => !!SERVER;
export const collegato = () => !!(SERVER && collegamento().codice);

async function chiama(via, dati, codice = collegamento().codice) {
  const r = await fetch(SERVER + via, {
    method: "POST", body: JSON.stringify(dati), cache: "no-store", signal: AbortSignal.timeout?.(15000),
    headers: { Authorization: "Bearer " + encodeURIComponent(codice), "Content-Type": "application/json" },
  });
  const o = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(o.errore || "server");
  return o;
}

let inCorso = null, ancora = false;
// Manda i dati di questo dispositivo e prende quelli degli altri. Restituisce true se è cambiato qualcosa.
export function sincronizza(codice) {
  if (!SERVER || !(codice || collegamento().codice)) return Promise.resolve(false);
  if (inCorso) { ancora = true; return inCorso; }
  inCorso = (async () => {
    const o = await chiama("/sync", { stato: statoGrezzo(), dopo: codice ? 0 : collegamento().dopo || 0 }, codice);
    const cambiato = assorbi(o.altri);
    ricordati({ dopo: o.ora, chiave: o.chiave, ...(codice ? { codice } : {}) });
    return cambiato;
  })().finally(() => { inCorso = null; if (ancora) { ancora = false; presto(); } });
  return inCorso;
}
export const scollega = () => { try { localStorage.removeItem(CHIAVE); } catch (e) { /* niente da togliere */ } };

let timer = null, avvisa = () => {};
function presto(ms = 2500) {
  clearTimeout(timer);
  timer = setTimeout(() => sincronizza().then((c) => c && avvisa()).catch(() => {}), ms);
}
export function avvia(alCambio) {
  avvisa = alCambio;
  if (!SERVER) return;
  quandoSalva(() => { if (collegato()) presto(); });
  document.addEventListener("visibilitychange", () => presto(document.hidden ? 0 : 300));
  window.addEventListener("online", () => presto(300));
  presto(0);
}

// ---------- promemoria ----------
export const puoNotificare = () => "Notification" in window && "PushManager" in window && "serviceWorker" in navigator;
export const promemoriaDi = (idP) => collegamento().promemoria?.[idP] ?? null; // l'ora, o null
export async function attivaPromemoria(p, alle) {
  // il permesso va chiesto per primo, direttamente sul tocco
  if (await Notification.requestPermission() !== "granted") throw new Error("permesso");
  const reg = await navigator.serviceWorker.ready;
  const chiave = Uint8Array.from(atob(collegamento().chiave.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  let s = await reg.pushManager.getSubscription();
  s ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chiave });
  const o = await chiama("/promemoria", { disp: statoGrezzo().disp, profilo: p.id, nome: p.nome, attivo: true, alle, iscrizione: s.toJSON(), prova: true });
  if (!o.ok) throw new Error("invio");
  ricordati({ promemoria: { ...collegamento().promemoria, [p.id]: alle } });
}
export async function spegniPromemoria(p) {
  await chiama("/promemoria", { disp: statoGrezzo().disp, profilo: p.id, attivo: false });
  ricordati({ promemoria: { ...collegamento().promemoria, [p.id]: null } });
}
