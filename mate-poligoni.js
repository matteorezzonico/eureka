import { caso, scegli, mescola, num } from "./utili.js";
import * as F from "./figure.js";
const NOMI = { 3: "triangolo", 4: "quadrilatero", 5: "pentagono", 6: "esagono", 7: "ettagono", 8: "ottagono", 9: "ennagono", 10: "decagono" };
const REGOLARI = { 3: "triangolo equilatero", 4: "quadrato", 5: "pentagono regolare", 6: "esagono regolare", 8: "ottagono regolare", 10: "decagono regolare" };
const un = (s) => "un " + s;
const mezzi = (min, max) => caso(min * 2, max * 2) / 2;
const es = (domanda, valore, unita, aiuto, soluzione, figura) => ({ domanda, lunga: true, unita, figura, risposta: { modo: "numero", valore: Number(valore.toFixed(4)) }, aiuto, soluzione });
export default {
  consegna: "Poligoni",
  tipi: {
    "perimetro di un poligono regolare": () => {
      const n = Number(scegli(Object.keys(REGOLARI))), l = mezzi(2, 12);
      return es(`Quanto misura il perimetro di ${un(REGOLARI[n])} con il lato di ${num(l)} cm?`, n * l, "cm", `Ha ${n} lati uguali.`, `${n} · ${num(l)} = ${num(n * l)} cm`, F.regolare(n, num(l) + " cm"));
    },
    "dal perimetro al lato": () => {
      const n = Number(scegli(Object.keys(REGOLARI))), l = mezzi(2, 12);
      return es(`Il perimetro di ${un(REGOLARI[n])} misura ${num(n * l)} cm. Quanto misura il lato?`, l, "cm", `Dividi il perimetro per il numero dei lati: sono ${n}.`, `${num(n * l)} : ${n} = ${num(l)} cm`, F.regolare(n, "?"));
    },
    "perimetro di altre figure": () => {
      const b = caso(4, 15), l = caso(Math.floor(b / 2) + 1, 15);
      if (caso(0, 1)) return es("Quanto misura il perimetro di questo triangolo isoscele?", b + 2 * l, "cm", "Somma i tre lati: due sono uguali.", `${b} + 2 · ${l} = ${b + 2 * l} cm`, F.isoscele(b, l, b + " cm", l + " cm"));
      const h = caso(3, 12), p = caso(0, 1);
      return es(`Quanto misura il perimetro di questo ${p ? "parallelogramma" : "rettangolo"}?`, 2 * (b + h), "cm", "I lati opposti sono uguali: somma i due lati diversi e raddoppia.", `2 · (${b} + ${h}) = ${2 * (b + h)} cm`,
        p ? F.parallelogramma(b, h, b + " cm", "", h + " cm") : F.rettangolo(b, h, b + " cm", h + " cm"));
    },
    "somma degli angoli interni": () => {
      const n = caso(3, 10);
      return es(`Quanto misura la somma degli angoli interni di ${un(NOMI[n])}?`, (n - 2) * 180, "°", `Dividi il poligono in triangoli partendo da un vertice: sono ${n - 2}, e ognuno vale 180°.`, `(${n} − 2) · 180° = ${(n - 2) * 180}°`, F.regolare(n));
    },
    "angolo mancante": () => {
      const a = caso(25, 95), b = caso(25, Math.min(95, 155 - a));
      return es("Quanto misura il terzo angolo di questo triangolo?", 180 - a - b, "°", "La somma degli angoli interni di un triangolo è 180°.", `180° − ${a}° − ${b}° = ${180 - a - b}°`, F.angoliTriangolo(a, b));
    },
    "nomi dei poligoni": () => {
      const n = caso(5, 10);
      return { domanda: "Come si chiama questo poligono?", figura: F.regolare(n), aiuto: "Conta i lati: penta 5, esa 6, etta 7, otta 8, enna 9, deca 10.", soluzione: `Ha ${n} lati: è ${un(NOMI[n])}.`,
        risposta: { modo: "scelta", giusta: NOMI[n], opzioni: mescola([NOMI[n], ...mescola([5, 6, 7, 8, 9, 10].filter((x) => x !== n)).slice(0, 3).map((x) => NOMI[x])]) } };
    },
  },
};
