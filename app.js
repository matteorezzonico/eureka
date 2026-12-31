import { PROFILI, argomentiDi } from "./catalogo.js";
import { personaggio, AVATAR, COLORI, RARITA } from "./personaggi.js";
import { REGOLE, LIVELLI, oggi, valido, livello, profilo, registra, cambiaAttivo, tipoDaAllenare, bisogno,
  saldo, statoDi, blocco, giuste, compraAvatar, compraGiorni, possiede, cambiaAspetto, premioPossibile, recordDi,
  donatore, regala, regaliNuovi, segnaVisto } from "./progressi.js";
import * as Sync from "./sync.js";
import { esc, testo, mescola, durata, MENO } from "./utili.js";

// Uguale al numero in sw.js: va aumentato a ogni pubblicazione.
const VERSIONE = "1.1.0";
document.getElementById("versione").textContent = "Eureka v" + VERSIONE;
const app = document.getElementById("app");
const $ = (s) => app.querySelector(s);
const MISTO = "misto", LOOK = "look";
let sess = null; // esercizio in corso
let giornoMostrato = oggi();

// ---------- pezzi comuni ----------
const MEDAGLIA = (c, o) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 1h5l1 6-3 2zM18 1h-5l-1 6 3 2z" fill="${o}"/><circle cx="12" cy="15" r="7.5" fill="${c}"/><path d="M12 10.5l1.4 2.9 3.2.4-2.3 2.2.6 3.1-2.9-1.5-2.9 1.5.6-3.1-2.3-2.2 3.2-.4z" fill="${o}"/></svg>`;
const COPPA = (c, o) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 6H3.5c0 4 1.5 5.5 4.5 5.5M17 6h3.5c0 4-1.5 5.5-4.5 5.5" fill="none" stroke="${o}" stroke-width="2"/><path d="M6.5 3h11v6.5a5.5 5.5 0 0 1-11 0z" fill="${c}"/><path d="M10.7 14.5h2.6V18h-2.6z" fill="${o}"/><path d="M7 18h10v3.5H7z" fill="${c}"/></svg>`;
const ICONE = { verde: MEDAGLIA("#5BE08A", "#2A9C57"), oro: MEDAGLIA("#FFC93C", "#C98B00"), coppa: COPPA("#FFC93C", "#C98B00") };
const SPENTE = { verde: MEDAGLIA("#4A519F", "#353B80"), oro: MEDAGLIA("#4A519F", "#353B80"), coppa: COPPA("#4A519F", "#353B80") };
const FIAMMA = `<svg class="fiamma" viewBox="0 0 26 30" aria-hidden="true"><path d="M13 0c2 6 11 9 11 18a11 11 0 0 1-22 0c0-5 3-7 4-11 2 1 3 3 3 5 3-3 4-7 4-12z" fill="currentColor"/><path d="M13 15c1 3 5 5 5 9a5 5 0 0 1-10 0c0-4 4-5 5-9z" fill="#fff" opacity=".75"/></svg>`;
const quanti = (a, misto) => (a.blocco || REGOLE.esercizi) / (misto ? 2 : 1);
const giorni = (n) => n + (n === 1 ? " giorno" : " giorni");
const tuttiDi = (p) => p.materie.flatMap((m) => argomentiDi(m).map((a) => ({ ...a, materia: m })));
const attiviDi = (p) => { const l = profilo(p.id).attivi.lista; return tuttiDi(p).filter((a) => l.includes(a.id)); };
const stato = (p, a) => statoDi(p.id, a.id);
const MONETA = `<svg class="moneta" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#C98B00"/><circle cx="12" cy="11" r="10" fill="#FFC93C"/><circle cx="12" cy="11" r="7" fill="none" stroke="#C98B00" stroke-width="1.6"/><path d="M14.2 7H10v8h4.2M10 11h3.5" fill="none" stroke="#C98B00" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const monete = (n) => n + (n === 1 ? " moneta" : " monete");
// Il premio sul pulsante "Gioca": le monete che si prendono superando il prossimo blocco
function incentivo(p, ids, misto) {
  const n = premioPossibile(p.id, ids, misto);
  return n ? { html: `<span class="premio-btn">+${n} ${MONETA}</span>`, voce: `, vale ${monete(n)}` } : { html: `<span class="premio-btn">✓</span>`, voce: ", monete di oggi già prese" };
}
const targa = (a) => `<span class="targa">${RARITA[a.rarita]}</span>`;
function aspetto(p) {
  const d = profilo(p.id), a = AVATAR.find((x) => x.id === d.aspetto.avatar);
  return { avatar: a && possiede(p.id, a) ? a.id : p.avatar, colore: COLORI.find((c) => c.id === d.aspetto.colore) || COLORI.find((c) => c.id === p.colore) };
}
const tinta = (c) => `style="--c:${c.chiaro};--c-giu:${c.scuro}"`;
function mostraSaldo(p, salta) {
  const el = document.getElementById("saldo");
  el.hidden = !p;
  if (!p) return;
  const n = saldo(p.id);
  el.href = `#/${p.id}/${LOOK}`;
  el.setAttribute("aria-label", `Hai ${monete(n)}. Apri il negozio`);
  el.innerHTML = MONETA + `<b>${n}</b>`;
  if (salta) { el.classList.remove("salta"); void el.offsetWidth; el.classList.add("salta"); }
}
const OROLOGIO = `<svg class="orologio" viewBox="0 0 24 24" role="img" aria-label="Record"><path d="M9 1h6M12 1v4M19 6l2-2" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><circle cx="12" cy="14" r="8.5" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M12 9.5V14l3 2" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`;
const INFO = `<button class="tondo" type="button" id="info" aria-label="Come funzionano le serie">i</button>`;

