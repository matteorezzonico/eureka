// Progressi e serie. Medaglie e serie non vengono salvate: si ricalcolano
// sempre dai giorni di esercizio, quindi non possono andare fuori sincrono.
import { AVATAR } from "./personaggi.js";
export const REGOLE = {
  // Un blocco si supera con almeno l'80% di risposte giuste al primo colpo.
  // La lunghezza normale è 10; un argomento può averne una sua ("blocco" in catalogo.js).
  // Nel misto ogni argomento chiede mezzo blocco.
  esercizi: 10, percento: 80,
  maxAttivi: 3,
  paghe: 2, // blocchi pagati al massimo ogni giorno, per argomento
  recupero: { costo: 10, entro: 3 }, // giorni saltati ricomprabili, negli ultimi 3 giorni
};
export const LIVELLI = [
  // premio: monete una volta sola per argomento; alGiorno: monete per ogni giorno di serie da lì in poi
  { id: "verde", giorni: 3, nome: "Medaglia verde", premio: 3, alGiorno: 2 },
  { id: "oro", giorni: 7, nome: "Medaglia d'oro", premio: 7, alGiorno: 3 },
  { id: "coppa", giorni: 15, nome: "Coppa", premio: 15, alGiorno: 4 },
];
const bonus = (serie) => [...LIVELLI].reverse().find((l) => serie >= l.giorni)?.alGiorno || 1;
const CHIAVE = "eureka-v1";

