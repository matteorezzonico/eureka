import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
const mem = {};
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
const P = await import("./progressi.js");
const { PROFILI, argomentiDi } = await import("./catalogo.js");
const { VERBI, TEMPI, PERSONE, coniuga } = await import("./ita-verbi.js");
const { mcd } = await import("./utili.js");

// --- esercizi: ricalcolo indipendente a partire dal testo mostrato ---
const js = (s) => s.replace(/−/g, "-").replace(/,/g, ".");
const calc = (s) => Function("return " + js(s).replace(/\[/g, "(").replace(/\]/g, ")").replace(/(\([^()]*\))²/g, "($1**2)")
  .replace(/·/g, "*").replace(/:/g, "/").replace(/\+ ?\+/g, "+").replace(/\{(\d+)\/(\d+)\}/g, "($1/$2)"))();
const vicino = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6, m + ` (${a} contro ${b})`);
const v_ = (r) => r.valore;
let quanti = 0;
for (const p of PROFILI) for (const m of p.materie) for (const a of argomentiDi(m)) for (const [tipo, gen] of Object.entries(a.modulo.tipi)) {
  for (let i = 0; i < 4000; i++, quanti++) {
    const e = gen(), r = e.risposta, d = e.domanda, dove = `${a.id}/${tipo}: ${d}`;
    assert.ok(e.aiuto && e.soluzione && !/undefined|NaN/.test(JSON.stringify(e)), dove);
    if (r.modo === "scelta") {
      assert.equal(new Set(r.opzioni).size, 4, dove + r.opzioni); assert.ok(r.opzioni.includes(r.giusta), dove);
      if (a.id === "frazioni") for (const o of r.opzioni) { const [x, y] = o.match(/\d+/g).map(Number); assert.equal(mcd(x, y) === 1, o === r.giusta, dove); }
      continue;
    }
    if (r.modo === "frazione") { assert.equal(mcd(r.n, r.d), 1); assert.ok(r.d > 1); vicino(calc(d.replace("=", "")), r.n / r.d, dove); continue; }
    assert.ok(Math.abs(r.valore * 1000 - Math.round(r.valore * 1000)) < 1e-6, "troppi decimali " + dove);
    if (a.id.startsWith("relativi") || tipo === "da frazione a decimale") vicino(calc(d.replace("=", "")), r.valore, dove);
    if (a.id === "caselline") {
      const n = (d.match(/\d+/g) || []).map(Number), v = r.valore;
      assert.ok(Number.isInteger(v) && v >= 1 && v <= 100);
      const [x, op, y, z] = d.replace("▢", v).match(/^(\d+) ([×:]) (\d+) =(?: (\d+))?$/).slice(1), res = z === undefined ? v : Number(z);
      assert.equal(op === "×" ? x * y : x / y, res, dove); assert.ok((op === "×" ? [x, y] : [y, res]).every((k) => k >= 1 && k <= 10), dove); assert.ok(e.voce);
    }
    if (a.id === "poligoni" || a.id === "aree") {
      // dai numeri scritti nella figura o nel testo
      const f = (e.figura.match(/>([\d,]+)(?: cm|°)</g) || []).map((q) => Number(js(q.match(/[\d,]+/)[0]))), q = (d.match(/[\d,]*\d/g) || []).map((w) => Number(js(w)));
      const lati = Number((e.figura.match(/con (\d+) lati/) || [])[1]);
      const atteso = { "perimetro di un poligono regolare": () => lati * f[0], "dal perimetro al lato": () => q[0] / lati, "somma degli angoli interni": () => lati * 180 - 360, "angolo mancante": () => 180 - f[0] - f[1],
        "perimetro di altre figure": () => /isoscele/.test(d) ? f[0] + f[1] + f[2] : 2 * f[0] + 2 * f[1], "rettangolo e quadrato": () => f[0] * f[1], "parallelogramma": () => f[0] * f[1], "triangolo": () => f[0] * f[1] / 2,
        "rombo": () => q[0] * q[1] / 2, "trapezio": () => (f[1] + f[2]) / 2 * f[0], "altezza mancante": () => /triangolo/.test(d) ? 2 * q[0] / f[0] : q[0] / f[0] }[tipo];
      vicino(atteso(), v_(r), dove + " " + f);
    }
    if (a.id === "equivalenze") {
      const U = { km: 1e6, m: 1e3, dm: 100, cm: 10, mm: 1, kg: 1e3, hg: 100, g: 1, hl: 1e5, l: 1e3, dl: 100, cl: 10, ml: 1, ore: 3600, minuti: 60, secondi: 1 };
      const [, n, u] = d.match(/^([\d,]+) (\S+) =$/);
      vicino(Number(js(n)) * U[u] / U[e.unita], r.valore, dove + " " + e.unita);
      assert.ok(String(r.valore).length <= 9, dove);
    }
    if (tipo === "MCD") { const [x, y] = d.match(/\d+/g).map(Number); assert.equal(mcd(x, y), r.valore); }
    if (a.id === "testo") {
      vicino(calc(e.soluzione.split(" = ")[0]), r.valore, dove + " | " + e.soluzione);
      const n = (d.match(/\([+−]\d+\)/g) || []).map((x) => calc(x)), V = { doppio: 2, triplo: 3, quadruplo: 4 }, v = (d.match(/doppio|triplo|quadruplo/g) || []).map((x) => V[x]);
      let atteso;
      if (/prodotto/.test(d)) atteso = n[0] * n[1]; else if (/quoziente/.test(d)) atteso = n[0] / n[1];
      else if (/aggiungi/.test(d)) atteso = v[0] * n[0] + v[1] * n[1]; else if (/sottrai/.test(d)) atteso = v[0] * n[0] - n[1];
      else if (/occorre/.test(d)) atteso = n[1] - n[0]; else if (/metà/.test(d)) atteso = 2 - n[1];
      else if (/quadrato/.test(d)) atteso = n[0] ** 2 - n[1] - n[2];
      else { const [x, y, z] = d.match(/\d+/g).map(Number); atteso = z / y * x; }
      vicino(atteso, r.valore, dove);
    }
    if (a.id === "cerchio") {
      const x = Number(js(d.match(/([\d,]+) cm/)[1]));
      const atteso = { "dal raggio": x * 6.28, "dal diametro": x * 3.14, "trovare il raggio": x / 6.28, "trovare il diametro": x / 3.14, "contorno del semicerchio": x * 1.57 + x, "quadrato e semicerchio": x * 3 + x * 3.14 / 2, "quadrato e cerchio": x * 2 + x * 6.28 * 0.75 }[tipo];
      vicino(atteso, r.valore, dove); vicino(Number(js(e.soluzione.match(/= ([\d,]+) cm$/)[1])), r.valore, e.soluzione);
    }
  }
}
{ // caselline: in un blocco di 20 nessuna si ripete; quelle sbagliate tornano più spesso
  const M = (await import("./mate-caselline.js")).default, forme = Object.values(M.tipi);
  const b = Array.from({ length: 20 }, (_, i) => forme[i % 4]().voce); assert.equal(new Set(b).size, 20);
  const conta = {}; for (let i = 0; i < 8000; i++) { const v = forme[i % 4]((x) => (x === "7×8" ? 3 : 1)).voce; conta[v] = (conta[v] || 0) + 1; }
  assert.ok(conta["7×8"] > 1.2 * conta["6×7"] && conta["1×5"] < conta["6×7"]); assert.equal(Object.keys(conta).length, 55);
}
// verbi: per ogni persona gli otto tempi devono avere forme diverse
for (const v of VERBI) for (let p = 0; p < 6; p++) {
  const f = TEMPI.map((t) => coniuga(v, t, p));
  assert.ok(f.every(Boolean)); assert.equal(new Set(f).size, 8, v.inf + PERSONE[p] + f);
}
if (process.argv.includes("--verbi")) for (const v of VERBI) for (const t of TEMPI) console.log(v.inf, "|", t, "|", PERSONE.map((_, p) => coniuga(v, t, p)).join(", "));