function testata(titolo, indietro, extra = "") {
  return `<header class="testata">${indietro ? `<a class="tondo" href="${indietro[0]}" aria-label="Torna a: ${esc(indietro[1])}">‹</a>` : ""}<h1 tabindex="-1">${esc(titolo)}</h1>${extra ? `<div class="spinge fila">${extra}</div>` : ""}</header>`;
}
function serie(st) {
  const prese = LIVELLI.filter((l) => st.migliore >= l.giorni).map((l) => l.nome);
  const oggiTxt = st.fattoOggi ? "Oggi fatto!" : st.serie ? "Oggi da fare" : "Parti oggi";
  return `<div class="serie ${livello(st.serie)}">
    <div class="conta">${FIAMMA}<b>${giorni(st.serie)}</b><span class="spinge piccolo tenue">${st.recupero ? "Pausa usata · " : ""}${oggiTxt}</span></div>
    <div class="pista" role="img" aria-label="${prese.length ? "Conquistate: " + esc(prese.join(", ")) : "Nessuna medaglia ancora"}"><div class="pieno" style="width:${Math.min(st.serie / 15, 1) * 100}%"></div>
    ${LIVELLI.map((l) => `<span class="tappa" style="left:${l.giorni / 15 * 100}%">${(st.migliore >= l.giorni ? ICONE : SPENTE)[l.id]}</span>`).join("")}</div></div>`;
}
// conSerie: la scheda completa della pagina personale. Nelle materie resta solo l'essenziale.
function scheda(p, a, conSerie) {
  const st = stato(p, a), inc = incentivo(p, [a.id]), rec = recordDi(p.id, a.id, quanti(a));
  return `<article class="scheda arg" data-id="${a.id}" data-materia="${a.materia.id}"><div class="arg-su"><div class="icona">${a.icona}</div><div><h3>${esc(a.nome)}</h3><p class="piccolo tenue">${esc(a.nota)}</p>${rec ? `<p class="piccolo rec">${OROLOGIO} ${durata(rec.ms)}</p>` : ""}</div></div>
    ${conSerie && st.offerta ? `<button class="btn salva" type="button" data-salva="${a.id}">Salva la serie da ${giorni(st.offerta.serie)} ${MONETA}${st.offerta.costo}</button>` : ""}
    ${conSerie ? serie(st) : ""}
    <div class="fila"><a class="btn primario" href="#/${p.id}/${a.materia.id}/${a.id}" aria-label="Gioca: ${esc(a.nome)}${inc.voce}">Gioca ${inc.html}</a>
    ${conSerie ? `<button class="btn" type="button" data-togli="${a.id}" aria-label="Togli la serie: ${esc(a.nome)}">Togli</button>` : ""}</div></article>`;
}
// Si sceglie un argomento per un posto libero
async function scegliSerie(p) {
  const attivi = profilo(p.id).attivi.lista;
  const voci = p.materie.map((m) => {
    const liberi = argomentiDi(m).filter((a) => !attivi.includes(a.id));
    return liberi.length ? `<h3>${esc(m.nome)}</h3><div class="scelte" data-materia="${m.id}">${liberi.map((a) => {
      const prese = LIVELLI.filter((l) => stato(p, a).migliore >= l.giorni);
      return `<button class="btn scelta-serie" type="button" data-chiudi="serie:${a.id}"><span class="icona">${a.icona}</span><span>${esc(a.nome)}</span>${prese.length ? `<span class="spinge mini" role="img" aria-label="Medaglie già conquistate">${prese.map((l) => ICONE[l.id]).join("")}</span>` : ""}</button>`;
    }).join("")}</div>` : "";
  }).join("");
  const v = await finestra(`<h2 id="titolo-finestra">Scegli una serie</h2><p class="tenue piccolo">Un blocco superato al giorno la fa crescere.</p><div class="elenco">${voci}</div><button class="btn" type="button" data-chiudi="no">Annulla</button>`);
  if (!v.startsWith("serie:")) return;
  cambiaAttivo(p.id, v.slice(6));
  vai();
  app.querySelector(`[data-togli="${v.slice(6)}"]`)?.closest(".arg").querySelector(".primario").focus({ preventScroll: true });
}
async function togliSerie(p, idA) {
  const a = tuttiDi(p).find((x) => x.id === idA), n = stato(p, a).serie;
  if (n && !await conferma("Togli la serie?", `<p>${esc(a.nome)} è a ${giorni(n)}. Se la togli, i giorni non contano più. Medaglie e monete restano.</p>`, "Togli")) return;
  cambiaAttivo(p.id, idA);
  vai();
}
function finestra(html) {
  const d = document.createElement("dialog");
  d.innerHTML = html;
  d.setAttribute("aria-labelledby", "titolo-finestra");
  d.addEventListener("click", (e) => { if (e.target === d) d.close(); else if (e.target.closest("[data-chiudi]")) d.close(e.target.closest("[data-chiudi]").dataset.chiudi); });
  document.body.append(d);
  d.showModal();
  return new Promise((fine) => d.addEventListener("close", () => { d.remove(); fine(d.returnValue); }));
}
function apriRegole() {
  finestra(`<h2 id="titolo-finestra">Serie</h2><ul>
    <li><span>1</span><span>blocco superato al giorno fa avanzare la serie</span></li>
    <li><span class="stretto">${REGOLE.percento}%</span><span>di risposte giuste al primo colpo per superare un blocco. Con troppi errori si riparte da zero</span></li>
    ${LIVELLI.map((l) => `<li><span>${ICONE[l.id]}</span><span>${l.giorni} giorni di fila: ${esc(l.nome.toLowerCase())}</span></li>`).join("")}
    <li><span>1</span><span>giorno di pausa a settimana è gratis</span></li>
    <li><span>${REGOLE.maxAttivi}</span><span>serie al massimo nello stesso momento</span></li></ul>
    <h2>Monete</h2><ul>
    <li><span>+1</span><span>ogni blocco superato, fino a ${REGOLE.paghe} al giorno per argomento</span></li>
    <li><span>+1</span><span>ogni giorno di serie. Diventano ${LIVELLI.map((l) => l.alGiorno).join(", ").replace(/, (\d)$/, " e $1")} con verde, oro e coppa</span></li>
    <li><span>${ICONE.coppa}</span><span>la prima volta: verde +${LIVELLI[0].premio}, oro +${LIVELLI[1].premio}, coppa +${LIVELLI[2].premio}</span></li>
    <li><span>2×</span><span>se batti il tuo record di tempo con tutte le risposte giuste</span></li>
    <li><span>−${REGOLE.recupero.costo}</span><span>per salvare una serie, per ogni giorno saltato. Hai ${REGOLE.recupero.entro} giorni di tempo</span></li></ul>
    <button class="btn primario" type="button" data-chiudi="no">Ho capito</button>`);
}
// Con "si" ha due pulsanti e risponde true o false. "altri" sono pulsanti in più: { valore: testo }.
async function conferma(titolo, corpo, si, { altri = {}, no = si ? "No, aspetta" : "Va bene" } = {}) {
  const v = await finestra(`<div class="centro"><h2 id="titolo-finestra">${esc(titolo)}</h2>${corpo}</div>
    <div class="fila due"><button class="btn" type="button" data-chiudi="no">${no}</button>${si ? `<button class="btn verde" type="button" data-chiudi="si">${si}</button>` : ""}</div>
    ${Object.entries(altri).map(([k, t]) => `<button class="btn dono" type="button" data-chiudi="${k}">${t}</button>`).join("")}`);
  return v in altri ? v : v === "si";
}
async function salvaSerie(p, idA) {
  const a = tuttiDi(p).find((x) => x.id === idA), o = stato(p, a).offerta, n = saldo(p.id);
  if (!o) return vai();
  if (n < o.costo) return conferma("Monete insufficienti", `<p>Per salvare la serie servono ${monete(o.costo)}: te ne mancano ${o.costo - n}.</p>`);
  if (await conferma("Salvi la serie?", `<p>${esc(a.nome)} torna a ${giorni(o.serie)}. ${o.date.length === 1 ? "Ricompri 1 giorno saltato" : `Ricompri ${o.date.length} giorni saltati`} e ti restano ${monete(n - o.costo)}.</p>`, `Salva ${MONETA}${o.costo}`)) { compraGiorni(p.id, idA); vai(); mostraSaldo(p, true); }
}
const PACCO = `<svg class="pacco" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11h18v11H3z" fill="#FF6F91"/><path d="M2 7h20v5H2z" fill="#FF8FAA"/><path d="M10 7h4v15h-4z" fill="#FFD84D"/><path d="M12 7C6 7 5 1 8.5 1.5 11 2 12 7 12 7zM12 7c6 0 7-6 3.5-5.5C13 2 12 7 12 7z" fill="none" stroke="#FFD84D" stroke-width="2" stroke-linejoin="round"/></svg>`;
const parla = (p, a) => `<div class="fumetto sopra"><p>${esc(a.dice)}</p></div><div class="cubo ${a.rarita}" ${tinta(aspetto(p).colore)}>${personaggio(a.id, "felice")}${targa(a)}</div>`;
// I pulsanti "Regala a…", solo se l'altro non ha già il personaggio e le monete bastano
const doni = (p, a) => Object.fromEntries(PROFILI.filter((x) => x.id !== p.id && !possiede(x.id, a) && saldo(p.id) >= a.prezzo)
  .map((x) => ["dono:" + x.id, `${PACCO} Regala a ${esc(x.nome)} ${MONETA}${a.prezzo}`]));