// ---------- date (AAAA-MM-GG, ora locale) ----------
export function oggi(d = new Date()) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
export function piu(data, n) {
  const d = new Date(data + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function lunedi(data) {
  const g = new Date(data + "T12:00:00Z").getUTCDay();
  return piu(data, -((g + 6) % 7));
}

// ---------- calcolo ----------
export const giuste = (esercizi) => Math.ceil(esercizi * REGOLE.percento / 100);
// Un giorno contiene, per ogni dispositivo, contatori che possono solo crescere:
//  0-1 svolti e giusti in tutto; 2-3 con la serie attiva; 4-5 nel misto
//  6 blocchi superati; 7-8 giusti e svolti all'inizio del blocco in corso
//  9 mezzi blocchi superati nel misto; 10-11 giusti e svolti all'inizio del mezzo blocco
//  12 blocchi superati con la serie attiva
const LUNGO = 13;
// I giorni salvati dalle prime versioni restano validi con la regola di allora.
function moderno(c) {
  if (c.length >= LUNGO) return c;
  const [n, ok, sn, sok, mn, mok, blocchi = 0] = c;
  return [n, ok, sn, sok, mn, mok, blocchi, ok - mok, n - mn, mn >= 5 && mok >= 4 ? 1 : 0, mok, mn, sn >= 10 && sok >= 7 ? 1 : 0];
}
export function somma(giorno) {
  const t = Array(LUNGO).fill(0);
  for (const c of Object.values(giorno || {})) moderno(c).forEach((v, i) => { t[i] += v; });
  return t;
}
export function valido(giorno) {
  const t = somma(giorno);
  return t[9] > 0 || t[12] > 0;
}
// Un solo giorno saltato per settimana (lunedì-domenica) non interrompe la serie.
// I giorni ricomprati con le monete tengono viva la serie, ma non la allungano.
export function calcola(giorni, data, ricomprati = []) {
  const buoni = Object.keys(giorni || {}).filter((g) => g <= data && valido(giorni[g])).sort();
  let serie = 0, migliore = 0, usata = null, monete = 0, rottura = null;
  if (buoni.length) {
    for (let g = buoni[0]; g <= data; g = piu(g, 1)) {
      if (valido(giorni[g])) { serie++; migliore = Math.max(migliore, serie); monete += bonus(serie); }
      else if (g !== data && serie > 0 && !ricomprati.includes(g)) {
        if (usata !== lunedi(g)) usata = lunedi(g); else { rottura = { data: g, serie }; serie = 0; }
      }
    }
  }
  for (const l of LIVELLI) if (migliore >= l.giorni) monete += l.premio;
  return { serie, migliore, monete, rottura, fattoOggi: valido((giorni || {})[data]), recupero: serie > 0 && usata === lunedi(data) };
}
export const livello = (n) => [...LIVELLI].reverse().find((l) => n >= l.giorni)?.id || "";

// Se la serie si è appena rotta: quali giorni ricomprare, quanto costa e a quanto torna.
export function offerta(giorni, data, ricomprati = []) {
  const limite = piu(data, -REGOLE.recupero.entro), prima = calcola(giorni, data, ricomprati);
  if (!prima.rottura || prima.rottura.data < limite || prima.rottura.serie < 2) return null;
  const date = [];
  let dopo = prima;
  while (dopo.rottura && dopo.rottura.data >= limite) {
    date.push(dopo.rottura.data);
    dopo = calcola(giorni, data, [...ricomprati, ...date]);
  }
  return { date, costo: date.length * REGOLE.recupero.costo, serie: dopo.serie };
}

// Unisce i dati di due dispositivi: ognuno scrive solo i propri contatori,
// che possono solo crescere, quindi basta tenere il valore più alto.
export function unisci(a, b) {
  const esito = { ...a, profili: structuredClone(a.profili) };
  const conta = (da, verso) => {
    for (const [k, v] of Object.entries(da)) {
      if (Array.isArray(v)) { const w = verso[k] || []; verso[k] = Array.from({ length: Math.max(v.length, w.length) }, (_, i) => Math.max(v[i] || 0, w[i] || 0)); }
      else conta(v, (verso[k] ||= {}));
    }
  };
  for (const [id, p] of Object.entries(b.profili)) {
    const q = completo(esito, id);
    conta(p.giorni, q.giorni);
    conta(p.tipi, q.tipi);
    if (p.attivi.t > q.attivi.t) q.attivi = structuredClone(p.attivi);
    Object.assign(q.acquisti, p.acquisti);
    Object.assign(q.visti, p.visti);
    Object.assign(q.bonus, p.bonus);
    for (const [arg, r] of Object.entries(p.record || {})) if (!q.record[arg] || r.ms < q.record[arg].ms) q.record[arg] = { ...r };
    if ((p.aspetto?.t || 0) > (q.aspetto.t || 0)) q.aspetto = { ...p.aspetto };
  }
  return esito;
}

// ---------- salvataggio ----------
const nuovo = () => ({ giorni: {}, tipi: {}, attivi: { lista: [], t: 0 }, acquisti: {}, aspetto: { t: 0 }, visti: {}, record: {}, bonus: {} });
// Il profilo salvato, con i campi aggiunti nelle versioni più recenti
const completo = (s, id) => (s.profili[id] = { ...nuovo(), ...s.profili[id] });
let memoria = null; // usata se il browser non permette di salvare
function leggi() {
  try {
    const s = JSON.parse(localStorage.getItem(CHIAVE));
    if (s && s.v === 1) return s;
  } catch (e) { /* dati assenti o illeggibili */ }
  return memoria || { v: 1, disp: Math.random().toString(36).slice(2, 10), profili: {} };
}
let alSalvataggio = () => {};
export const quandoSalva = (f) => { alSalvataggio = f; };
function scrivi(s) {
  memoria = s;
  alSalvataggio();
  try { localStorage.setItem(CHIAVE, JSON.stringify(s)); return true; } catch (e) { return false; }
}
// Per la sincronizzazione: i dati di questo dispositivo, con il suo nome fissato una volta per tutte
export function statoGrezzo() {
  const s = leggi();
  if (!localStorage.getItem(CHIAVE)) scrivi(s);
  return s;
}
// Aggiunge i progressi degli altri dispositivi. Restituisce true se è arrivato qualcosa di nuovo.
export function assorbi(altri) {
  const prima = leggi();
  const dopo = altri.reduce((a, b) => (b?.v === 1 && b.profili ? unisci(a, b) : a), prima);
  // confronta il contenuto, non l'ordine in cui è scritto
  const ordina = (x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, ordina(x[k])])) : x);
  if (JSON.stringify(ordina(prima)) === JSON.stringify(ordina(dopo))) return false;
  return scrivi(dopo);
}
export const profilo = (id) => completo(leggi(), id);

