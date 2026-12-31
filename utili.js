// Funzioni comuni a tutti gli esercizi.
export const MENO = "−";
export const caso = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
export const scegli = (lista) => lista[caso(0, lista.length - 1)];
export const mcd = (a, b) => (b ? mcd(b, a % b) : Math.abs(a));
export function mescola(lista) {
  const l = [...lista];
  for (let i = l.length - 1; i > 0; i--) { const j = caso(0, i); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
}
// 3.14 -> "3,14"  ·  -5 -> "−5"
export const num = (n) => String(Number(n.toFixed(4))).replace("-", MENO).replace(".", ",");
// 5 -> "+5"  ·  -5 -> "−5"
export const rel = (n) => (n > 0 ? "+" : "") + num(n);
export const par = (n) => "(" + rel(n) + ")";
// Un numero relativo diverso da zero, tra -max e +max
export const relativo = (max, min = 1) => caso(min, max) * (Math.random() < 0.5 ? -1 : 1);

// 83400 -> "1:23,4"  ·  senza decimi: "1:23"
export function durata(ms, decimi = true) {
  const d = Math.floor(ms / 100), m = Math.floor(d / 600), sec = String(Math.floor(d / 10) % 60).padStart(2, "0");
  return `${m}:${sec}` + (decimi ? "," + (d % 10) : "");
}
const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ESC[c]);
// Nei testi, {3/4} diventa una frazione scritta in verticale.
export const testo = (s) => esc(s).replace(/\{(\d*)\/(\d*)\}/g,
  (_, n, d) => `<span class="fraz" role="img" aria-label="${n} fratto ${d}"><span>${n || "&nbsp;"}</span><span>${d || "&nbsp;"}</span></span>`);