async function faiRegalo(p, idAltro, a) {
  const altro = PROFILI.find((x) => x.id === idAltro), n = saldo(p.id);
  const figura = `<div class="cubo ${a.rarita}" ${tinta(aspetto(altro).colore)}>${personaggio(a.id, "felice")}${targa(a)}</div>`;
  if (!await conferma(`Regali ${a.nome} a ${altro.nome}?`, `${figura}<p>Spendi ${monete(a.prezzo)} e te ne restano ${n - a.prezzo}. Il regalo non si può riprendere.</p>`, `Regala ${PACCO}`)) return;
  if (!regala(p.id, altro.id, a)) return;
  vistaLook(p); mostraSaldo(p, true);
  conferma("Regalo pronto!", `${figura}<p>${esc(altro.nome)} lo troverà appena entra nel suo profilo.</p>`);
  coriandoli();
}
async function apriRegali(p) {
  for (const { avatar: a, da } of regaliNuovi(p.id)) {
    segnaVisto(p.id, a);
    const chi = PROFILI.find((x) => x.id === da);
    const risposta = conferma(`${chi ? chi.nome : "Qualcuno"} ti ha fatto un regalo!`, `${parla(p, a)}<p><b>${esc(a.nome)}</b> adesso è tuo.</p>`, "Usalo subito", { no: "Grazie!" });
    coriandoli();
    if (await risposta) {
      cambiaAspetto(p.id, { avatar: a.id });
      vai();
    }
  }
}
async function chiE(p, idAv) {
  const a = AVATAR.find((x) => x.id === idAv);
  const v = await conferma(a.nome, `${parla(p, a)}<p class="piccolo tenue">${esc(a.chi)}</p>`, null, { altri: doni(p, a) });
  if (v) faiRegalo(p, v.slice(5), a);
}
async function scegliAvatar(p, idAv) {
  const a = AVATAR.find((x) => x.id === idAv), n = saldo(p.id);
  if (!possiede(p.id, a)) {
    const figura = parla(p, a);
    if (n < a.prezzo) return conferma(a.nome, `${figura}<p>Costa ${monete(a.prezzo)}: te ne mancano ${a.prezzo - n}.</p>`);
    const v = await conferma(`Compri ${a.nome}?`, `${figura}<p>Ti restano ${monete(n - a.prezzo)}.</p>`, `Compra ${MONETA}${a.prezzo}`, { altri: doni(p, a) });
    if (typeof v === "string") return faiRegalo(p, v.slice(5), a);
    if (!v || !compraAvatar(p.id, a)) return;
    coriandoli();
  }
  cambiaAspetto(p.id, { avatar: a.id });
  vistaLook(p, "felice"); mostraSaldo(p, true);
  app.querySelector(`[data-avatar="${a.id}"]`)?.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ---------- schermate ----------
function vistaChi() {
  app.innerHTML = `<div class="chi pila">${testata("Chi gioca?")}
    <nav class="persone">${PROFILI.map((p) => { const l = aspetto(p); return `<a class="persona" data-id="${p.id}" ${tinta(l.colore)} href="#/${p.id}">${personaggio(l.avatar)}<b>${esc(p.nome)}</b></a>`; }).join("")}</nav>${Sync.disponibile() ? `<div class="centro-riga"><button class="btn piccolo-btn" type="button" id="collega">${Sync.collegato() ? "✓ Dispositivi collegati" : "Collega i dispositivi"}</button></div>` : ""}</div>`;
}

const SEGNI = { mate: ["+", "%", "="], ita: ["è", "«»", "?"] };
function vistaHome(p) {
  const scelti = attiviDi(p), daFare = scelti.filter((a) => !stato(p, a).fattoOggi).length;
  const haEsercizi = tuttiDi(p).length > 0, look = aspetto(p);
  const frase = !haEsercizi ? "I tuoi esercizi arrivano presto." : !scelti.length ? "Aggiungi la tua prima serie qui sotto."
    : daFare ? `Oggi ${daFare === 1 ? "ti manca 1 serie" : `ti mancano ${daFare} serie`}.` : "Tutte le serie di oggi sono fatte!";
  const materie = p.materie.map((m) => {
    const n = argomentiDi(m).length;
    return `<a class="materia" data-materia="${m.id}" data-id="${m.id}" href="#/${p.id}/${m.id}"><div class="segni" aria-hidden="true">${(SEGNI[m.id] || []).map((s) => `<span>${s}</span>`).join("")}</div>
      <h2>${esc(m.nome)}</h2><p>${n ? n + (n === 1 ? " argomento" : " argomenti") : "In arrivo"}</p></a>`;
  }).join("");
  const slot = Array.from({ length: REGOLE.maxAttivi - scelti.length }, () => `<button class="scheda vuoto" type="button" data-aggiungi="1"><span class="piu" aria-hidden="true">+</span><span>Aggiungi una serie</span></button>`).join("");
  const incMisto = scelti.length > 1 ? incentivo(p, scelti.filter((a) => !stato(p, a).fattoOggi).map((a) => a.id), true) : null;
  app.innerHTML = `<header class="fila barra-su"><a class="btn" href="#/">Cambia giocatore</a></header>
    <section class="eroe"><a class="cubo" ${tinta(look.colore)} href="#/${p.id}/${LOOK}" aria-label="Cambia avatar e colore">${personaggio(look.avatar, haEsercizi && scelti.length && !daFare ? "felice" : "calmo")}<span>Cambia look</span></a><div class="fumetto"><h1 tabindex="-1">Ciao ${esc(p.nome)}!</h1><p>${frase}</p></div></section>
    <nav class="materie" aria-label="Materie">${materie}</nav>` + (haEsercizi ? `<div class="fila"><h2>Le mie serie</h2><div class="spinge">${INFO}</div></div>
    <section class="griglia">${scelti.map((a) => scheda(p, a, true)).join("")}${slot}</section>` + (scelti.length > 1
      ? `<section class="scheda misto"><div><h2>Allenamento misto</h2><p class="tenue">Mezzo blocco per ogni argomento: tutte le serie avanzano insieme.</p></div><a class="btn verde" href="#/${p.id}/${MISTO}" aria-label="Gioca il misto${incMisto.voce}">Gioca il misto ${incMisto.html}</a></section>` : "") : "") + promemoria(p);
}

// ---------- collegamento e promemoria ----------
const ORE = Array.from({ length: 14 }, (_, i) => i + 8);
function promemoria(p) {
  if (!Sync.collegato()) return "";
  const alle = Sync.promemoriaDi(p.id);
  if (!Sync.puoNotificare()) return `<section class="scheda misto"><div><h2>Promemoria</h2><p class="tenue">Per riceverlo, apri Eureka dall'icona sulla schermata Home o nel Dock.</p></div></section>`;
  return `<section class="scheda misto"><div><h2>Promemoria</h2><p class="tenue">${alle === null ? "Una notifica al giorno su questo dispositivo, solo se non hai ancora giocato." : `Attivo su questo dispositivo, alle ${alle}.`}</p></div>
    ${alle === null ? `<label class="ora">Alle <select id="ora">${ORE.map((h) => `<option value="${h}"${h === 17 ? " selected" : ""}>${h}:00</option>`).join("")}</select></label><button class="btn verde" type="button" data-promemoria="si">Attiva</button>` : `<button class="btn" type="button" data-promemoria="no">Spegni</button>`}</section>`;
}
const ERRORI = {
  codice: "Il codice non è quello giusto. Controllalo e riprova.",
  configurazione: "Il server non è ancora configurato del tutto.",
  permesso: "Le notifiche sono bloccate. Si attivano nelle impostazioni del dispositivo, alla voce Eureka.",
};
const spiega = (e) => ERRORI[e.message] || "Non riesco a raggiungere il server. Controlla la connessione e riprova.";
async function collega() {
  if (Sync.collegato()) {
    if (await conferma("Dispositivi collegati", "<p>I progressi si aggiornano da soli su tutti i dispositivi con lo stesso codice.</p>", null, { altri: { stacca: "Scollega questo dispositivo" } }) === "stacca") { Sync.scollega(); vai(); }
    return;
  }
  let codice = "";
  const scelta = conferma("Collega i dispositivi", `<p>Scrivi il codice di famiglia. È lo stesso su tutti i dispositivi.</p><input id="codice" class="campo" type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" aria-label="Codice di famiglia">`, "Collega");
  const campo = document.getElementById("codice");
  campo.addEventListener("input", () => { codice = campo.value; });
  campo.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); campo.closest("dialog").querySelector("[data-chiudi=si]").click(); } });
  campo.focus();
  if (!await scelta || !codice.trim()) return;
  try { await Sync.sincronizza(codice.trim()); } catch (e) { return conferma("Non collegato", `<p>${spiega(e)}</p>`); }
  vai();
  conferma("Collegato!", "<p>I progressi di questo dispositivo e degli altri ora sono uniti.</p>");
}
async function cambiaPromemoria(p, b) {
  const alle = Number($("#ora")?.value);
  b.disabled = true;
  try { if (b.dataset.promemoria === "si") await Sync.attivaPromemoria(p, alle); else await Sync.spegniPromemoria(p); }
  catch (e) { b.disabled = false; return conferma("Promemoria non cambiato", `<p>${spiega(e)}</p>`); }
  vai();
}