// ---------- monete ----------
// Gli avatar tolti dal gioco non contano più tra gli acquisti: le monete tornano indietro.
const ancoraInGioco = (voce) => !/^(avatar|dono):/.test(voce) || AVATAR.some((a) => a.id === voce.split(":").pop());
// Il saldo non è un numero salvato: è quanto guadagnato con gli esercizi meno gli acquisti.
const ricomprati = (p, arg) => Object.keys(p.acquisti).filter((k) => k.startsWith(`giorno:${arg}:`)).map((k) => k.split(":")[2]);
function guadagnato(p, data) {
  let m = 0;
  for (const [arg, giorni] of Object.entries(p.giorni)) {
    for (const g of Object.values(giorni)) m += Math.min(somma(g)[6], REGOLE.paghe);
    m += calcola(giorni, data, ricomprati(p, arg)).monete;
  }
  // le monete raddoppiate dai record
  for (const n of Object.values(p.bonus || {})) m += n;
  return m;
}
export function saldoDi(p, data = oggi()) {
  return Math.max(0, guadagnato(p, data) - Object.entries(p.acquisti).reduce((t, [voce, c]) => t + (ancoraInGioco(voce) ? c : 0), 0));
}
// Quante monete frutterebbe adesso superare un blocco in questi argomenti:
// aggiunge un blocco finto a una copia dei dati e guarda la differenza.
export function premioPossibile(id, argomenti, misto = false) {
  const p = profilo(id), q = structuredClone(p);
  for (const arg of argomenti) {
    const c = Array(LUNGO).fill(0), inSerie = p.attivi.lista.includes(arg);
    if (misto) c[9] = 1; else { c[6] = 1; c[12] = inSerie ? 1 : 0; }
    ((q.giorni[arg] ||= {})[oggi()] ||= {}).prova = c;
  }
  return guadagnato(q, oggi()) - guadagnato(p, oggi());
}
export const saldo = (id) => saldoDi(profilo(id));
export function statoDi(id, arg) {
  const p = profilo(id), r = ricomprati(p, arg);
  return { ...calcola(p.giorni[arg], oggi(), r), offerta: offerta(p.giorni[arg], oggi(), r) };
}
// Il blocco in corso su questo dispositivo
const inCorso = (c, misto) => misto
  ? { svolti: c[4] - c[11], giusti: c[5] - c[10] }
  : { svolti: c[0] - c[4] - c[8], giusti: c[1] - c[5] - c[7] };
export function blocco(id, arg, misto = false) {
  const s = leggi(), g = s.profili[id]?.giorni[arg]?.[oggi()], c = moderno(g?.[s.disp] || [0, 0, 0, 0, 0, 0]);
  return { ...inCorso(c, misto), pagati: Math.min(somma(g)[6], REGOLE.paghe) };
}
function compra(id, voci) {
  const s = leggi(), p = completo(s, id);
  const nuove = Object.entries(voci).filter(([k]) => !(k in p.acquisti));
  if (nuove.reduce((t, [, c]) => t + c, 0) > saldoDi(p)) return false;
  Object.assign(p.acquisti, Object.fromEntries(nuove));
  return scrivi(s);
}
export const compraAvatar = (id, a) => compra(id, { ["avatar:" + a.id]: a.prezzo });
export function compraGiorni(id, arg) {
  const o = statoDi(id, arg).offerta;
  return !!o && compra(id, Object.fromEntries(o.date.map((d) => [`giorno:${arg}:${d}`, REGOLE.recupero.costo])));
}
// Un regalo è un acquisto di chi lo fa: "dono:<chi lo riceve>:<avatar>".
export function donatore(id, a) {
  return Object.entries(leggi().profili).find(([da, p]) => da !== id && `dono:${id}:${a.id}` in (p.acquisti || {}))?.[0] || null;
}
export const possiede = (id, a) => !a.prezzo || "avatar:" + a.id in profilo(id).acquisti || !!donatore(id, a);
export const regala = (da, id, a) => !possiede(id, a) && compra(da, { [`dono:${id}:${a.id}`]: a.prezzo });
// I regali ricevuti e non ancora aperti
export function regaliNuovi(id) {
  const visti = profilo(id).visti;
  return AVATAR.map((a) => ({ avatar: a, da: donatore(id, a) })).filter((r) => r.da && !visti[r.avatar.id]);
}
export function segnaVisto(id, a) {
  const s = leggi();
  completo(s, id).visti[a.id] = true;
  return scrivi(s);
}
export function cambiaAspetto(id, cosa) {
  const s = leggi(), p = completo(s, id);
  p.aspetto = { ...p.aspetto, ...cosa, t: Date.now() };
  return scrivi(s);
}

