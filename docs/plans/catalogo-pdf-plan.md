# Catalogo PDF stampabile — piano di lavoro

> **Per gli agenti:** usare superpowers:subagent-driven-development o superpowers:executing-plans, un compito alla volta. I passi sono caselle `- [ ]`.

**Obiettivo:** un PDF stampabile dei libri in vendita, rigenerato a ogni pubblicazione, e un catalogo annuale (in vendita + venduti dell'anno) salvato in uno storico con una pagina sul sito.

**Architettura:** Eleventy genera pagine di stampa dedicate (stessi dati, caratteri e colori del sito, CSS per A4); uno script Node apre la pagina in Chrome headless (Puppeteer), la salva in PDF e con pdf-lib porta le pagine a un multiplo di 4. Il workflow di deploy crea il PDF corrente; un secondo workflow, il 31 dicembre o a mano, crea quello annuale, lo committa in `src/cataloghi/` e rilancia il deploy.

**Tecnologie:** Eleventy 3, Nunjucks, Node 20+ (`node:test`), Puppeteer, pdf-lib, qrcode, GitHub Actions.

**Design:** `docs/superpowers/specs/2026-12-19-catalogo-pdf-design.md` (leggerlo prima di iniziare).

## Vincoli generali

- Nessun server e nessun servizio esterno a pagamento: tutto gira nella build e su GitHub Actions.
- Nuove dipendenze ammesse, solo in `devDependencies`: `puppeteer`, `pdf-lib`, `qrcode`. Test con `node:test`, senza framework.
- Formato A4; copertina prima pagina, chiusura ultima; totale pagine multiplo di 4 (bianchi inseriti prima della chiusura).
- Ordine dei libri: alfabetico per `autore`, poi `titolo_breve`, `localeCompare` con locale `it` e `sensitivity: 'base'`.
- PDF corrente: solo libri con `pubblicato != false` e `stato == disponibile`; pubblicato in `/catalogo/catalogo.pdf`, mai committato.
- PDF annuale: sezioni "In vendita" e "Venduti nel <anno>"; i venduti senza prezzo e con la dicitura "Venduto"; un venduto entra se `data_vendita` cade nell'anno, anche se nascosto. Committato in `src/cataloghi/<anno>.pdf`, pubblicato in `/cataloghi/<anno>.pdf`.
- Data di vendita: `data_vendita` da Pages CMS; se manca, la data (ora italiana) del commit più recente che ha introdotto la riga `stato: venduto` nel file del libro.
- Tutte le scritte visibili vanno in `src/_data/testi.json` (nuova sezione `stampa`, chiavi nuove in `catalogo` e `meta`), poi `node scripts/genera-pages-yml.mjs` rigenera `.pages.yml`. `.pages.yml` non si modifica a mano.
- Pagine di stampa e pagina storico: invocare la skill `design-taste-frontend` prima di scrivere HTML/CSS; seguire il sistema già usato dal sito (`src/assets`, palette carta/inchiostro/rosso rubrica, Instrument Serif/Sans).
- L'email resta protetta nell'HTML (`{% email %}`): nel PDF compare per intero perché Chrome esegue `email.js` (scelta voluta: è un catalogo da spedire).
- Git: lavorare sul branch corrente `sito`, mai su `main`. Le verifiche nel browser si fanno con Chrome (Claude in Chrome).

## Punti da controllare in revisione

- `data_vendita` scritta da Pages CMS senza virgolette diventa un `Date` (UTC) nel front matter: `annoVendita` deve gestire sia `Date` sia stringa `AAAA-MM-GG` (test nel Compito 1).
- File di libri senza campo `stato`: valgono come `disponibile` (test nel Compito 1).
- Autori con apostrofi, accenti o minuscole ("d'Alembert", "Ériu"): ordinamento italiano, non per codice carattere (test nel Compito 1).
- Nessun libro in vendita: il PDF esce comunque, con copertina, la frase `testi.stampa.nessun_libro` e chiusura (verifica nel Compito 3).
- Rilancio del catalogo annuale per un anno già archiviato: non sovrascrive, salvo `sovrascrivi: true` (Compito 7).
- Libro segnato venduto il 1° gennaio alle 00:30 ora italiana (31 dicembre 23:30 UTC nel commit): conta per l'anno nuovo (test nel Compito 2).

## Compito 1: selezione e ordinamento dei libri

**File:**
- Crea: `scripts/catalogo/selezione.mjs`, `scripts/catalogo/selezione.test.mjs`
- Modifica: `package.json` (script `"test": "node --test scripts/"`)

**Interfacce prodotte** (gli argomenti sono elementi di collezione Eleventy, `{ data: {...} }`):
- `inVendita(libri) -> libri[]`
- `vendutiNellAnno(libri, anno: number, dataRiserva = (libro) => null) -> libri[]` (usa `data_vendita`; se non valida, `dataRiserva(libro)`, stringa `AAAA-MM-GG` o `null`)
- `vendutiSenzaData(libri, dataRiserva = (libro) => null) -> libri[]` (venduti senza `data_vendita` valida né data di riserva)
- `annoVendita(valore: Date | string | undefined) -> number | null`
- `ordineAlfabetico(libri) -> libri[]` (nuovo array, non modifica l'originale)
- `bianchePerMultiploDi4(pagine: number) -> number`

- [ ] Scrivere i test in `selezione.test.mjs`:

```js
const L = (data) => ({ data });
test('inVendita: disponibili e visibili; stato mancante vale disponibile', () => {
  const r = inVendita([L({ autore: 'A', stato: 'disponibile' }), L({ autore: 'B' }),
    L({ autore: 'C', stato: 'venduto' }), L({ autore: 'D', stato: 'disponibile', pubblicato: false })]);
  assert.deepEqual(r.map((l) => l.data.autore), ['A', 'B']);
});
test('annoVendita: Date UTC, stringa, valori non validi', () => {
  assert.equal(annoVendita(new Date('2026-01-01T00:00:00Z')), 2026);
  assert.equal(annoVendita('2025-12-31'), 2025);
  assert.equal(annoVendita(undefined), null);
  assert.equal(annoVendita(''), null);
  assert.equal(annoVendita('31/12/2025'), null);
});
test('vendutiNellAnno: anche nascosti, solo l\'anno chiesto', () => {
  const r = vendutiNellAnno([L({ autore: 'A', stato: 'venduto', data_vendita: '2026-03-14', pubblicato: false }),
    L({ autore: 'B', stato: 'venduto', data_vendita: '2025-06-01' }), L({ autore: 'C', stato: 'venduto' }),
    L({ autore: 'D', stato: 'disponibile', data_vendita: '2026-01-02' })], 2026);
  assert.deepEqual(r.map((l) => l.data.autore), ['A']);
});
test('vendutiNellAnno: data di riserva solo se manca data_vendita', () => {
  const riserva = (l) => ({ C: '2026-05-05', B: '2026-07-07' })[l.data.autore] ?? null;
  const r = vendutiNellAnno([L({ autore: 'B', stato: 'venduto', data_vendita: '2025-06-01' }),
    L({ autore: 'C', stato: 'venduto' }), L({ autore: 'E', stato: 'venduto' })], 2026, riserva);
  assert.deepEqual(r.map((l) => l.data.autore), ['C']);
});
test('vendutiSenzaData', () => {
  const libri = [L({ autore: 'A', stato: 'venduto' }), L({ autore: 'B', stato: 'venduto', data_vendita: '2026-03-14' }), L({ autore: 'C' })];
  assert.deepEqual(vendutiSenzaData(libri).map((l) => l.data.autore), ['A']);
  assert.deepEqual(vendutiSenzaData(libri, () => '2026-01-01'), []);
});
test('ordineAlfabetico: autore poi titolo breve, regole italiane', () => {
  const r = ordineAlfabetico([L({ autore: 'Mattioli', titolo_breve: 'Opera' }), L({ autore: "d'Alembert", titolo_breve: 'Essai' }),
    L({ autore: 'Ériu', titolo_breve: 'X' }), L({ autore: 'Mattioli', titolo_breve: 'Discorsi' }), L({ autore: 'Bembo', titolo_breve: 'Prose' })]);
  assert.deepEqual(r.map((l) => `${l.data.autore}|${l.data.titolo_breve}`),
    ['Bembo|Prose', "d'Alembert|Essai", 'Ériu|X', 'Mattioli|Discorsi', 'Mattioli|Opera']);
});
test('bianchePerMultiploDi4', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 8, 9].map(bianchePerMultiploDi4), [3, 2, 1, 0, 3, 0, 3]);
});
```

- [ ] Eseguire `npm test`: deve fallire (modulo mancante).
- [ ] Implementare le funzioni in `scripts/catalogo/selezione.mjs` (stringhe: valide solo se `/^\d{4}-\d{2}-\d{2}$/`; `Date`: `getUTCFullYear()`, `null` se non valida).
- [ ] Eseguire `npm test`: tutti i test passano.
- [ ] Commit: `Add book selection and ordering for the PDF catalogue`.

## Compito 2: dati, Pages CMS e collezioni

**File:**
- Modifica: `scripts/genera-pages-yml.mjs`, `.pages.yml` (rigenerato), `eleventy.config.mjs`, `README.md`
- Crea: `src/_data/stampa.js`, `scripts/catalogo/data-git.mjs`, `scripts/catalogo/data-git.test.mjs`

**Interfacce:**
- Consuma: `inVendita`, `vendutiNellAnno`, `vendutiSenzaData`, `ordineAlfabetico` (Compito 1).
- Produce: `dataCambioStato(file: string, cwd = process.cwd()) -> string | null` in `data-git.mjs`: data `AAAA-MM-GG` in ora italiana (`Europe/Rome`) del commit più recente il cui diff aggiunge una riga che corrisponde a `^stato:\s*['"]?venduto['"]?\s*$` (`git log -1 --format=%ct -G<regex> -- <file>`, via `execFileSync`); `null` se git manca, il file non è tracciato o non c'è un commit simile. È la `dataRiserva` passata alle funzioni del Compito 1.
- Produce: dato globale `stampa = { anno: number | null, oggi: string }` (`anno` da `process.env.CATALOGO_ANNO`, `oggi` = data della build in italiano, es. "19 dicembre 2026"); collezioni `libriInVendita` (alfabetica) e `vendutiAnno` (alfabetica, vuota se `stampa.anno` è `null`). Entrambe partono da tutti i file `src/libri/*.md`, compresi i nascosti.

- [ ] In `genera-pages-yml.mjs`, campi della collezione `libri`: aggiungere dopo `stato` il campo `data_vendita` (`type: date`, label "Data di vendita", descrizione "Da compilare quando segni il libro come venduto: decide in quale catalogo annuale compare."); per `pubblicato` label "Visibile sul sito" e descrizione "Spegnilo per nascondere il libro dal sito. Non cancellare mai un libro: nascosto resta nei cataloghi annuali.". Aggiungere `data_vendita` alla `view.fields`.
- [ ] Rilanciare `node scripts/genera-pages-yml.mjs` e controllare con `git diff .pages.yml` che cambino solo quei campi.
- [ ] Scrivere `data-git.test.mjs`: in un repository git temporaneo (`git init`, utente di prova) si committa `libro.md` con `stato: disponibile`, poi con `stato: venduto` e `GIT_COMMITTER_DATE=2025-12-31T23:30:00Z`, poi un'altra modifica che non tocca lo stato: `dataCambioStato('libro.md', dir)` vale `'2026-01-01'`. Un file mai venduto → `null`; un file non tracciato → `null`.
- [ ] Eseguire `npm test`: il nuovo test fallisce. Implementare `dataCambioStato`. Eseguire `npm test`: tutti passano.
- [ ] Aggiungere `src/_data/stampa.js` e le due collezioni in `eleventy.config.mjs`, passando `(l) => dataCambioStato(l.inputPath)` come data di riserva (chiamata solo per i venduti senza `data_vendita`). Se `stampa.anno` è impostato, stampare un `::warning::Libro venduto senza data di vendita: <file>` per ogni libro di `vendutiSenzaData`.
- [ ] Aggiornare `README.md`, sezioni "Aggiungere, modificare, togliere un libro" e "Segnare un libro come venduto": compilare la data di vendita (se manca vale il giorno in cui il libro è stato segnato venduto); nascondere invece di cancellare.
- [ ] Verifica: `npm run build` senza errori; `CATALOGO_ANNO=2026 npm run build` mostra gli avvisi attesi per i venduti senza data.
- [ ] Commit: `Add sale date and archive-aware collections for the catalogue`.

## Compito 3: pagine di stampa

**File:**
- Crea: `src/_includes/layouts/stampa.njk`, `src/_includes/partials/stampa-copertina.njk`, `src/_includes/partials/stampa-scheda.njk`, `src/_includes/partials/stampa-chiusura.njk`, `src/pagine/catalogo-stampa.njk`, `src/pagine/cataloghi-stampa.njk`, `src/css/stampa.css`
- Modifica: `src/_data/testi.json` (sezione `stampa`), `scripts/genera-pages-yml.mjs` (etichetta "Catalogo PDF" per `stampa`), `.pages.yml` (rigenerato), `eleventy.config.mjs` (shortcode `qr`), `package.json` (`qrcode`)

**Interfacce:**
- Consuma: `stampa`, `libriInVendita`, `vendutiAnno` (Compito 2); `sito.json`, `foto.home_hero`, `testi.condizioni`.
- Produce: pagina `/catalogo/stampa/` (sempre) e `/cataloghi/stampa/` (solo se `stampa.anno`, altrimenti `permalink: false`); entrambe `noindex`, senza menu, piè di pagina, animazioni né script del sito tranne `email.js`. Shortcode `{% qr url %}` che restituisce un SVG inline.

- [ ] Invocare la skill `design-taste-frontend` e definire l'impaginazione A4 (`@page { size: A4 }`, margini, interruzioni con `break-before`/`break-inside: avoid`).
- [ ] Copertina: logo, "Catalogo" (o "Catalogo <anno>"), "Aggiornato al <stampa.oggi>", foto `foto.home_hero`.
- [ ] Scheda (`stampa-scheda.njk`): numero progressivo, foto di copertina (`{% img %}` con `loading` "eager"), autore, titolo, note tipografiche, anno, descrizione (`| md`), prezzo (`| euro`) se presente e il libro non è venduto, altrimenti "Venduto" per i venduti.
- [ ] Chiusura: le voci di `testi.condizioni.pagamenti` e `testi.condizioni.spedizioni`, rimando alla pagina delle condizioni, telefono, `{% email %}`, P. IVA, `{% qr sito.url %}` con l'indirizzo scritto sotto.
- [ ] Annuale: sezioni "In vendita" e "Venduti nel <anno>", ciascuna con titolo a inizio pagina; numerazione continua.
- [ ] Testi nuovi in `testi.stampa` (titolo, titolo annuale con `{anno}`, aggiornato al, sezioni, venduto, `nessun_libro`, testi della chiusura); rigenerare `.pages.yml`.
- [ ] Verifica: `npm start`, aprire `/catalogo/stampa/` in Chrome e controllare l'anteprima di stampa (A4, copertina sola in prima pagina, schede non spezzate, chiusura in fondo); con `CATALOGO_ANNO=2026` controllare `/cataloghi/stampa/`; spostando temporaneamente tutti i libri a `venduto` (senza committare) controllare la frase `nessun_libro`.
- [ ] Commit: `Add print pages for the PDF catalogue`.

## Compito 4: generazione del PDF

**File:**
- Crea: `scripts/catalogo/genera-pdf.mjs`, `scripts/catalogo/bianche.mjs`, `scripts/catalogo/bianche.test.mjs`
- Modifica: `package.json` (`puppeteer`, `pdf-lib`; script `"catalogo": "node scripts/catalogo/genera-pdf.mjs --pagina catalogo/stampa/ --uscita _site/catalogo/catalogo.pdf"`)

**Interfacce:**
- Consuma: `bianchePerMultiploDi4` (Compito 1); le pagine del Compito 3 dentro `_site`.
- Produce: `aggiungiBianche(pdf: Uint8Array) -> Promise<Uint8Array>` in `bianche.mjs`; CLI `genera-pdf.mjs --pagina <percorso relativo> --uscita <file>` che legge `PATH_PREFIX` (default `/`), serve `_site` sotto quel prefisso con `node:http` su una porta libera, attende `document.fonts.ready` e il caricamento delle immagini, chiama `page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true })`, applica `aggiungiBianche` e scrive il file (creando le cartelle). Esce con codice diverso da 0 se la pagina risponde con un errore.

- [ ] Scrivere `bianche.test.mjs`: un PDF di 5 pagine creato con pdf-lib, l'ultima larga 600 pt, diventa di 8 pagine; l'ultima è ancora larga 600 pt; le pagine 5-7 sono A4 (595.28 × 841.89); un PDF di 8 pagine resta di 8.
- [ ] Eseguire `npm test`: il nuovo test fallisce.
- [ ] Implementare `aggiungiBianche` (pagine bianche inserite prima dell'ultima) e `genera-pdf.mjs`.
- [ ] Eseguire `npm test`: tutti i test passano.
- [ ] Verifica: `npm run build`, poi `npm run catalogo`; aprire `_site/catalogo/catalogo.pdf` e controllare numero di pagine multiplo di 4, foto e caratteri del sito, QR leggibile, email visibile. Ripetere con `PATH_PREFIX=/pad/` sia per la build sia per lo script.
- [ ] Commit: `Generate the PDF catalogue with headless Chrome`.

## Compito 5: link nel catalogo e pagina storico

**File:**
- Crea: `scripts/catalogo/storico.mjs`, `scripts/catalogo/storico.test.mjs`, `src/_data/cataloghi.js`, `src/pagine/cataloghi.njk`, `src/cataloghi/.gitkeep`
- Modifica: `src/pagine/catalogo.njk`, `eleventy.config.mjs` (copia `src/cataloghi` → `cataloghi`, escludendo `.gitkeep`), `src/_data/testi.json` (`catalogo.scarica_pdf`, `catalogo.storico`, sezione `cataloghi`, `meta.cataloghi`), `.pages.yml` (rigenerato), CSS del sito se serve

**Interfacce:**
- Produce: `elencaCataloghi(cartella: string) -> { anno: number, url: string, kb: number }[]` (solo file `^\d{4}\.pdf$`, dal più recente; `url` = `/cataloghi/<anno>.pdf`; cartella mancante → `[]`); dato globale `cataloghi`; pagina `/cataloghi/` con `pagina: cataloghi`.

- [ ] Scrivere `storico.test.mjs` con una cartella temporanea contenente `2025.pdf`, `2026.pdf`, `bozza.pdf`, `.gitkeep`: risultato anni `[2026, 2025]`, url `/cataloghi/2026.pdf`; cartella inesistente → `[]`.
- [ ] Eseguire `npm test`: il nuovo test fallisce.
- [ ] Implementare `elencaCataloghi` e `src/_data/cataloghi.js`.
- [ ] Eseguire `npm test`: tutti i test passano.
- [ ] Invocare `design-taste-frontend`; in `catalogo.njk`, sotto la griglia, i link "Scarica il catalogo (PDF)" (`/catalogo/catalogo.pdf`) e "Cataloghi degli anni passati" (`/cataloghi/`); pagina `/cataloghi/` con l'elenco (anno, link, peso) o, se vuoto, il testo `testi.cataloghi.vuoto` ("Il primo catalogo annuale sarà pubblicato a fine anno."). I percorsi seguono lo stesso schema degli altri link del sito, così funzionano anche con `PATH_PREFIX=/pad/`.
- [ ] Verifica in Chrome con `npm start`: link presenti nel catalogo, pagina storico vuota corretta; copiando un PDF di prova in `src/cataloghi/2025.pdf` (da non committare) la pagina lo elenca e il link lo scarica.
- [ ] Commit: `Add catalogue download link and archive page`.

## Compito 6: PDF corrente nel deploy

**File:**
- Modifica: `.github/workflows/deploy.yml`

- [ ] Nel passo `Build`, scrivere anche `PATH_PREFIX` in `$GITHUB_ENV`; subito dopo aggiungere il passo `Build the PDF catalogue` con `npm run catalogo`, prima di `upload-pages-artifact`.
- [ ] Verifica: `npm ci && npm run build && npm run catalogo` da zero in locale passa; rileggere il diff del workflow (YAML valido, ordine dei passi). La verifica su GitHub avviene dopo il merge su `main`, che fa l'utente.
- [ ] Commit: `Build the PDF catalogue on every deploy`.

## Compito 7: catalogo annuale

**File:**
- Crea: `.github/workflows/catalogo-annuale.yml`

- [ ] Workflow con `schedule: cron '0 21 31 12 *'` (22:00 ora italiana) e `workflow_dispatch` con input `anno` (testo, vuoto = anno corrente) e `sovrascrivi` (booleano, default `false`); `permissions: contents: write, actions: write`; `concurrency: catalogo-annuale`.
- [ ] Passi: checkout di `main` con `fetch-depth: 0` (serve la storia per le date di riserva), Node 24, `npm ci`; calcolo di `ANNO`; se `src/cataloghi/$ANNO.pdf` esiste e `sovrascrivi` non è vero, `::notice::` e uscita senza errori; build con `CATALOGO_ANNO=$ANNO` e lo stesso `PATH_PREFIX` del deploy; `node scripts/catalogo/genera-pdf.mjs --pagina cataloghi/stampa/ --uscita src/cataloghi/$ANNO.pdf`; commit `Add the $ANNO catalogue [skip ci]` come `github-actions[bot]` e push; `gh workflow run deploy.yml --ref main` con `GH_TOKEN: ${{ github.token }}`.
- [ ] Per un anno passato lanciato a mano, scrivere nel log un `::warning::` che la sezione "In vendita" riflette i libri di oggi.
- [ ] Verifica locale: `CATALOGO_ANNO=2026 npm run build` e lo script con `--uscita` nella cartella temporanea; aprire il PDF e controllare sezioni, venduti senza prezzo, pagine multiple di 4. Non committare PDF di prova.
- [ ] Commit: `Add the yearly catalogue workflow`.

## Chiusura

- [ ] `npm test` e `npm run build && npm run catalogo` passano da zero.
- [ ] Revisione dell'intero branch rispetto al design.
- [ ] Spiegare all'utente cosa resta da verificare dopo il merge su `main`: il deploy produce `/catalogo/catalogo.pdf`; un lancio manuale del workflow annuale con `sovrascrivi` crea un PDF di prova da cancellare.