function vistaMateria(p, m) {
  app.innerHTML = testata(m.nome, ["#/" + p.id, "Home"]) + (m.categorie.length
    ? m.categorie.map((c) => `<section class="categoria"><h2>${esc(c.nome)}</h2><div class="griglia">${c.argomenti.map((a) => scheda(p, { ...a, materia: m }, false)).join("")}</div></section>`).join("")
    : `<section class="eroe">${personaggio(aspetto(p).avatar, "pensa")}<div class="fumetto"><p>Gli esercizi di ${esc(m.nome.toLowerCase())} non ci sono ancora.</p></div></section>`);
}

function vistaLook(p, umore = "calmo") {
  const l = aspetto(p), mioAvatar = AVATAR.find((a) => a.id === l.avatar);
  const casella = (a) => {
    const mio = possiede(p.id, a), da = PROFILI.find((x) => x.id === donatore(p.id, a)), su = a.id === l.avatar;
    return `<div class="posto"><button class="avatar ${a.rarita}${su ? " su" : ""}" type="button" data-avatar="${a.id}" aria-pressed="${su}" aria-label="${esc(a.nome)}, ${RARITA[a.rarita]}${mio ? "" : ", costa " + monete(a.prezzo)}">${targa(a)}${personaggio(a.id)}<b>${esc(a.nome)}</b>${mio ? `<span class="piccolo">${su ? "✓ In uso" : da ? "Regalo di " + esc(da.nome) : "Usa"}</span>` : `<span class="prezzo">${MONETA}${a.prezzo}</span>`}</button><button class="info ${a.rarita}" type="button" data-chi="${a.id}" aria-label="Chi è ${esc(a.nome)}"><span>i</span></button></div>`;
  };
  app.innerHTML = testata("Il tuo look", ["#/" + p.id, "Home"], INFO) + `<div class="look">
    <div class="persona fermo ${mioAvatar.rarita}" ${tinta(l.colore)}>${targa(mioAvatar)}${personaggio(l.avatar, umore)}<b>${esc(p.nome)}</b></div>
    <section class="categoria"><div class="fumetto"><p>${esc(mioAvatar.dice)}</p><p class="piccolo firma">${esc(mioAvatar.nome)}, ${esc(mioAvatar.chi[0].toLowerCase() + mioAvatar.chi.slice(1))}</p></div><h2>Colore</h2><div class="colori">${COLORI.map((c) => `<button type="button" class="colore" data-colore="${c.id}" ${tinta(c)} aria-label="Colore ${c.id}" aria-pressed="${c === l.colore}">${c === l.colore ? "✓" : ""}</button>`).join("")}</div></section></div>
    <section class="categoria"><h2>Personaggi</h2><div class="vetrina">${AVATAR.map(casella).join("")}</div></section>`;
}