// Il record di tempo di un argomento: vale solo per blocchi di quella lunghezza.
export function recordDi(id, argomento, esercizi) {
  const r = profilo(id).record[argomento];
  return r && r.n === esercizi ? r : null;
}
// Restituisce, tra l'altro, fine: "superato", "fallito" (troppi errori) o null.
// "tempo" sono i millisecondi del blocco: se è tutto giusto può diventare record,
// e battere un record precedente raddoppia le monete del blocco.
export function registra(id, argomento, tipo, giusto, { misto = false, esercizi = REGOLE.esercizi, tempo = null } = {}) {
  const s = leggi();
  const p = completo(s, id), avevo = guadagnato(p, oggi());
  const inSerie = p.attivi.lista.includes(argomento);
  const giorno = ((p.giorni[argomento] ||= {})[oggi()] ||= {});
  const c = (giorno[s.disp] = moderno(giorno[s.disp] || [0, 0, 0, 0, 0, 0]));
  const ok = giusto ? 1 : 0;
  c[0]++; c[1] += ok;
  if (inSerie) { c[2]++; c[3] += ok; }
  if (misto) { c[4]++; c[5] += ok; }
  const { svolti, giusti } = inCorso(c, misto);
  let fine = null;
  if (svolti - giusti > esercizi - giuste(esercizi)) fine = "fallito";
  else if (svolti >= esercizi) fine = "superato";
  if (fine === "superato") {
    if (misto) { if (inSerie) c[9]++; } else { c[6]++; if (inSerie) c[12]++; }
  }
  if (fine) { if (misto) { c[10] = c[5]; c[11] = c[4]; } else { c[7] = c[1] - c[5]; c[8] = c[0] - c[4]; } }
  const t = (((p.tipi[argomento] ||= {})[tipo] ||= {})[s.disp] ||= [0, 0]);
  t[0]++; t[1] += ok;
  const presi = guadagnato(p, oggi()) - avevo;
  let record = null, doppio = 0;
  if (fine === "superato" && !misto && giusti === esercizi && tempo > 0) {
    const vecchio = p.record[argomento]?.n === esercizi ? p.record[argomento] : null;
    if (!vecchio || tempo < vecchio.ms) {
      p.record[argomento] = { ms: tempo, n: esercizi, data: oggi() };
      record = { vecchio: vecchio?.ms || null };
      if (vecchio && presi > 0) p.bonus[`${argomento}:${oggi()}:${s.disp}:${c[0]}`] = doppio = presi;
    }
  }
  return { salvato: scrivi(s), fine, svolti, giusti, presi, doppio, record };
}
export function cambiaAttivo(id, argomento) {
  const s = leggi();
  const p = completo(s, id);
  const l = p.attivi.lista;
  if (l.includes(argomento)) l.splice(l.indexOf(argomento), 1);
  else if (l.length < REGOLE.maxAttivi) l.push(argomento);
  else return false;
  p.attivi.t = Date.now();
  scrivi(s);
  return true;
}
// Quanto serve ripassare una voce, per esempio la casellina 7×8: cresce con gli errori.
export function bisogno(id, argomento) {
  const dati = profilo(id).tipi[argomento] || {};
  return (voce) => {
    let n = 0, ok = 0;
    for (const c of Object.values(dati[voce] || {})) { n += c[0]; ok += c[1]; }
    return 0.5 + 3 * ((n - ok + 1) / (n + 3));
  };
}
// Sceglie il tipo di esercizio: quelli sbagliati più spesso escono di più.
export function tipoDaAllenare(id, argomento, tipi) {
  const pesi = tipi.map(bisogno(id, argomento));
  let x = Math.random() * pesi.reduce((a, b) => a + b, 0);
  for (let i = 0; i < tipi.length; i++) { x -= pesi[i]; if (x < 0) return tipi[i]; }
  return tipi[tipi.length - 1];
}
