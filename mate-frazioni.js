import { caso, scegli, mcd, mescola, num } from "./utili.js";
// Una frazione irriducibile a/b
function irriducibile(b, maxA) { let a; do a = caso(1, maxA); while (mcd(a, b) !== 1); return [a, b]; }
const DECIMALI = [2, 4, 5, 8, 10, 20, 25]; // denominatori che danno un decimale finito
export default {
  consegna: "Rispondi",
  tipi: {
    "ridurre": () => {
      // come nei test: anche numeri grandi, tipo 75/125 e 80/100
      const [a, b] = irriducibile(caso(2, 9), 11), k = caso(0, 3) ? caso(2, 12) : scegli([15, 16, 20, 25]);
      return {
        consegna: "Riduci ai minimi termini, senza calcolatrice",
        domanda: `{${a * k}/${b * k}} =`,
        risposta: { modo: "frazione", n: a, d: b },
        aiuto: `Trova il MCD di ${a * k} e ${b * k}, poi dividi sopra e sotto per quel numero.`,
        soluzione: `MCD = ${k}, quindi {${a * k}/${b * k}} = {${a}/${b}}`,
      };
    },
    "da frazione a decimale": () => {
      const [a, b] = irriducibile(scegli(DECIMALI), 15), k = b * 3 <= 60 ? caso(1, 3) : 1;
      return {
        consegna: "Scrivi come numero decimale, senza calcolatrice",
        domanda: `{${a * k}/${b * k}} =`,
        risposta: { modo: "numero", valore: a / b },
        aiuto: `Dividi ${a * k} per ${b * k}, oppure trasformala in una frazione con denominatore 10, 100 o 1000.`,
        soluzione: `${a * k} : ${b * k} = ${num(a / b)}`,
      };
    },
    "da decimale a frazione": () => {
      const [a, b] = irriducibile(scegli(DECIMALI), 15);
      const cifre = (num(a / b).split(",")[1] || "").length, dieci = 10 ** cifre;
      return {
        consegna: "Scrivi come frazione ridotta ai minimi termini",
        domanda: `${num(a / b)} =`,
        risposta: { modo: "frazione", n: a, d: b },
        aiuto: `Conta le cifre dopo la virgola: qui il denominatore di partenza è ${dieci}. Poi riduci.`,
        soluzione: `${num(a / b)} = {${Math.round(a / b * dieci)}/${dieci}} = {${a}/${b}}`,
      };
    },
    "riconoscere le irriducibili": () => {
      const giusta = irriducibile(caso(5, 21), 24), viste = new Set([giusta.join("/")]), altre = [];
      while (altre.length < 3) {
        const [a, b] = irriducibile(caso(2, 8), 9), k = scegli([2, 3, 5, 7]), s = `${a * k}/${b * k}`;
        if (!viste.has(s)) { viste.add(s); altre.push({ s, k, a, b }); }
      }
      return {
        domanda: "Quale di queste frazioni è irriducibile?",
        risposta: { modo: "scelta", giusta: `{${giusta.join("/")}}`, opzioni: mescola([`{${giusta.join("/")}}`, ...altre.map((x) => `{${x.s}}`)]) },
        aiuto: "Una frazione è irriducibile se il MCD tra sopra e sotto è 1. Prova a dividere per 2, 3, 5 e 7.",
        soluzione: "Le altre si riducono: " + altre.map((x) => `{${x.s}} = {${x.a}/${x.b}}`).join(" ; "),
      };
    },
    "MCD": () => {
      const [a, b] = irriducibile(caso(2, 9), 9), k = caso(2, 15);
      return {
        domanda: `MCD (${a * k} ; ${b * k}) =`,
        risposta: { modo: "numero", valore: k },
        aiuto: "Scomponi i due numeri in fattori primi e tieni quelli in comune, con l'esponente più piccolo.",
        soluzione: `${a * k} = ${k} × ${a} e ${b * k} = ${k} × ${b}, quindi il MCD è ${k}`,
      };
    },
  },
};