// ---------- esercizio ----------
function vistaEsercizio(p, argomenti, misto, indietro) {
  sess = { p, argomenti, misto, coda: [], giri: {}, es: null, indietro: indietro[0], tempo: misto ? null : riprendiTempo(p, argomenti[0]), finale: null, incasso: 0 };
  app.innerHTML = testata(misto ? "Allenamento misto" : argomenti[0].nome, indietro) +
    `<section class="scheda obiettivo pila" id="obiettivo"></section><div id="premio" aria-live="polite"></div>
     <main class="lavoro"><section class="scheda foglio-es">
       <p class="tenue" id="consegna"></p><div class="expr" id="expr"></div>
       <div class="reazione"><div id="faccia"></div><div class="esito" id="esito" aria-live="polite"></div></div>
       <div class="azioni"><button class="btn" id="soluzione" type="button">Mostra la soluzione</button><button class="btn" id="avanti" type="button"></button></div>
     </section><section class="scheda" id="tasti"></section></main>`;
  prossimo();
}

// ---------- cronometro ----------
// Conta solo il tempo passato sulle domande: si ferma mentre si legge la soluzione.
const CHIAVE_TEMPI = "eureka-tempi", PENALITA = 5000;
function tempi(scrivi) {
  try {
    const t = JSON.parse(localStorage.getItem(CHIAVE_TEMPI)) || {};
    if (!scrivi) return t;
    scrivi(t);
    localStorage.setItem(CHIAVE_TEMPI, JSON.stringify(t));
  } catch (e) { /* senza salvataggio il cronometro funziona lo stesso */ }
  return {};
}
// Chi rientra a metà blocco ritrova il suo tempo, con la penalità di chi cambia numeri.
function riprendiTempo(p, a) {
  const b = blocco(p.id, a.id);
  if (!b.svolti) return { ms: 0, svolti: 0, valido: true, da: null };
  const t = tempi()[p.id + ":" + a.id];
  return t && t.data === oggi() && t.svolti === b.svolti ? { ms: t.ms + PENALITA, svolti: b.svolti, valido: true, da: null } : { ms: 0, svolti: b.svolti, valido: false, da: null };
}
const trascorso = (t) => t.ms + (t.da ? Date.now() - t.da : 0);
function fermaTempo() {
  const t = sess?.tempo;
  if (t?.da) { t.ms = trascorso(t); t.da = null; }
}
function disegnaTempo() {
  const el = document.getElementById("tempo"), t = sess?.tempo;
  if (!el || !t) return;
  const rec = recordDi(sess.p.id, sess.arg.id, quanti(sess.arg)), ms = trascorso(t);
  el.textContent = t.valido ? durata(ms, false) : "–";
  el.parentElement.classList.toggle("avanti", !!rec && t.valido && !sess.sbagliato && ms < rec.ms);
  el.parentElement.classList.toggle("spento", !t.valido || sess.sbagliato);
}
setInterval(disegnaTempo, 200);

function prossimoArgomento() {
  if (!sess.misto) return sess.argomenti[0];
  if (!sess.coda.length) {
    // Un giro per tutti gli argomenti; chi ha già finito per oggi lascia il posto agli altri.
    const g = profilo(sess.p.id).giorni;
    const mancano = sess.argomenti.filter((a) => !valido(g[a.id]?.[oggi()]));
    sess.coda = mescola(mancano.length ? mancano : sess.argomenti);
  }
  return sess.coda.pop();
}
function prossimoTipo(arg) {
  const tipi = Object.keys(arg.modulo.tipi);
  if (!arg.modulo.alterna) return tipoDaAllenare(sess.p.id, arg.id, tipi);
  // Tutti i tipi a turno, in ordine sempre diverso e mai due uguali di fila
  let giro = sess.giri[arg.id] || [];
  if (!giro.length) { do giro = mescola(tipi); while (giro[giro.length - 1] === sess.tipo); }
  const tipo = giro.pop();
  sess.giri[arg.id] = giro;
  return tipo;
}
function prossimo(stesso) {
  if (stesso && sess.tempo) { fermaTempo(); sess.tempo.ms += PENALITA; }
  const arg = stesso ? sess.arg : prossimoArgomento();
  const tipo = stesso ? sess.tipo : prossimoTipo(arg), peso = bisogno(sess.p.id, arg.id);
  let es;
  // Evita di riproporre subito lo stesso esercizio (con un limite, per non bloccarsi mai).
  const firma = (x) => JSON.stringify([x.domanda, x.risposta]);
  for (let i = 0; i < 20; i++) { es = arg.modulo.tipi[tipo](peso); if (!sess.es || firma(es) !== firma(sess.es)) break; }
  Object.assign(sess, { arg, tipo, es, scritto: "", stato: "attesa", tentativi: 0, sbagliate: [] });
  document.body.dataset.materia = arg.materia.id;
  $("#consegna").textContent = (sess.misto ? arg.nome + " · " : "") + (es.consegna || arg.modulo.consegna);
  $("#premio").innerHTML = "";
  esito("", es.risposta.modo === "scelta" ? "Scegli una risposta." : "Scrivi il risultato e premi Verifica.");
  if (sess.tempo) sess.tempo.da = Date.now();
  disegnaTasti(); disegna(); disegnaObiettivo();
}

function disegnaTasti() {
  const r = sess.es.risposta;
  if (r.modo === "scelta") {
    $("#tasti").innerHTML = `<div class="opzioni">${r.opzioni.map((o, i) => `<button class="opzione" type="button" data-op="${i}">${testo(o)}</button>`).join("")}</div>`;
    return;
  }
  const speciale = r.modo === "frazione" ? ["/", "a/b", "Linea di frazione"] : r.intero ? null : r.segno ? ["segno", "+ / " + MENO, "Cambia segno"] : [",", ",", "Virgola"];
  const t = (k, l, cls = "", aria = "") => `<button class="tasto ${cls}" type="button" data-k="${k}"${aria ? ` aria-label="${aria}"` : ""}>${l}</button>`;
  $("#tasti").innerHTML = `<div class="tastiera">${[7, 8, 9, 4, 5, 6, 1, 2, 3].map((n) => t(n, n)).join("")}${speciale ? t(speciale[0], speciale[1], "segno", speciale[2]) : ""}${t(0, 0, speciale ? "" : "largo")}${t("canc", "⌫", "segno", "Cancella")}${t("verifica", "Verifica", "verifica")}</div>`;
}

