import { caso, scegli, num } from "./utili.js";
// Ogni unità vale 10 elevato all'esponente, rispetto alla più piccola.
const SCALE = {
  "lunghezze": [["km", 6], ["m", 3], ["dm", 2], ["cm", 1], ["mm", 0]],
  "pesi": [["kg", 3], ["hg", 2], ["g", 0]],
  "capacità": [["hl", 5], ["l", 3], ["dl", 2], ["cl", 1], ["ml", 0]],
};
const es = (domanda, unita, valore, aiuto, soluzione) => ({ domanda, unita, risposta: { modo: "numero", valore: Number(valore.toFixed(4)) }, aiuto, soluzione });
function decimale(scala) {
  let da, a;
  do { da = scegli(scala); a = scegli(scala); } while (da === a || Math.abs(da[1] - a[1]) > 3);
  const salto = da[1] - a[1], k = 10 ** Math.abs(salto);
  const n = salto > 0 ? caso(2, 99) / scegli([1, 10]) : salto === -3 ? 10 * caso(2, 99) : caso(2, 99);
  const esito = salto > 0 ? n * k : n / k;
  return es(`${num(n)} ${da[0]} =`, a[0], esito, `Da ${da[0]} a ${a[0]} si ${salto > 0 ? "moltiplica" : "divide"} per ${k}.`,
    `${num(n)} ${salto > 0 ? "×" : ":"} ${k} = ${num(esito)} ${a[0]}`);
}
export default {
  consegna: "Trasforma nell'unità indicata",
  tipi: {
    ...Object.fromEntries(Object.entries(SCALE).map(([nome, scala]) => [nome, () => decimale(scala)])),
    "tempo": () => {
      const [da, a] = scegli([["ore", "minuti"], ["minuti", "secondi"]]), n = caso(2, 12);
      return Math.random() < 0.5
        ? es(`${n} ${da} =`, a, n * 60, "Il tempo va di 60 in 60: qui si moltiplica per 60.", `${n} × 60 = ${n * 60} ${a}`)
        : es(`${n * 60} ${a} =`, da, n, "Il tempo va di 60 in 60: qui si divide per 60.", `${n * 60} : 60 = ${n} ${da}`);
    },
  },
};
