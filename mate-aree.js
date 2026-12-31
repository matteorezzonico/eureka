import { caso, scegli, num } from "./utili.js";
import * as F from "./figure.js";
const cm = (n) => num(n) + " cm";
const es = (domanda, valore, aiuto, soluzione, figura, unita = "cm²") => ({ domanda, lunga: true, unita, figura, risposta: { modo: "numero", valore: Number(valore.toFixed(4)) }, aiuto, soluzione: `${soluzione} = ${num(valore)} ${unita}` });
export default {
  consegna: "Aree dei poligoni",
  tipi: {
    "rettangolo e quadrato": () => {
      const b = caso(3, 15), h = scegli([b, caso(3, 12), caso(3, 12)]);
      return es(`Quanto misura l'area di questo ${b === h ? "quadrato" : "rettangolo"}?`, b * h, "Area = base · altezza", `${b} · ${h}`, F.rettangolo(b, h, cm(b), cm(h)));
    },
    "parallelogramma": () => {
      const b = caso(4, 15), h = caso(3, 12);
      return es("Quanto misura l'area di questo parallelogramma?", b * h, "Area = base · altezza. L'altezza è la linea tratteggiata.", `${b} · ${h}`, F.parallelogramma(b, h, cm(b), cm(h)));
    },
    "triangolo": () => {
      const b = caso(4, 16), h = caso(3, 14);
      return es("Quanto misura l'area di questo triangolo?", b * h / 2, "Area = base · altezza : 2", `${b} · ${h} : 2`, F.triangolo(b, h, cm(b), cm(h)));
    },
    "rombo": () => {
      const d = caso(3, 11), D = d + caso(1, 7);
      return es(`Le diagonali di questo rombo misurano ${cm(D)} e ${cm(d)}. Quanto misura l'area?`, D * d / 2, "Area = diagonale maggiore · diagonale minore : 2", `${D} · ${d} : 2`, F.rombo(D, d, cm(D), cm(d)));
    },
    "trapezio": () => {
      const b = caso(3, 9), B = b + caso(2, 8), h = caso(3, 10);
      return es("Quanto misura l'area di questo trapezio?", (B + b) * h / 2, "Area = (base maggiore + base minore) · altezza : 2", `(${B} + ${b}) · ${h} : 2`, F.trapezio(B, b, h, cm(B), cm(b), cm(h)));
    },
    "altezza mancante": () => {
      const b = caso(3, 12), h = caso(3, 12);
      if (caso(0, 1)) return es(`L'area di questo rettangolo misura ${b * h} cm². Quanto misura l'altezza?`, h, "Formula inversa: altezza = area : base", `${b * h} : ${b}`, F.rettangolo(b, h, cm(b), "?"), "cm");
      const B = 2 * caso(2, 8);
      return es(`L'area di questo triangolo misura ${B * h / 2} cm². Quanto misura l'altezza?`, h, "Formula inversa: altezza = area · 2 : base", `${B * h / 2} · 2 : ${B}`, F.triangolo(B, h, cm(B), "?"), "cm");
    },
  },
};
