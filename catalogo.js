// Chi usa l'app, le materie, le categorie e gli argomenti.
// Per aggiungere un argomento: importa il suo file e aggiungi una riga nella categoria giusta.
// "blocco" è il numero di esercizi per blocco, se diverso da 10.
// L'id non va più cambiato dopo la pubblicazione: è legato ai progressi salvati.
import relativi from "./mate-relativi.js";
import frazioni from "./mate-frazioni.js";
import testo from "./mate-testo.js";
import cerchio from "./mate-cerchio.js";
import caselline from "./mate-caselline.js";
import relativi2 from "./mate-relativi2.js";
import poligoni from "./mate-poligoni.js";
import aree from "./mate-aree.js";
import equivalenze from "./mate-equivalenze.js";
import verbi from "./ita-verbi.js";

const CERCHIO = `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="15" fill="none" stroke="currentColor" stroke-width="5"/><path d="M20 20l10-10" stroke="currentColor" stroke-width="4"/><circle cx="20" cy="20" r="3.5" fill="currentColor"/></svg>`;

const ESAGONO = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M11 5h18l9 15-9 15H11L2 20z" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/></svg>`;
const TRIANGOLO = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 5l17 29H3z" fill="currentColor" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/></svg>`;
// Uguale per tutti e due
const CASELLINE = { id: "caselline", nome: "Caselline", nota: "6 × 7, 6 × ? = 42, 42 : ? = 6", icona: "×", blocco: 20, modulo: caselline };

export const PROFILI = [
  {
    id: "nicco", nome: "Nicco", avatar: "turing", colore: "azzurro",
    materie: [
      { id: "mate", nome: "Matematica", categorie: [
        { nome: "Numeri", argomenti: [
          { id: "frazioni", nome: "Frazioni e decimali", nota: "12/20 = 3/5 = 0,6", icona: "½", modulo: frazioni },
          { id: "relativi", nome: "Numeri negativi: + e −", nota: "(−4) + (+9)", icona: "±", modulo: relativi },
          { id: "relativi2", nome: "Numeri negativi: × e :", nota: "(−6) · (+3)", icona: "−×", modulo: relativi2 },
          { id: "testo", nome: "Dal testo al calcolo", nota: "Il doppio di (−3) più 5", icona: "Aa", modulo: testo },
        ] },
        { nome: "Geometria", argomenti: [
          { id: "poligoni", nome: "Poligoni", nota: "Perimetro, angoli e nomi", icona: ESAGONO, modulo: poligoni },
          { id: "aree", nome: "Aree dei poligoni", nota: "Triangolo, rombo, trapezio…", icona: TRIANGOLO, modulo: aree },
          { id: "cerchio", nome: "Cerchio", nota: "Circonferenza e figure composte", icona: CERCHIO, modulo: cerchio },
        ] },
        { nome: "Dagli scorsi anni", argomenti: [
          CASELLINE,
          { id: "equivalenze", nome: "Equivalenze", nota: "3,5 m = 350 cm", icona: "cm", modulo: equivalenze },
        ] },
      ] },
      { id: "ita", nome: "Italiano", categorie: [
        { nome: "Grammatica", argomenti: [
          { id: "verbi", nome: "Verbi: l'indicativo", nota: "io avevo letto", icona: "io", modulo: verbi },
        ] },
      ] },
    ],
  },
  {
    id: "neri", nome: "Neri", avatar: "volta", colore: "arancio",
    materie: [
      { id: "mate", nome: "Matematica", categorie: [
        { nome: "Numeri", argomenti: [CASELLINE] },
      ] },
      { id: "ita", nome: "Italiano", categorie: [] },
    ],
  },
];
export const argomentiDi = (m) => m.categorie.flatMap((c) => c.argomenti);
