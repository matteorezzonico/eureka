import { caso } from "./utili.js";
// Le caselline dall'1 al 10, chieste in quattro direzioni che si alternano.
// ▢ è il posto dove si scrive il risultato.
const TUTTE = [];
for (let a = 1; a <= 10; a++) for (let b = a; b <= 10; b++) {
  // quelle dell'1 e del 10 sono facili: escono più di rado
  TUTTE.push({ a, b, voce: `${a}×${b}`, base: a === 1 ? 0.15 : b === 10 ? 0.4 : 1 });
}
let recenti = [];
// Sceglie una coppia: quelle sbagliate più spesso escono di più, e nessuna si ripete per un bel po'.
function coppia(peso) {
  const libere = TUTTE.filter((x) => !recenti.includes(x.voce));
  const pesi = libere.map((x) => x.base * peso(x.voce));
  let k = Math.random() * pesi.reduce((s, x) => s + x, 0), i = 0;
  while (i < libere.length - 1 && (k -= pesi[i]) > 0) i++;
  const { a, b, voce } = libere[i];
  recenti = [...recenti, voce].slice(-24);
  return caso(0, 1) ? { a, b, voce } : { a: b, b: a, voce };
}
const direzione = (domanda, valore, aiuto) => (peso = () => 1) => {
  const { a, b, voce } = coppia(peso), c = a * b;
  return {
    domanda: domanda(a, b, c), voce,
    risposta: { modo: "numero", valore: valore(a, b), intero: true },
    aiuto: aiuto(a, b, c),
    soluzione: `${a} × ${b} = ${c}, quindi ${c} : ${a} = ${b} e ${c} : ${b} = ${a}`,
  };
};
export default {
  consegna: "Senza calcolatrice",
  alterna: true,
  tipi: {
    "a × b = ?": direzione((a, b) => `${a} × ${b} =`, (a, b) => a * b, (a, b) => `Prova a cambiare l'ordine: ${b} × ${a} dà lo stesso risultato.`),
    "a × ? = c": direzione((a, b, c) => `${a} × ▢ = ${c}`, (a, b) => b, (a, b, c) => `Quante volte ci vuole il ${a} per arrivare a ${c}?`),
    "c : ? = b": direzione((a, b, c) => `${c} : ▢ = ${b}`, (a) => a, (a, b, c) => `Girala così: quale numero per ${b} fa ${c}?`),
    "c : b = ?": direzione((a, b, c) => `${c} : ${b} =`, (a) => a, (a, b, c) => `Pensa alla casellina del ${b}: quale numero per ${b} fa ${c}?`),
  },
};
