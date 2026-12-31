# Eureka

App di esercizi quotidiani. È un sito statico: si pubblica caricando tutti i file nella cartella principale del repository.

- `catalogo.js`: profili, materie, categorie e argomenti. Un nuovo argomento è un file come `mate-relativi.js` più una riga qui (e il nome del file in `sw.js`, per l'uso offline).
- `figure.js`: i disegni della geometria.
- `progressi.js`: regole di serie e monete, e salvataggio.
- `app.js`, `stile.css`: schermate.
- `sync.js`: collegamento tra i dispositivi e promemoria. `cloudflare-worker.js` è la parte server, da incollare in Cloudflare.
- **A ogni pubblicazione** aumentare `VERSIONE` in `sw.js` e in `app.js`: è il segnale che fa aggiornare i dispositivi.
- `test.mjs`: controlli automatici, si lanciano con `node test.mjs`.

Il repository è pubblico: niente cognomi, scuola, voti o foto dei test.

- `storici.js`: i 25 personaggi, cinque per livello di rarità, con prezzo, battuta e disegno.
- `personaggi.js`: visi, reazioni, livelli e colori.

Font Lexend e Lilita One, licenza SIL Open Font License 1.1.
