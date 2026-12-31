import { scegli, mescola } from "./utili.js";
export const PERSONE = ["io", "tu", "lui", "noi", "voi", "loro"];
const lista = (s) => s.split(" ");
const con = (radice, fine) => lista(fine).map((f) => radice + f);

const REG = {
  are: { p: "o i a iamo ate ano", i: "avo avi ava avamo avate avano", r: "ai asti ò ammo aste arono", f: "er", pp: "ato" },
  ere: { p: "o i e iamo ete ono", i: "evo evi eva evamo evate evano", f: "er", pp: "uto" },
  ire: { p: "o i e iamo ite ono", i: "ivo ivi iva ivamo ivate ivano", r: "ii isti ì immo iste irono", f: "ir", pp: "ito" },
};
const FUTURO = "ò ai à emo ete anno";
function regolare(inf, { isc, remoto, pp, aus = "avere" } = {}) {
  const t = inf.slice(0, -3), c = REG[inf.slice(-3)];
  return {
    inf, aus, pp: pp || t + c.pp,
    presente: con(t, isc ? "isco isci isce iamo ite iscono" : c.p),
    imperfetto: con(t, c.i),
    "passato remoto": remoto
      ? [remoto + "i", t + "esti", remoto + "e", t + "emmo", t + "este", remoto + "ero"] : con(t, c.r),
    "futuro semplice": con(t + c.f, FUTURO),
  };
}
const irregolare = (inf, aus, pp, p, i, r, f) => ({
  inf, aus, pp, presente: lista(p), imperfetto: lista(i), "passato remoto": lista(r), "futuro semplice": con(f, FUTURO),
});
const ESSERE = irregolare("essere", "essere", "stato", "sono sei è siamo siete sono", "ero eri era eravamo eravate erano", "fui fosti fu fummo foste furono", "sar");
const AVERE = irregolare("avere", "avere", "avuto", "ho hai ha abbiamo avete hanno", "avevo avevi aveva avevamo avevate avevano", "ebbi avesti ebbe avemmo aveste ebbero", "avr");
export const VERBI = [
  ESSERE, AVERE,
  ...["parlare", "cantare", "trovare", "guardare", "lavorare", "portare", "ascoltare"].map((v) => regolare(v)),
  regolare("arrivare", { aus: "essere" }), regolare("tornare", { aus: "essere" }),
  regolare("dormire"), regolare("sentire"), regolare("partire", { aus: "essere" }),
  regolare("finire", { isc: true }), regolare("capire", { isc: true }), regolare("preferire", { isc: true }),
  regolare("prendere", { remoto: "pres", pp: "preso" }), regolare("scrivere", { remoto: "scriss", pp: "scritto" }),
  regolare("leggere", { remoto: "less", pp: "letto" }), regolare("mettere", { remoto: "mis", pp: "messo" }),
  regolare("perdere", { remoto: "pers", pp: "perso" }), regolare("chiudere", { remoto: "chius", pp: "chiuso" }),
  irregolare("fare", "avere", "fatto", "faccio fai fa facciamo fate fanno", "facevo facevi faceva facevamo facevate facevano", "feci facesti fece facemmo faceste fecero", "far"),
  irregolare("dire", "avere", "detto", "dico dici dice diciamo dite dicono", "dicevo dicevi diceva dicevamo dicevate dicevano", "dissi dicesti disse dicemmo diceste dissero", "dir"),
  irregolare("andare", "essere", "andato", "vado vai va andiamo andate vanno", "andavo andavi andava andavamo andavate andavano", "andai andasti andò andammo andaste andarono", "andr"),
  irregolare("venire", "essere", "venuto", "vengo vieni viene veniamo venite vengono", "venivo venivi veniva venivamo venivate venivano", "venni venisti venne venimmo veniste vennero", "verr"),
];
const COMPOSTI = {
  "passato prossimo": "presente", "trapassato prossimo": "imperfetto",
  "trapassato remoto": "passato remoto", "futuro anteriore": "futuro semplice",
};
const REGOLA = {
  presente: "Il presente indica quello che succede ora o di solito.",
  imperfetto: "L'imperfetto finisce in -vo, -vi, -va… (essere è irregolare: io ero).",
  "passato remoto": "Il passato remoto è una parola sola: io parlai, lui parlò, loro parlarono.",
  "futuro semplice": "Il futuro semplice è una parola sola: io parlerò, noi parleremo.",
};
for (const [t, a] of Object.entries(COMPOSTI)) REGOLA[t] = `Il ${t} si forma con il ${a} di essere o avere più il participio passato.`.replace("il imperfetto", "l'imperfetto");
export const TEMPI = [...Object.keys(REGOLA)];
export function coniuga(v, tempo, p) {
  if (!COMPOSTI[tempo]) return v[tempo][p];
  const aus = (v.aus === "essere" ? ESSERE : AVERE)[COMPOSTI[tempo]][p];
  return aus + " " + (v.aus === "essere" && p > 2 ? v.pp.slice(0, -1) + "i" : v.pp);
}
function base() {
  const v = scegli(VERBI), tempo = scegli(TEMPI), p = Math.floor(Math.random() * 6);
  const altri = mescola(TEMPI.filter((t) => t !== tempo)).slice(0, 3);
  return { v, tempo, p, altri, forma: coniuga(v, tempo, p) };
}
export default {
  consegna: "Modo indicativo",
  tipi: {
    "riconoscere il tempo": () => {
      const { v, tempo, p, altri, forma } = base();
      return {
        consegna: "Modo indicativo: che tempo è?",
        domanda: `${PERSONE[p]} ${forma}`,
        risposta: { modo: "scelta", giusta: tempo, opzioni: mescola([tempo, ...altri]) },
        aiuto: COMPOSTI[tempo] ? "Sono due parole: è un tempo composto. In che tempo è l'ausiliare?" : "È una parola sola: è un tempo semplice. Guarda come finisce.",
        soluzione: `${PERSONE[p]} ${forma}: verbo ${v.inf}, ${tempo}. ${REGOLA[tempo]}`,
      };
    },
    "scegliere la forma": () => {
      const { v, tempo, p, altri, forma } = base();
      return {
        consegna: "Modo indicativo: scegli la forma giusta",
        domanda: `Verbo ${v.inf}, ${tempo}: ${PERSONE[p]} …`, lunga: true,
        risposta: { modo: "scelta", giusta: forma, opzioni: mescola([forma, ...altri.map((t) => coniuga(v, t, p))]) },
        aiuto: REGOLA[tempo],
        soluzione: `${PERSONE[p]} ${forma}`,
      };
    },
  },
};
