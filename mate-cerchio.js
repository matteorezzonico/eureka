import { caso, num } from "./utili.js";
import * as F from "./figure.js";
const es = (domanda, valore, aiuto, soluzione, figura) => ({
  domanda: domanda.replace(/ = /g, "\u00a0=\u00a0"), lunga: true, unita: "cm", figura, risposta: { modo: "numero", valore: Number(valore.toFixed(4)) }, aiuto, soluzione,
});
const misura = (min, max) => caso(min * 2, max * 2) / 2; // interi e mezzi: 6 oppure 6,5
export default {
  consegna: "Usa π = 3,14. Puoi usare la calcolatrice",
  tipi: {
    "dal raggio": () => {
      const r = misura(2, 15);
      return es(`Un cerchio ha raggio r = ${num(r)} cm. Quanto misura la circonferenza?`, 6.28 * r, "C = 2 · π · r", `2 · 3,14 · ${num(r)} = ${num(6.28 * r)} cm`, F.cerchio(num(r) + " cm"));
    },
    "dal diametro": () => {
      const d = misura(3, 25);
      return es(`Un cerchio ha diametro d = ${num(d)} cm. Quanto misura la circonferenza?`, 3.14 * d, "C = π · d", `3,14 · ${num(d)} = ${num(3.14 * d)} cm`, F.cerchio(num(d) + " cm", true));
    },
    "trovare il raggio": () => {
      const r = caso(2, 20), c = num(6.28 * r);
      return es(`Una circonferenza misura C = ${c} cm. Quanto misura il raggio?`, r, "Formula inversa: r = C : (2 · π)", `${c} : 6,28 = ${r} cm`, F.cerchio("r = ?"));
    },
    "trovare il diametro": () => {
      const d = caso(4, 70), c = num(3.14 * d);
      return es(`La circonferenza di una ruota misura C = ${c} cm. Quanto misura il diametro?`, d, "Formula inversa: d = C : π", `${c} : 3,14 = ${d} cm`, F.cerchio("d = ?", true));
    },
    "contorno del semicerchio": () => {
      const d = 2 * caso(2, 15);
      return es(`Un semicerchio ha diametro d = ${d} cm. Quanto misura tutto il suo contorno, diametro compreso?`, 1.57 * d + d,
        "Il contorno è formato da mezza circonferenza più il diametro.", `3,14 · ${d} : 2 + ${d} = ${num(1.57 * d)} + ${d} = ${num(2.57 * d)} cm`, F.semicerchio(d + " cm"));
    },
    "quadrato e semicerchio": () => {
      const l = 2 * caso(2, 10);
      return es(`Su un lato di un quadrato di ${l} cm è disegnato un semicerchio. Quanto misura il contorno di tutta la figura?`, 3 * l + 1.57 * l,
        "Segui il contorno con il dito: tre lati del quadrato più mezza circonferenza. Il lato tratteggiato non conta.", `3 · ${l} + 3,14 · ${l} : 2 = ${3 * l} + ${num(1.57 * l)} = ${num(4.57 * l)} cm`, F.quadratoSemicerchio(l + " cm"));
    },
    "quadrato e cerchio": () => {
      const r = caso(2, 12);
      return es(`Il quadrato ha il lato di ${r} cm. Il cerchio ha il centro nel vertice O e il raggio uguale al lato. Quanto misura il contorno di tutta la figura?`, 4.71 * r + 2 * r,
        "Il contorno è formato da tre quarti di circonferenza più due lati del quadrato.", `2 · 3,14 · ${r} · 3 : 4 + 2 · ${r} = ${num(4.71 * r)} + ${2 * r} = ${num(6.71 * r)} cm`, F.quadratoCerchio(r + " cm"));
    },
  },
};
