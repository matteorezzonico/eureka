import { PROFILI, argomentiDi } from "./catalogo.js";
import { personaggio, AVATAR, COLORI, RARITA } from "./personaggi.js";
import { REGOLE, LIVELLI, oggi, valido, livello, profilo, registra, cambiaAttivo, tipoDaAllenare, bisogno,
  saldo, statoDi, blocco, giuste, compraAvatar, compraGiorni, possiede, cambiaAspetto, premioPossibile,
  donatore, regala, regaliNuovi, segnaVisto } from "./progressi.js";
import { esc, testo, mescola, MENO } from "./utili.js";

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
const MONETA = `<svg class="moneta" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#C98B00"/><circle cx="12" cy="11" r="10" fill="#FFC93C"/><circle cx="12" cy="11" r="7" fill="none" stroke="#C98B00" stroke-width="1.6"/><path d="M9.5 14.5v-7h3.2a2.3 2.3 0 0 1 0 4.6H9.5" fill="none" stroke="#C98B00" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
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
function scheda(p, a, conPulsante) {
  const attivi = profilo(p.id).attivi.lista, attivo = attivi.includes(a.id), st = stato(p, a);
  const pieno = !attivo && attivi.length >= REGOLE.maxAttivi;
  const prese = LIVELLI.filter((l) => st.migliore >= l.giorni), inc = incentivo(p, [a.id]);
  return `<article class="scheda arg" data-materia="${a.materia.id}"><div class="arg-su"><div class="icona">${a.icona}</div><div><h3>${esc(a.nome)}</h3><p class="piccolo tenue">${esc(a.nota)}</p><p class="piccolo tenue">${quanti(a)} esercizi</p></div></div>
    ${attivo && st.offerta ? `<button class="btn salva" type="button" data-salva="${a.id}">Salva la serie da ${giorni(st.offerta.serie)} ${MONETA}${st.offerta.costo}</button>` : ""}
    ${attivo ? serie(st) : prese.length ? `<div class="fila libero" role="img" aria-label="Medaglie conquistate">${prese.map((l) => `<span style="width:32px">${ICONE[l.id]}</span>`).join("")}</div>` : ""}
    <div class="fila"><a class="btn primario" href="#/${p.id}/${a.materia.id}/${a.id}" aria-label="Gioca: ${esc(a.nome)}${inc.voce}">Gioca ${inc.html}</a>
    ${conPulsante ? `<button class="btn" type="button" data-attiva="${a.id}" ${pieno ? "disabled" : ""} aria-label="${attivo ? "Togli la serie" : "Avvia una serie"}: ${esc(a.nome)}">${attivo ? "Togli serie" : "Avvia serie"}</button>` : ""}</div></article>`;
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
const PACCO = `<svg class="pacco" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11h18v11H3z" fill="#FF6F91"/><path d="M2 7h20v5H2z" fill="#FF8FAA"/><path d="M10 7h4v15h-4z" fill="#FFD84D"/><path d="M12 7C6 7 5 1 8.5 1.500 11 2 12 7 12 7zM12 7c6 0 7-6 3.5-5.5C13 2 12 7 12 7z" fill="none" stroke="#FFD84D" stroke-width="2" stroke-linejoin="round"/></svg>`;
const parla = (p, a) => `<div class="fumetto sopra"><p>${esc(a.dice)}</p></div><div class="cubo ${a.rarita}" ${tinta(aspetto(p).colore)}>${personaggio(a.id, "felice")}${targa(a)}</div>`;
// I pulsanti "Regala a…", solo se l'altro non ha già il personaggio e le monete bastano
const doni = (p, a) => Object.fromEntries(PROFILI.filter((x) => x.id !== p.id && !possiede(x.id, a) && saldo(p.id) >= a.prezzo)
  .map((x) => ["dono:" + x.id, `${PACCO} Regala a ${esc(x.nome)} ${MONETA}${a.prezzo}`]));