// --- streak (2027-01-04 è un lunedì) ---
const G = (...date) => Object.fromEntries(date.map((d) => ["2027-01-" + d, { a: [10, 7, 10, 7, 0, 0] }]));
const c = (g, d) => P.calcola(g, "2027-01-" + d);
assert.equal(c(G("04", "05", "06"), "06").serie, 3);
assert.equal(c(G("04", "05", "06"), "07").serie, 3, "oggi ancora aperto");
assert.equal(c(G("04", "05", "07"), "07").serie, 3, "un giorno saltato");
assert.equal(c(G("04", "06", "08"), "08").serie, 1, "due saltati nella stessa settimana");
assert.equal(c(G("04", "05", "06"), "09").serie, 0, "due di fila");
assert.equal(c(G("04", "05", "06"), "20").migliore, 3, "la medaglia resta");
assert.equal(P.valido({ a: [9, 9, 9, 9, 0, 0] }), false);
assert.equal(P.valido({ a: [10, 6, 10, 6, 0, 0] }), false);
assert.equal(P.valido({ a: [5, 4, 5, 4, 5, 4] }), true, "misto");
assert.equal(P.valido({ a: [30, 30, 0, 0, 0, 0] }), false, "allenamento libero");
assert.equal(P.piu("2027-03-27", 2), "2027-03-29"); assert.equal(P.piu("2026-12-31", 1), "2027-01-01");
assert.deepEqual([2, 3, 6, 7, 14, 15].map(P.livello), ["", "verde", "verde", "oro", "oro", "coppa"]);