function disegna() {
  const { es, scritto, stato } = sess, r = es.risposta, finito = stato === "fatto";
  const cls = finito ? "ok" : stato === "sbagliato" ? "ko" : "";
  if (r.modo === "scelta") {
    $("#expr").className = "expr scelta";
    $("#expr").innerHTML = `${es.figura || ""}<span>${testo(es.domanda)}</span>`;
    app.querySelectorAll("[data-op]").forEach((b) => {
      const o = r.opzioni[b.dataset.op], sba = sess.sbagliate.includes(o);
      b.disabled = finito || sba;
      b.classList.toggle("ko", sba); b.classList.toggle("ok", finito && o === r.giusta);
    });
  } else {
    const mostrato = scritto.includes("/") ? testo("{" + scritto + "}") : esc(scritto.replace("-", MENO));
    const casella = `<span class="casella ${cls}${scritto ? "" : " vuota"}">${mostrato}</span>`;
    const unita = es.unita ? ` <span class="unita">${esc(es.unita)}</span>` : "";
    $("#expr").className = "expr" + (es.lunga ? " lunga" : "") + (es.figura ? " con-figura" : "");
    const [prima, dopo] = es.domanda.split("▢");
    $("#expr").innerHTML = dopo !== undefined ? `<span>${testo(prima)}</span>${casella}<span>${testo(dopo)}</span>` : es.lunga
      ? `${es.figura || ""}<span class="quesito">${testo(es.domanda)}</span><span class="casella-riga">${casella}${unita}</span>`
      : `<span>${testo(es.domanda)}</span><span class="casella-riga">${casella}${unita}</span>`;
    app.querySelectorAll("[data-k]").forEach((b) => { b.disabled = finito; });
  }
  $("#soluzione").hidden = finito || !sess.tentativi;
  const avanti = $("#avanti");
  avanti.textContent = finito ? (sess.finale ? "Vedi il risultato" : "Prossimo esercizio") : (r.modo === "scelta" ? "Cambia domanda" : "Cambia numeri") + (sess.tempo ? ` (+${PENALITA / 1000} s)` : "");
  avanti.hidden = !finito && sess.tentativi > 0;
  avanti.classList.toggle("verde", finito);
}

function esito(tipo, frase, nota) {
  $("#faccia").innerHTML = personaggio(aspetto(sess.p).avatar, tipo === "ok" ? "felice" : tipo === "ko" ? "pensa" : "calmo");
  $("#esito").className = "esito " + tipo;
  $("#esito").innerHTML = `<div>${tipo === "ok" ? "✓ " : tipo === "ko" ? "✗ " : ""}${testo(frase)}</div>${nota ? `<div class="nota">${testo(nota)}</div>` : ""}`;
}

function barra(n, ok, tot) {
  const vis = Math.min(n, tot), verdi = Math.min(ok, vis);
  return `<div class="barra" aria-hidden="true">${Array.from({ length: tot }, (_, i) => `<i class="${i < verdi ? "ok" : i < vis ? "ko" : ""}"></i>`).join("")}</div>`;
}
function errori(b, tot) {
  const n = tot - giuste(tot) - (b.svolti - b.giusti);
  return n === 0 ? "Non puoi più sbagliare" : `Puoi sbagliare ancora ${n === 1 ? "1 volta" : n + " volte"}`;
}
function disegnaObiettivo() {
  const el = $("#obiettivo");
  if (sess.misto) {
    el.innerHTML = `<div class="misti">${sess.argomenti.map((a) => {
      const st = stato(sess.p, a), b = blocco(sess.p.id, a.id, true), tot = quanti(a, true);
      return `<div class="pila" style="gap:6px"><div class="obiettivo-su"><span>${esc(a.nome)}</span><span class="piccolo">${st.fattoOggi ? "Fatto" : `${b.svolti} / ${tot}`}</span></div>${st.fattoOggi ? barra(tot, tot, tot) : barra(b.svolti, b.giusti, tot)}</div>`;
    }).join("")}</div>`;
    return;
  }
  const a = sess.argomenti[0], st = stato(sess.p, a), inSerie = profilo(sess.p.id).attivi.lista.includes(a.id);
  const f = sess.finale, tot = quanti(a), b = f ? { svolti: f.svolti, giusti: f.giusti, pagati: 0 } : blocco(sess.p.id, a.id);
  sess.sbagliato = b.giusti < b.svolti;
  const nota = !inSerie ? "Allenamento libero" : `Serie: ${giorni(st.serie)}${st.fattoOggi ? ", oggi fatto" : ""}`;
  const moneta = b.pagati < REGOLE.paghe ? MONETA : "", rec = recordDi(sess.p.id, a.id, tot);
  el.innerHTML = `<div class="obiettivo-su"><b>Blocco ${b.svolti} / ${tot} ${moneta}</b><div class="tempi"><span class="crono">${OROLOGIO.replace("Record", "Tempo")}<span id="tempo"></span></span><span class="record">Record <b>${rec ? durata(rec.ms) : "–"}</b></span></div></div>${barra(b.svolti, b.giusti, tot)}
    <p class="piccolo tenue fila">${f ? "Blocco finito" : errori(b, tot)}${moneta ? "" : ", ma per oggi hai preso tutte le monete di questo argomento"}.<span class="spinge">${nota}</span></p>`;
  disegnaTempo();
}

function segna(giusto) {
  if (++sess.tentativi > 1) return;
  const { p, arg, tipo, misto } = sess, tot = quanti(arg, misto), prima = stato(p, arg), t = sess.tempo;
  fermaTempo();
  const e = registra(p.id, arg.id, sess.es.voce || tipo, giusto, { misto, esercizi: tot, tempo: t?.valido ? t.ms : null });
  const dopo = stato(p, arg), avanza = dopo.fattoOggi && !prima.fattoOggi;
  if (t) {
    t.svolti++;
    // se nel frattempo è passata la mezzanotte il blocco è ripartito: il tempo non vale più
    if (!e.fine && t.svolti !== e.svolti) Object.assign(t, { svolti: e.svolti, valido: false });
    tempi((x) => { if (e.fine) delete x[p.id + ":" + arg.id]; else if (t.valido) x[p.id + ":" + arg.id] = { data: oggi(), svolti: t.svolti, ms: t.ms }; });
  }
  sess.incasso += e.presi;
  const medaglia = avanza ? LIVELLI.find((l) => l.giorni === dopo.serie) : null;
  if (medaglia) (sess.medaglie ||= []).push(medaglia);
  // Il blocco è finito (nel misto: tutte le serie sono fatte): il risultato arriva in una finestra.
  const chiuso = misto ? avanza && sess.argomenti.every((a) => stato(p, a).fattoOggi) : !!e.fine;
  if (chiuso) sess.finale = { ...e, tot, ms: t?.valido ? t.ms : null, serie: avanza && !misto ? dopo.serie : 0, incasso: sess.incasso, medaglie: sess.medaglie || [] };
  disegnaObiettivo();
  if (!chiuso) mostraSaldo(p, e.presi > 0);
  if (!e.salvato) $("#premio").innerHTML = `<section class="scheda avviso">Il browser non permette di salvare: i progressi andranno persi alla chiusura.</section>`;
  else if (misto && !chiuso && (avanza || (e.fine === "fallito" && !prima.fattoOggi))) {
    $("#premio").innerHTML = `<section class="scheda premio ${avanza ? "" : "neutro"}"><div><h2>${avanza ? "Fatto" : "Troppi errori"}: ${esc(arg.nome)}</h2><p>${avanza ? `Serie a ${giorni(dopo.serie)}.` : "Questa parte riparte da zero. Ce la fai!"}</p></div>${e.presi > 0 ? `<span class="guadagno">+${e.presi} ${MONETA}</span>` : ""}</section>`;
  }
}

