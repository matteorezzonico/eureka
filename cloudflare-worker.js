// Eureka: archivio comune e promemoria. Si incolla in un Worker di Cloudflare.
// Collegamenti necessari:  DB = database D1   ·   CODICE = codice di famiglia (Secret)
// Attività programmata: ogni ora, "0 * * * *"
// Qui dentro non c'è nessun segreto: il codice di famiglia sta solo nelle impostazioni di Cloudflare.
const SITO = "https://matteorezzonico.github.io";
const FUSO = "Europe/Zurich";
const MAX = 1500000; // dimensione massima di un salvataggio

const enc = new TextEncoder();
const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const deb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const unisci = (...p) => { const t = new Uint8Array(p.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of p) { t.set(x, i); i += x.length; } return t; };
const normale = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");

let pronte = false;
async function tabelle(db) {
  if (pronte) return;
  await db.batch([
    // una riga per dispositivo: ognuno scrive solo la sua, quindi nessuno cancella i progressi di un altro
    db.prepare("CREATE TABLE IF NOT EXISTS dispositivi (disp TEXT PRIMARY KEY, stato TEXT NOT NULL, ora INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS promemoria (id TEXT PRIMARY KEY, profilo TEXT NOT NULL, nome TEXT NOT NULL, endpoint TEXT NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL, alle INTEGER NOT NULL, ultimo TEXT)"),
    db.prepare("CREATE TABLE IF NOT EXISTS chiavi (nome TEXT PRIMARY KEY, valore TEXT NOT NULL)"),
  ]);
  pronte = true;
}
async function stessoCodice(a, b) {
  const [x, y] = await Promise.all([a, b].map(async (s) => new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(normale(s))))));
  let d = 0;
  for (let i = 0; i < 32; i++) d |= x[i] ^ y[i];
  return d === 0;
}

// ---------- notifiche ----------
const EC = { name: "ECDSA", namedCurve: "P-256" };
// Le chiavi per le notifiche si creano da sole la prima volta e restano nel database.
async function chiavi(db) {
  const leggi = () => db.prepare("SELECT valore FROM chiavi WHERE nome = 'vapid'").first("valore");
  let v = await leggi();
  if (!v) {
    const k = await crypto.subtle.generateKey(EC, true, ["sign", "verify"]);
    v = JSON.stringify({ pubblica: b64(await crypto.subtle.exportKey("raw", k.publicKey)), privata: await crypto.subtle.exportKey("jwk", k.privateKey) });
    await db.prepare("INSERT OR IGNORE INTO chiavi (nome, valore) VALUES ('vapid', ?)").bind(v).run();
    v = await leggi();
  }
  return JSON.parse(v);
}
async function hkdf(sale, chiave, info, n) {
  const k = await crypto.subtle.importKey("raw", chiave, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: sale, info }, k, n * 8));
}
// Messaggio cifrato secondo lo standard Web Push (RFC 8291)
async function cifra(testo, p256dh, auth) {
  const loro = deb64(p256dh), DH = { name: "ECDH", namedCurve: "P-256" };
  const mie = await crypto.subtle.generateKey(DH, true, ["deriveBits"]), mia = new Uint8Array(await crypto.subtle.exportKey("raw", mie.publicKey));
  const segreto = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: await crypto.subtle.importKey("raw", loro, DH, false, []) }, mie.privateKey, 256));
  const ikm = await hkdf(deb64(auth), segreto, unisci(enc.encode("WebPush: info\0"), loro, mia), 32);
  const sale = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(sale, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16), nonce = await hkdf(sale, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const k = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const corpo = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, k, unisci(enc.encode(testo), new Uint8Array([2]))));
  return unisci(sale, new Uint8Array([0, 0, 16, 0, mia.length]), mia, corpo);
}
async function invia(db, r, messaggio) {
  const v = await chiavi(db), parte = (o) => b64(enc.encode(JSON.stringify(o)));
  const testa = parte({ typ: "JWT", alg: "ES256" }) + "." + parte({ aud: new URL(r.endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: SITO + "/eureka/" });
  const k = await crypto.subtle.importKey("jwk", v.privata, EC, false, ["sign"]);
  const firma = b64(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, k, enc.encode(testa)));
  const e = await fetch(r.endpoint, {
    method: "POST", body: await cifra(JSON.stringify(messaggio), r.p256dh, r.auth),
    headers: { Authorization: `vapid t=${testa}.${firma}, k=${v.pubblica}`, "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "14400", Urgency: "normal" },
  });
  if (e.status === 404 || e.status === 410) await db.prepare("DELETE FROM promemoria WHERE id = ?").bind(r.id).run(); // notifiche disattivate dal dispositivo
  return e.status;
}
function adesso(ms) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: FUSO, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return { data: `${p.year}-${p.month}-${p.day}`, ora: Number(p.hour) };
}
async function ricorda(db, ms) {
  await tabelle(db);
  const { data, ora } = adesso(ms);
  const { results: chi } = await db.prepare("SELECT * FROM promemoria WHERE alle = ? AND (ultimo IS NULL OR ultimo <> ?)").bind(ora, data).all();
  if (!chi.length) return 0;
  // chi ha già giocato oggi, su un dispositivo qualsiasi, non riceve niente
  const giocato = new Set(), conSerie = new Set();
  const { results: righe } = await db.prepare("SELECT stato FROM dispositivi").all();
  for (const { stato } of righe) for (const [id, p] of Object.entries(JSON.parse(stato).profili || {})) {
    if (Object.values(p.giorni || {}).some((g) => Object.values(g[data] || {}).some((c) => c[0] > 0))) giocato.add(id);
    if (p.attivi?.lista?.length) conSerie.add(id);
  }
  let inviati = 0;
  for (const r of chi) {
    if (!giocato.has(r.profilo)) {
      const testo = conSerie.has(r.profilo) ? "Oggi non hai ancora giocato: bastano pochi minuti per tenere vive le tue serie." : "Oggi non hai ancora giocato: bastano pochi minuti!";
      const esito = await invia(db, r, { titolo: `${r.nome}, è l'ora di Eureka!`, testo, vai: "#/" + r.profilo }).catch(() => 0);
      if (esito < 200 || esito >= 300) continue;
      inviati++;
    }
    await db.prepare("UPDATE promemoria SET ultimo = ? WHERE id = ?").bind(data, r.id).run();
  }
  return inviati;
}