// --- monete ---
assert.equal(c(G("04"), "04").monete, 1);
assert.equal(c(G("04", "05", "06"), "06").monete, 1 + 1 + 2 + 3);
const quindici = G(...Array.from({ length: 15 }, (_, i) => String(i + 4).padStart(2, "0")));
assert.equal(c(quindici, "18").monete, 2 * 1 + 4 * 2 + 8 * 3 + 4 + 25);
const rotta = G("04", "05", "06");                         // saltati 7 (gratis) e 8
assert.deepEqual(P.offerta(rotta, "2027-01-09"), { date: ["2027-01-08"], costo: 10, serie: 3 });
assert.equal(P.offerta(rotta, "2027-01-08"), null, "ancora viva");
assert.deepEqual(P.offerta(rotta, "2027-01-10"), { date: ["2027-01-08", "2027-01-09"], costo: 20, serie: 3 });
assert.equal(P.offerta(rotta, "2027-01-12"), null, "troppo tardi");
assert.equal(P.calcola(G("04", "05", "06", "09"), "2027-01-09", ["2027-01-08"]).serie, 4, "ricomprato");
assert.equal(P.offerta(rotta, "2027-01-09", ["2027-01-08"]), null);

// --- salvataggio e unione ---
["x1", "x2", "x3"].forEach((x) => assert.ok(P.cambiaAttivo("nicco", x)));
assert.equal(P.cambiaAttivo("nicco", "x4"), false);
assert.deepEqual([5, 10, 20].map(P.giuste), [4, 8, 16]);
const gioca = (arg, esiti, o) => [...esiti].map((x) => P.registra("nicco", arg, "t", x === "1", o).fine).filter(Boolean).join();
const fatto = (arg) => P.valido(P.profilo("nicco").giorni[arg][P.oggi()]);
assert.equal(P.premioPossibile("nicco", ["x1"]), 2); assert.equal(P.premioPossibile("nicco", ["libero"]), 1); assert.equal(P.premioPossibile("nicco", ["x1", "x2"], true), 2);
assert.equal(P.saldo("nicco"), 0, "la prova non regala monete");
assert.equal(gioca("x1", "110"), ""); assert.equal(gioca("x1", "1100"), "fallito", "terzo errore: si riparte");
assert.equal(P.blocco("nicco", "x1").svolti, 0); assert.equal(fatto("x1"), false); assert.equal(P.saldo("nicco"), 0);
assert.equal(gioca("x1", "0011111111"), "superato", "8 su 10"); assert.equal(fatto("x1"), true);
assert.equal(P.saldo("nicco"), 2, "blocco + giorno di serie");
assert.equal(gioca("x2", "1".repeat(16) + "0000", { esercizi: 20 }), "superato", "16 su 20");
assert.equal(gioca("x3", "11101", { misto: true, esercizi: 5 }), "superato"); assert.equal(fatto("x3"), true);
assert.equal(P.blocco("nicco", "x3").svolti, 0, "il misto non tocca il blocco normale");
assert.equal(P.saldo("nicco"), 5);
assert.equal(gioca("libero", "1".repeat(40)).split(",").length, 4); assert.equal(fatto("libero"), false);
assert.equal(P.saldo("nicco"), 7, "al massimo 2 blocchi pagati al giorno");
assert.equal(P.premioPossibile("nicco", ["libero"]), 0); assert.equal(P.premioPossibile("nicco", ["x1"]), 1);
gioca("acaso", "1000".repeat(20)); assert.equal(P.saldo("nicco"), 7, "tirando a caso niente monete");
const { AVATAR } = await import("./personaggi.js");
assert.equal(AVATAR.filter((x) => !x.prezzo).length, 5);
const { RARITA } = await import("./personaggi.js"); const ordine = Object.keys(RARITA);
for (const q of ordine) { const z = AVATAR.filter((x) => x.rarita === q); assert.equal(z.length, 5, q); assert.equal(new Set(z.map((x) => x.prezzo)).size, 1); }
assert.equal(new Set(AVATAR.map((x) => x.id)).size, 25); assert.ok(AVATAR.every((x) => x.chi && x.dice && x.dice.length <= 125), "testi brevi");
for (const p of PROFILI) assert.ok(AVATAR.some((x) => x.id === p.avatar && !x.prezzo), "avatar iniziale gratuito");
AVATAR.forEach((x, i) => { assert.ok(x.rarita in RARITA); if (i) { const y = AVATAR[i - 1]; assert.ok(ordine.indexOf(x.rarita) >= ordine.indexOf(y.rarita) && (x.prezzo || 0) >= (y.prezzo || 0)); } });
assert.equal(P.compraAvatar("nicco", AVATAR.find((x) => x.id === "einstein")), false, "troppo caro");
assert.equal(P.compraAvatar("nicco", { id: "polo", prezzo: 3 }), true);
assert.equal(P.compraAvatar("nicco", { id: "polo", prezzo: 3 }), true, "già suo: non si paga due volte");
assert.equal(P.saldo("nicco"), 4);
{ const q = P.profilo("nicco"), prima = P.saldoDi(q); q.acquisti["avatar:ninja"] = 2; assert.equal(P.saldoDi(q), prima, "avatar tolto: rimborsato"); }
assert.deepEqual(P.profilo("neri").giorni, {}, "profili separati");
const A = JSON.parse(mem["eureka-v1"]), B = JSON.parse(JSON.stringify(A).replaceAll(A.disp, "altro"));
const U = P.unisci(A, B);
assert.equal(P.somma(U.profili.nicco.giorni.x1[P.oggi()])[0], 34);
assert.deepEqual(U.profili.nicco.acquisti, { "avatar:polo": 3 });
{ // dati salvati dalla prima versione (sei contatori, senza acquisti)
  const v = { v: 1, disp: "z", profili: { nicco: { giorni: { x1: { [P.oggi()]: { z: [10, 8, 10, 8, 0, 0] } } }, tipi: {}, attivi: { lista: [], t: 0 } } } };
  assert.equal(P.saldoDi({ acquisti: {}, ...v.profili.nicco }), 1); assert.ok(P.unisci(A, v).profili.nicco.acquisti);
}
assert.deepEqual(P.unisci(U, B), U, "unire due volte non raddoppia");

