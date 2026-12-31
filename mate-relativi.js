import { caso, relativo, rel, par, MENO } from "./utili.js";
const addizione = (a, b) => ({
  domanda: `${par(a)} + ${par(b)} =`,
  risposta: { modo: "numero", valore: a + b, segno: true },
  aiuto: (a > 0) === (b > 0)
    ? "Stesso segno: somma i valori assoluti e tieni il segno."
    : "Segni diversi: fai la differenza dei valori assoluti e prendi il segno del numero con il valore assoluto più grande.",
  soluzione: `${par(a)} + ${par(b)} = ${rel(a + b)}`,
});
export default {
  consegna: "Calcola",
  tipi: {
    "stesso segno": () => { const s = Math.random() < 0.5 ? -1 : 1; return addizione(s * caso(1, 20), s * caso(1, 20)); },
    "segni diversi": () => { const s = Math.random() < 0.5 ? -1 : 1; return addizione(s * caso(1, 20), -s * caso(1, 20)); },
    "sottrazioni": () => {
      const a = relativo(20), b = relativo(20);
      return {
        domanda: `${par(a)} ${MENO} ${par(b)} =`,
        risposta: { modo: "numero", valore: a - b, segno: true },
        aiuto: `Togliere ${par(b)} è come aggiungere ${par(-b)}.`,
        soluzione: `${par(a)} + ${par(-b)} = ${rel(a - b)}`,
      };
    },
  },
};