// ---------- richieste dell'app ----------
const testo = (s, max) => typeof s === "string" && s.length > 0 && s.length <= max;
export default {
  async fetch(req, env) {
    const cors = { "Access-Control-Allow-Origin": env.ORIGINE || SITO, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Max-Age": "86400", "Cache-Control": "no-store" };
    const json = (o, status = 200) => Response.json(o, { status, headers: cors });
    try {
      if (req.method === "OPTIONS") return new Response(null, { headers: cors });
      const codiceOk = normale(env.CODICE).length >= 12;
      if (req.method === "GET") {
        let database = false;
        if (env.DB) { await tabelle(env.DB); database = true; }
        return json({ eureka: "ok", database, codice: codiceOk ? true : env.CODICE ? "troppo corto: almeno 12 caratteri" : false });
      }
      if (req.method !== "POST") return json({ errore: "metodo" }, 405);
      if (!env.DB || !codiceOk) return json({ errore: "configurazione" }, 503);
      const codice = decodeURIComponent((req.headers.get("Authorization") || "").replace(/^Bearer /, ""));
      if (!await stessoCodice(codice, env.CODICE)) return json({ errore: "codice" }, 401);
      const corpo = await req.text();
      if (corpo.length > MAX) return json({ errore: "troppo grande" }, 413);
      const d = JSON.parse(corpo), db = env.DB, via = new URL(req.url).pathname;
      await tabelle(db);

      if (via === "/sync") {
        const s = d.stato;
        if (s?.v !== 1 || !/^[a-z0-9]{1,16}$/.test(s.disp) || typeof s.profili !== "object") return json({ errore: "dati" }, 400);
        const ora = Date.now(), dopo = Number(d.dopo) || 0;
        await db.prepare("INSERT INTO dispositivi (disp, stato, ora) VALUES (?1, ?2, ?3) ON CONFLICT(disp) DO UPDATE SET stato = ?2, ora = ?3").bind(s.disp, JSON.stringify(s), ora).run();
        // solo le novità degli altri, con un minuto di margine
        const { results } = await db.prepare("SELECT stato FROM dispositivi WHERE disp <> ? AND ora > ?").bind(s.disp, dopo - 60000).all();
        return json({ ora, altri: results.map((r) => JSON.parse(r.stato)), chiave: (await chiavi(db)).pubblica });
      }
      if (via === "/promemoria") {
        if (!testo(d.disp, 16) || !testo(d.profilo, 20)) return json({ errore: "dati" }, 400);
        const id = d.disp + ":" + d.profilo;
        if (!d.attivo) { await db.prepare("DELETE FROM promemoria WHERE id = ?").bind(id).run(); return json({ ok: true }); }
        const s = d.iscrizione, alle = Number(d.alle);
        if (!testo(d.nome, 30) || !testo(s?.endpoint, 1000) || !s.endpoint.startsWith("https://") || !testo(s.keys?.p256dh, 200) || !testo(s.keys?.auth, 60) || !(alle >= 0 && alle <= 23)) return json({ errore: "dati" }, 400);
        await db.prepare("INSERT OR REPLACE INTO promemoria (id, profilo, nome, endpoint, p256dh, auth, alle, ultimo) VALUES (?, ?, ?, ?, ?, ?, ?, NULL)").bind(id, d.profilo, d.nome, s.endpoint, s.keys.p256dh, s.keys.auth, alle).run();
        if (!d.prova) return json({ ok: true });
        const esito = await invia(db, { id, endpoint: s.endpoint, p256dh: s.keys.p256dh, auth: s.keys.auth }, { titolo: "Promemoria attivo!", testo: `${d.nome}, ti avviso alle ${alle} se non hai ancora giocato.`, vai: "#/" + d.profilo });
        return json({ ok: esito >= 200 && esito < 300, esito });
      }
      return json({ errore: "indirizzo" }, 404);
    } catch (e) {
      console.error(e);
      return json({ errore: "interno" }, 500);
    }
  },
  async scheduled(evento, env, ctx) {
    ctx.waitUntil(ricorda(env.DB, evento.scheduledTime));
  },
};