{ // record di tempo e monete doppie
  const R = (esiti, o) => { let e; for (const x of esiti) e = P.registra("neri", "tempo", "t", x === "1", o); return e; };
  const dieci = "1".repeat(10), e1 = R(dieci, { tempo: 60000 });
  assert.deepEqual([e1.fine, e1.presi, e1.doppio, e1.record.vecchio], ["superato", 1, 0, null], "primo record: niente 2x");
  const e2 = R("0" + "1".repeat(9), { tempo: 1000 }); assert.equal(e2.record, null, "con un errore niente record"); assert.equal(e2.presi, 1);
  assert.equal(P.saldo("neri"), 2);
  P.cambiaAttivo("neri", "tempo");
  const e3 = R(dieci, { tempo: 50000 }); assert.deepEqual([e3.presi, e3.doppio, e3.record.vecchio], [1, 1, 60000], "bonus di serie raddoppiato"); assert.equal(P.saldo("neri"), 4);
  assert.equal(R(dieci, { tempo: 55000 }).record, null); const e4 = R(dieci, { tempo: 40000 }); assert.deepEqual([e4.presi, e4.doppio, e4.record.vecchio], [0, 0, 50000], "monete finite: solo record");
  assert.equal(P.recordDi("neri", "tempo", 10).ms, 40000); assert.equal(P.recordDi("neri", "tempo", 20), null);
  assert.equal(R(dieci, { tempo: null }).record, null);
  const X = JSON.parse(mem["eureka-v1"]), Y = structuredClone(X); Y.profili.neri.record.tempo.ms = 30000;
  assert.equal(P.unisci(X, Y).profili.neri.record.tempo.ms, 30000); assert.equal(P.saldoDi(P.unisci(X, Y).profili.neri), 4, "unire non raddoppia i bonus");
  const { durata } = await import("./utili.js"); assert.equal(durata(83456), "1:23,4"); assert.equal(durata(5000, false), "0:05");
  const s = JSON.parse(mem["eureka-v1"]); delete s.profili.neri; mem["eureka-v1"] = JSON.stringify(s);
}
{ // regali
  const polo = AVATAR.find((x) => x.id === "polo"), eulero = AVATAR.find((x) => x.id === "eulero");
  assert.equal(P.regala("neri", "nicco", polo), false, "senza monete non si regala");
  const s = JSON.parse(mem["eureka-v1"]); s.profili.nicco.giorni.ricco = {};
  for (let i = 1; i <= 60; i++) s.profili.nicco.giorni.ricco[P.piu(P.oggi(), -i * 7)] = { d: [10, 10, 0, 0, 0, 0, 2, 0] };
  mem["eureka-v1"] = JSON.stringify(s);
  const prima = P.saldo("nicco");
  assert.equal(P.possiede("neri", eulero), false);
  assert.equal(P.regala("nicco", "neri", eulero), true); assert.equal(P.saldo("nicco"), prima - 40);
  assert.equal(P.possiede("neri", eulero), true); assert.equal(P.donatore("neri", eulero), "nicco"); assert.equal(P.possiede("nicco", eulero), false);
  assert.equal(P.regala("nicco", "neri", eulero), false, "non due volte"); assert.equal(P.saldo("nicco"), prima - 40); assert.equal(P.saldo("neri"), 0);
  assert.deepEqual(P.regaliNuovi("neri").map((r) => r.avatar.id), ["eulero"]); P.segnaVisto("neri", eulero); assert.equal(P.regaliNuovi("neri").length, 0);
  const K = JSON.parse(mem["eureka-v1"]); assert.ok(P.unisci(A, K).profili.nicco.acquisti["dono:neri:eulero"]); assert.ok(P.unisci(A, K).profili.neri.visti.eulero);
}

// --- uso offline: tutti i file sono nell'elenco ---
const sw = readFileSync("sw.js", "utf8");
const num_ = (f) => readFileSync(f, "utf8").match(/const VERSIONE = "(\d+\.\d+\.\d+)"/)[1]; assert.equal(num_("sw.js"), num_("app.js"), "stessa versione in sw.js e app.js");
for (const f of readdirSync(".")) if (!/^(sw\.js|test\.mjs|README\.md|cloudflare-worker\.js)$/.test(f)) assert.ok(sw.includes(`"${f}"`), "manca in sw.js: " + f);
console.log("Tutto a posto:", quanti, "esercizi controllati");