// ---------- fine del blocco ----------
const fermo = matchMedia("(prefers-reduced-motion: reduce)");
const pausa = (ms) => new Promise((ok) => setTimeout(ok, fermo.matches ? 0 : ms));
async function mostraFinale() {
  const mia = sess, f = mia?.finale;
  if (!f || mia.aperto) return;
  mia.aperto = true;
  const { p, misto } = mia, ok = misto || f.fine === "superato", tutte = !misto && f.giusti === f.tot, vince = f.record?.vecchio;
  const titolo = misto ? "Misto completato!" : !ok ? "Blocco non superato" : vince ? "Nuovo record!" : tutte ? "Perfetto!" : "Blocco superato!";
  const righe = [];
  if (!misto && f.ms && ok) righe.push(`${OROLOGIO.replace("Record", "Tempo")} <b>${durata(f.ms)}</b>${vince ? ` <s>${durata(vince)}</s>` : f.record ? " primo record!" : ""}`);
  if (f.serie) righe.push(`${FIAMMA} Serie a <b>${giorni(f.serie)}</b>`);
  for (const l of f.medaglie) righe.push(`${ICONE[l.id]} <b>${esc(l.nome)}</b>`);
  if (!ok) righe.push(`Per superarlo ne servono ${giuste(f.tot)} giusti su ${f.tot}.`);
  else if (!misto && !tutte) righe.push("Con tutte le risposte giuste vale anche il record.");
  const base = misto ? f.incasso : f.presi;
  const cassa = !ok ? "" : base ? `<div class="cassa"><span class="gruzzolo">${MONETA.replace('class="moneta"', 'class="moneta grande"')}</span><b class="somma" aria-label="${monete(base + f.doppio)}">+0</b>${f.doppio ? `<span class="due-x" aria-hidden="true">2×</span>` : ""}</div>`
    : `<p class="tenue">Le monete di oggi per questo argomento le hai già prese tutte.</p>`;
  const scelta = finestra(`<div class="centro finale ${ok ? "bene" : ""}"><h2 id="titolo-finestra">${titolo}</h2>
      <div class="cubo" ${tinta(aspetto(p).colore)}>${personaggio(aspetto(p).avatar, ok ? "felice" : "pensa")}</div>
      ${misto ? "" : `<p class="totale"><b>${f.giusti}</b> <span>giusti su ${f.svolti}</span></p>`}
      ${righe.length ? `<ul class="righe-finale">${righe.map((x) => `<li>${x}</li>`).join("")}</ul>` : ""}${cassa}</div>
    <div class="fila due"><button class="btn" type="button" data-chiudi="basta">Basta così</button><button class="btn verde" type="button" data-chiudi="ancora" autofocus>${ok ? "Ancora" : "Riprova"}</button></div>`);
  if (ok) coriandoli();
  if (ok && base) incassa(base, f.doppio);
  const v = await scelta;
  if (sess !== mia) return;
  mostraSaldo(p, ok && base > 0);
  if (v === "basta") { location.hash = mia.indietro; return; }
  Object.assign(mia, { finale: null, aperto: false, incasso: 0, medaglie: null, coda: [] });
  if (mia.tempo) mia.tempo = { ms: 0, svolti: 0, valido: true, da: null };
  prossimo();
}
// Le monete saltano nel conto una alla volta; con un record arriva il 2× e il conto raddoppia.
async function incassa(base, doppio) {
  const d = document.querySelector("dialog[open]"), somma = d.querySelector(".somma"), cassa = d.querySelector(".cassa");
  const conta = async (da, a) => {
    const passi = Math.min(a - da, 12);
    for (let i = 1; i <= passi; i++) {
      somma.textContent = "+" + Math.round(da + (a - da) * i / passi);
      if (!fermo.matches) {
        const m = document.createElement("span");
        m.className = "vola"; m.innerHTML = MONETA;
        m.style.setProperty("--x", (Math.random() * 260 - 130).toFixed(0) + "px"); m.style.setProperty("--y", (-90 - Math.random() * 70).toFixed(0) + "px");
        cassa.append(m); setTimeout(() => m.remove(), 700);
        somma.classList.remove("batte"); void somma.offsetWidth; somma.classList.add("batte");
      }
      await pausa(Math.max(60, 900 / passi));
    }
  };
  await pausa(450);
  await conta(0, base);
  if (!doppio || !d.open) return;
  await pausa(350);
  cassa.classList.add("raddoppia");
  coriandoli(true);
  await pausa(650);
  await conta(base, base + doppio);
}

function coriandoli(oro) {
  const d = document.createElement("div");
  d.className = "coriandoli"; d.setAttribute("aria-hidden", "true");
  const colori = ["#3EC6FF", "#FF7F9E", "#FFC93C", "#5BE08A", "#5B7CFF"];
  d.innerHTML = Array.from({ length: oro ? 26 : 60 }, (_, i) => `<i class="${oro ? "oro" : ""}" style="left:${(Math.random() * 100).toFixed(1)}%;${oro ? "" : `background:${colori[i % 5]};`}animation-delay:${(Math.random() * 0.7).toFixed(2)}s">${oro ? MONETA : ""}</i>`).join("");
  (document.querySelector("dialog[open]") || document.body).append(d); // dentro la finestra, altrimenti resterebbero dietro
  setTimeout(() => d.remove(), 3200);
}

function giudica(giusto) {
  segna(giusto);
  if (giusto) { sess.stato = "fatto"; esito("ok", sess.tentativi === 1 ? "Giusto!" : "Giusto, ce l'hai fatta!", sess.es.soluzione); }
  else { sess.stato = "sbagliato"; esito("ko", "Non è giusto. Riprova!", sess.es.aiuto); }
  disegna();
  finaleTraPoco();
}
// Il tempo di leggere la risposta, poi si apre il risultato
function finaleTraPoco() {
  const mia = sess;
  if (mia.finale && mia.stato === "fatto") setTimeout(() => { if (sess === mia) mostraFinale(); }, mia.tentativi === 1 ? 900 : 1800);
}

