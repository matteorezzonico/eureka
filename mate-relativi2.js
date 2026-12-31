import { relativo, caso, rel, par } from "./utili.js";
const SEGNI = "Segni uguali: il risultato è positivo. Segni diversi: il risultato è negativo.";
const es = (domanda, valore, aiuto) => ({ domanda: domanda + " =", risposta: { modo: "numero", valore, segno: true }, aiuto, soluzione: `${domanda} = ${rel(valore)}` });
export default {
  consegna: "Calcola, attento al segno",
  tipi: {
    "moltiplicazioni": () => { const a = relativo(12, 2), b = relativo(10, 2); return es(`${par(a)} · ${par(b)}`, a * b, SEGNI); },
    "divisioni": () => { const a = relativo(12, 2), b = relativo(10, 2); return es(`${par(a * b)} : ${par(b)}`, a, SEGNI); },
    "quadrati": () => { const a = relativo(12, 2); return es(`${par(a)}²`, a * a, `Il quadrato è il numero moltiplicato per sé stesso: ${par(a)} · ${par(a)}.`); },
    "due operazioni": () => {
      const a = relativo(9, 2), b = relativo(9, 2), c = relativo(20, 2);
      return caso(0, 1)
        ? es(`${par(a)} · ${par(b)} + ${par(c)}`, a * b + c, "Prima la moltiplicazione, poi l'addizione.")
        : es(`${par(c)} + ${par(a * b)} : ${par(b)}`, c + a, "Prima la divisione, poi l'addizione.");
    },
  },
};