async function faiRegalo(p, idAltro, a) {
  const altro = PROFILI.find((x) => x.id === idAltro), n = saldo(p.id);
  const figura = `<div class="cubo ${a.rarita}" ${tinta(aspetto(altro).colore)}>${personaggio(a.id, "felice")}${targa(a)}</div>`;
  if (!await conferma(`Regali ${a.nome} a ${altro.nome}?`, `${figura}<p>Spendi ${monete(a.prezzo)} e te ne restano ${n - a.prezzo}. Il regalo non si può riprendere.</p>`, `Regala ${PACCO}`)) return;
  if (!regala(p.id, altro.id, a)) return;
  vistaLook(p); mostraSaldo(p, true); coriandoli();
  conferma("Regalo pronto!", `${figura}<p>${esc(altro.nome)} lo troverà appena entra nel suo profilo.</p>`);
}
async function apriRegali(p) {
  for (const { avatar: a, da } of regaliNuovi(p.id)) {
    segnaVisto(p.id, a);
    const chi = PROFILI.find((x) => x.id === da);
    coriandoli();
    if (await conferma(`${chi ? chi.nome : "Qualcuno"} ti ha fatto un regalo!`, `${parla(p, a)}<p><b>${esc(a.nome)}</b> adesso è tuo.</p>`, "Usalo subito", { no: "Grazie!" })) {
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
    <nav class="persone">${PROFILI.map((p) => { const l = aspetto(p); return `<a class="persona" data-id="${p.id}" ${tinta(l.colore)} href="#/${p.id}">${personaggio(l.avatar)}<b>${esc(p.nome)}</b></a>`; }).join("")}</nav></div>`;
}

const SEGNI = { mate: ["+", "%", "="], ita: ["è", "«»", "?"] };
function vistaHome(p) {
  const scelti = attiviDi(p), daFare = scelti.filter((a) => !stato(p, a).fattoOggi).length;
  const haEsercizi = tuttiDi(p).length > 0, look = aspetto(p);
  const frase = !haEsercizi ? "I tuoi esercizi arrivano presto." : !scelti.length ? "Scegli una materia e avvia la tua prima serie."
    : daFare ? `Oggi ${daFare === 1 ? "ti manca 1 serie" : `ti mancano ${daFare} serie`}.` : "Tutte le serie di oggi sono fatte!";
  const materie = p.materie.map((m) => {
    const n = argomentiDi(m).length;
    return `<a class="materia" data-materia="${m.id}" data-id="${m.id}" href="#/${p.id}/${m.id}"><div class="segni" aria-hidden="true">${(SEGNI[m.id] || []).map((s) => `<span>${s}</span>`).join("")}</div>
      <h2>${esc(m.nome)}</h2><p>${n ? n + (n === 1 ? " argomento" : " argomenti") : "In arrivo"}</p></a>`;
  }).join("");
  const slot = Array.from({ length: REGOLE.maxAttivi - scelti.length }, () => `<div class="scheda vuoto"><h3>Posto libero</h3><p class="piccolo tenue">Avvia una serie da una materia</p></div>`).join("");
  const incMisto = scelti.length > 1 ? incentivo(p, scelti.filter((a) => !stato(p, a).fattoOggi).map((a) => a.id), true) : null;
  app.innerHTML = `<header class="fila barra-su"><a class="btn" href="#/">Cambia giocatore</a></header>
    <section class="eroe"><a class="cubo" ${tinta(look.colore)} href="#/${p.id}/${LOOK}" aria-label="Cambia avatar e colore">${personaggio(look.avatar, haEsercizi && scelti.length && !daFare ? "felice" : "calmo")}<span>Cambia look</span></a><div class="fumetto"><h1 tabindex="-1">Ciao ${esc(p.nome)}!</h1><p>${frase}</p></div></section>
    <nav class="materie" aria-label="Materie">${materie}</nav>` + (haEsercizi ? `<div class="fila"><h2>Le tue serie</h2><div class="spinge">${INFO}</div></div>
    <section class="griglia">${scelti.map((a) => scheda(p, a, false)).join("")}${slot}</section>` + (scelti.length > 1
      ? `<section class="scheda misto"><div><h2>Allenamento misto</h2><p class="tenue">Mezzo blocco per ogni argomento: tutte le serie avanzano insieme.</p></div><a class="btn verde" href="#/${p.id}/${MISTO}" aria-label="Gioca il misto${incMisto.voce}">Gioca il misto ${incMisto.html}</a></section>` : "") : "");
}

function vistaMateria(p, m) {
  const n = profilo(p.id).attivi.lista.length;
  app.innerHTML = testata(m.nome, ["#/" + p.id, "Home"], m.categorie.length ? `<span class="piccolo tenue">Serie ${n} / ${REGOLE.maxAttivi}</span>${INFO}` : "") + (m.categorie.length
    ? m.categorie.map((c) => `<section class="categoria"><h2>${esc(c.nome)}</h2><div class="griglia">${c.argomenti.map((a) => scheda(p, { ...a, materia: m }, true)).join("")}</div></section>`).join("")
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
  sess = { p, argomenti, misto, coda: [], giri: {}, es: null };
  app.innerHTML = testata(misto ? "Allenamento misto" : argomenti[0].nome, indietro) +
    `<section class="scheda obiettivo pila" id="obiettivo"></section><div id="premio" aria-live="polite"></div>
     <main class="lavoro"><section class="scheda foglio-es">
       <p class="tenue" id="consegna"></p><div class="expr" id="expr"></div>
       <div class="reazione"><div id="faccia"></div><div class="esito" id="esito" aria-live="polite"></div></div>
       <div class="azioni"><button class="btn" id="soluzione" type="button">Mostra la soluzione</button><button class="btn" id="avanti" type="button"></button></div>
     </section><section class="scheda" id="tasti"></section></main>`;
  prossimo();
}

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
  avanti.textContent = finito ? "Prossimo esercizio" : "Cambia numeri";
  if (!finito && r.modo === "scelta") avanti.textContent = "Cambia domanda";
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
  const b = blocco(sess.p.id, a.id), tot = quanti(a);
  const nota = !inSerie ? "Allenamento libero" : `Serie: ${giorni(st.serie)}${st.fattoOggi ? ", oggi fatto" : ""}`;
  const moneta = b.pagati < REGOLE.paghe ? MONETA : "";
  el.innerHTML = `<div class="obiettivo-su"><b>Blocco ${b.svolti} / ${tot} ${moneta}</b><span class="tenue">${nota}</span></div>${barra(b.svolti, b.giusti, tot)}
    <p class="piccolo tenue">${errori(b, tot)}.${moneta ? "" : " Per oggi hai preso tutte le monete dei blocchi di questo argomento."}</p>`;
}

function segna(giusto) {
  if (++sess.tentativi > 1) return;
  const { p, arg, tipo, misto } = sess, prima = stato(p, arg), avevo = saldo(p.id);
  const { salvato, fine } = registra(p.id, arg.id, sess.es.voce || tipo, giusto, { misto, esercizi: quanti(arg, misto) });
  const dopo = stato(p, arg), presi = saldo(p.id) - avevo;
  disegnaObiettivo();
  mostraSaldo(p, presi > 0);
  if (!salvato) { $("#premio").innerHTML = `<section class="scheda avviso">Il browser non permette di salvare: i progressi andranno persi alla chiusura.</section>`; return; }
  const guadagno = presi > 0 ? `<span class="guadagno">+${presi} ${MONETA}</span>` : "";
  const premio = (cls, icona, titolo, frase) => { $("#premio").innerHTML = `<section class="scheda premio ${cls}">${icona ? `<div class="bollo">${icona}</div>` : ""}<div><h2>${esc(titolo)}</h2><p>${esc(frase)}</p></div>${guadagno}</section>`; };
  if (dopo.fattoOggi && !prima.fattoOggi) {
    const liv = LIVELLI.find((l) => l.giorni === dopo.serie);
    coriandoli();
    if (liv) premio(liv.id, ICONE[liv.id], liv.nome + "!", `${giorni(dopo.serie)} di fila con ${arg.nome}.`);
    else premio("", "", "Giornata completata!", `${arg.nome}: serie a ${giorni(dopo.serie)}.`);
  } else if (fine === "superato" && !misto) premio("", "", "Blocco superato!", arg.nome);
  else if (fine === "fallito" && !(misto && prima.fattoOggi)) premio("neutro", "", "Troppi errori", `${misto ? arg.nome + ": il" : "Il"} blocco riparte da zero. Ce la fai!`);
}

function coriandoli() {
  const d = document.createElement("div");
  d.className = "coriandoli";
  const colori = ["#3EC6FF", "#FF7F9E", "#FFC93C", "#5BE08A", "#5B7CFF"];
  d.innerHTML = Array.from({ length: 40 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${colori[i % 5]};animation-delay:${Math.random() * 0.6}s"></i>`).join("");
  document.body.append(d);
  setTimeout(() => d.remove(), 3200);
}

function giudica(giusto) {
  segna(giusto);
  if (giusto) { sess.stato = "fatto"; esito("ok", sess.tentativi === 1 ? "Giusto!" : "Giusto, ce l'hai fatta!", sess.es.soluzione); }
  else { sess.stato = "sbagliato"; esito("ko", "Non è giusto. Riprova!", sess.es.aiuto); }
  disegna();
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
  else if (b.dataset.attiva) { cambiaAttivo(rotta()[0], b.dataset.attiva); vai(); app.querySelector(`[data-attiva="${b.dataset.attiva}"]`)?.focus({ preventScroll: true }); }
  else if (b.dataset.k) premi(b.dataset.k);
  else if (b.dataset.op) scelta(+b.dataset.op);
  else if (b.id === "avanti") prossimo(sess.stato !== "fatto");
  else if (b.id === "soluzione") mostraSoluzione();
});
document.addEventListener("keydown", (e) => {
  if (!sess || document.querySelector("dialog[open]") || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key;
  if (k === "Enter") {
    if (e.target.closest("button, a")) return;
    e.preventDefault();
    if (sess.stato === "fatto") prossimo(); else premi("verifica");
  } else if (sess.es.risposta.modo === "scelta") {
    if (/^[1-4]$/.test(k)) scelta(+k - 1);
  } else if (/^[\d+\-/,.]$/.test(k)) { e.preventDefault(); premi(k === "." ? "," : k); }
  else if (k === "Backspace") { e.preventDefault(); premi("canc"); }
});

const rotta = () => location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
function vai() {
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
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
navigator.storage?.persist?.().catch(() => {});