function verifica() {
  const r = sess.es.risposta, s = sess.scritto;
  if (r.modo === "frazione") {
    const m = /^(\d+)(?:\/(\d+))?$/.exec(s), n = m && +m[1], d = m && +(m[2] || 1);
    if (!m) return esito("", "Completa la frazione: numero, a/b, numero.");
    if (!d) return esito("", "Il denominatore non può essere zero.");
    if (n * r.d === r.n * d && d !== r.d) return esito("", "Il valore è giusto, ma si può ancora ridurre. Continua!");
    return giudica(n === r.n && d === r.d);
  }
  if (!/\d$/.test(s)) return esito("", "Prima scrivi un numero.");
  giudica(Math.abs(Number(s.replace(",", ".")) - r.valore) < 1e-6);
}

function mostraSoluzione() {
  const r = sess.es.risposta;
  if (r.modo === "numero") sess.scritto = String(r.valore).replace(".", ",");
  if (r.modo === "frazione") sess.scritto = r.d === 1 ? String(r.n) : r.n + "/" + r.d;
  sess.stato = "fatto";
  esito("", "Ecco la soluzione.", sess.es.soluzione);
  disegna();
}

function premi(k) {
  const r = sess.es.risposta;
  if (r.modo === "scelta" || sess.stato === "fatto") return;
  if (k === "verifica") return verifica();
  if (sess.stato === "sbagliato") { sess.stato = "attesa"; if (k !== "canc") sess.scritto = ""; }
  let s = sess.scritto;
  if (k === "canc") s = s.slice(0, -1);
  else if (k === "segno") { if (r.segno) s = s.startsWith("-") ? s.slice(1) : "-" + s; }
  else if (k === "-") { if (r.segno && !s.startsWith("-")) s = "-" + s; }
  else if (k === "+") { if (r.segno) s = s.replace("-", ""); }
  else if (k === ",") { if (r.modo === "numero" && !r.segno && !r.intero && /\d/.test(s) && !s.includes(",")) s += ","; }
  else if (k === "/") { if (r.modo === "frazione" && s && !s.includes("/")) s += "/"; }
  else if (/^\d$/.test(k) && s.length < 9) s = s === "0" || s === "-0" ? s.replace("0", k) : s + k;
  sess.scritto = s;
  disegna();
}

function scelta(i) {
  const r = sess.es.risposta, o = r.opzioni[i];
  if (sess.stato === "fatto" || o === undefined || sess.sbagliate.includes(o)) return;
  if (o !== r.giusta) sess.sbagliate.push(o);
  giudica(o === r.giusta);
}

const avantiTutta = () => (sess.finale ? mostraFinale() : prossimo(sess.stato !== "fatto"));

// ---------- eventi e navigazione ----------
app.addEventListener("mousedown", (e) => { if (e.target.closest("[data-k],[data-op],#avanti,#soluzione")) e.preventDefault(); });
app.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const p = PROFILI.find((x) => x.id === rotta()[0]);
  if (b.id === "info") apriRegole();
  else if (b.dataset.salva) salvaSerie(p, b.dataset.salva);
  else if (b.dataset.chi) chiE(p, b.dataset.chi);
  else if (b.dataset.avatar) scegliAvatar(p, b.dataset.avatar);
  else if (b.dataset.colore) { cambiaAspetto(p.id, { colore: b.dataset.colore }); vistaLook(p); app.querySelector(`[data-colore="${b.dataset.colore}"]`).focus({ preventScroll: true }); }
  else if (b.id === "collega") collega();
  else if (b.dataset.promemoria) cambiaPromemoria(p, b);
  else if (b.dataset.togli) togliSerie(p, b.dataset.togli);
  else if (b.dataset.aggiungi) scegliSerie(p);
  else if (b.dataset.k) premi(b.dataset.k);
  else if (b.dataset.op) scelta(+b.dataset.op);
  else if (b.id === "avanti") avantiTutta();
  else if (b.id === "soluzione") mostraSoluzione();
});
document.addEventListener("keydown", (e) => {
  if (!sess || document.querySelector("dialog[open]") || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key;
  if (k === "Enter") {
    if (e.target.closest("button, a")) return;
    e.preventDefault();
    if (sess.stato === "fatto") avantiTutta(); else premi("verifica");
  } else if (sess.es.risposta.modo === "scelta") {
    if (/^[1-4]$/.test(k)) scelta(+k - 1);
  } else if (/^[\d+\-/,.]$/.test(k)) { e.preventDefault(); premi(k === "." ? "," : k); }
  else if (k === "Backspace") { e.preventDefault(); premi("canc"); }
});

let daRicaricare = false; // c'è una versione nuova, pronta
const rotta = () => location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
function vai() {
  if (daRicaricare) return location.reload();
  const [idP, idM, idA] = rotta();
  sess = null; giornoMostrato = oggi();
  document.querySelector("dialog[open]")?.close();
  document.querySelectorAll(".coriandoli").forEach((c) => c.remove());
  const p = PROFILI.find((x) => x.id === idP), m = p?.materie.find((x) => x.id === idM), a = m && argomentiDi(m).find((x) => x.id === idA);
  document.body.dataset.materia = m?.id || "";
  mostraSaldo(p);
  if (!p) return vistaChi();
  if (idM === LOOK) return vistaLook(p);
  if (idM === MISTO) {
    const scelti = attiviDi(p);
    return scelti.length > 1 ? vistaEsercizio(p, scelti, true, ["#/" + p.id, "Home"]) : vistaHome(p);
  }
  if (a) return vistaEsercizio(p, [{ ...a, materia: m }], false, [`#/${p.id}/${m.id}`, m.nome]);
  if (m) return vistaMateria(p, m);
  vistaHome(p);
  apriRegali(p);
}
window.addEventListener("hashchange", () => { vai(); window.scrollTo(0, 0); $("h1")?.focus({ preventScroll: true }); });
// Se l'app resta aperta oltre la mezzanotte, aggiorna i conteggi.
document.addEventListener("visibilitychange", () => {
  if (document.hidden || giornoMostrato === oggi()) return;
  if (sess) { giornoMostrato = oggi(); disegnaObiettivo(); mostraSaldo(sess.p); } else vai();
});
vai();
// Quando arrivano progressi da un altro dispositivo, aggiorna la pagina senza disturbare chi sta giocando.
Sync.avvia(() => {
  if (sess) mostraSaldo(sess.p); else if (!document.querySelector("dialog[open]")) { const y = window.scrollY; vai(); window.scrollTo(0, y); }
});
if ("serviceWorker" in navigator) {
  const sw = navigator.serviceWorker, aggiornamento = !!sw.controller;
  sw.addEventListener("controllerchange", () => {
    if (!aggiornamento) return; // prima installazione: è già la versione giusta
    if (sess) daRicaricare = true; else location.reload(); // mai a metà di un esercizio
  });
  sw.register("sw.js", { updateViaCache: "none" }).then((reg) => {
    // Su iPad l'app resta aperta per giorni: cerca aggiornamenti ogni volta che torna in primo piano.
    document.addEventListener("visibilitychange", () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
}
navigator.storage?.persist?.().catch(() => {});
