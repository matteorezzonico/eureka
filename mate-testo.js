import { caso, relativo, scegli, rel, par, MENO } from "./utili.js";
const VOLTE = [["doppio", 2], ["triplo", 3], ["quadruplo", 4]];
const PARTI = [["i due terzi", 2, 3], ["i tre quarti", 3, 4], ["i due quinti", 2, 5], ["i tre quinti", 3, 5],
  ["i quattro quinti", 4, 5], ["i cinque sesti", 5, 6], ["i tre ottavi", 3, 8], ["i cinque ottavi", 5, 8]];
const es = (domanda, calcolo, valore, aiuto) => ({
  domanda, lunga: true, risposta: { modo: "numero", valore, segno: true }, aiuto, soluzione: `${calcolo} = ${rel(valore)}`,
});
export default {
  consegna: "Trasforma il testo in un calcolo e risolvilo",
  tipi: {
    "prodotto e quoziente": () => {
      const a = relativo(12, 2), b = relativo(12, 2);
      const segni = "Segni uguali: risultato positivo. Segni diversi: risultato negativo.";
      return Math.random() < 0.5
        ? es(`Quanto vale il prodotto tra ${par(a)} e ${par(b)}?`, `${par(a)} · ${par(b)}`, a * b, "Prodotto vuol dire moltiplicazione. " + segni)
        : es(`Quanto vale il quoziente tra ${par(a * b)} e ${par(b)}?`, `${par(a * b)} : ${par(b)}`, a, "Quoziente vuol dire divisione. " + segni);
    },
    "doppio, triplo, quadruplo": () => {
      const [n1, k1] = scegli(VOLTE), [n2, k2] = scegli(VOLTE), a = relativo(15, 2), b = relativo(15, 2);
      return Math.random() < 0.5
        ? es(`Al ${n1} di ${par(a)} aggiungi il ${n2} di ${par(b)}. Cosa ottieni?`, `${k1} · ${par(a)} + ${k2} · ${par(b)}`, k1 * a + k2 * b, `Calcola prima il ${n1} e il ${n2}, poi sommali.`)
        : es(`Cosa ottieni se al ${n1} di ${par(a)} sottrai ${par(b)}?`, `${k1} · ${par(a)} ${MENO} ${par(b)}`, k1 * a - b, `Calcola prima il ${n1}. Poi ricorda: togliere ${par(b)} è come aggiungere ${par(-b)}.`);
    },
    "frazione di un numero": () => {
      const [nome, n, d] = scegli(PARTI), k = caso(3, 12);
      return es(`Calcola ${nome} ({${n}/${d}}) di ${d * k}.`, `${d * k} : ${d} · ${n}`, k * n, `Dividi ${d * k} per ${d}, poi moltiplica per ${n}.`);
    },
    "numero mancante": () => {
      const a = relativo(20), b = relativo(20);
      return es(`Quale numero occorre addizionare a ${par(a)} per ottenere ${par(b)}?`, `${par(b)} ${MENO} ${par(a)}`, b - a, `Parti dal risultato e togli ${par(a)}.`);
    },
    "metà e quadrato": () => {
      if (Math.random() < 0.4) {
        const a = 2 * relativo(45, 5), c = relativo(15, 2);
        return es(`Dividi ${par(a)} per la sua metà e togli ${par(c)}. Cosa ottieni?`, `${par(a)} : ${par(a / 2)} ${MENO} ${par(c)}`, 2 - c, `La metà di ${par(a)} è ${par(a / 2)}. Fai prima la divisione.`);
      }
      const a = relativo(9, 3), b = relativo(20, 2), c = relativo(20, 2);
      return es(`Al quadrato di ${par(a)} togli la somma di ${par(b)} e ${par(c)}. Cosa ottieni?`, `${par(a)}² ${MENO} [${par(b)} + ${par(c)}]`, a * a - (b + c), "Il quadrato di un numero è sempre positivo. Calcola la somma tra parentesi prima di toglierla.");
    },
  },
};
