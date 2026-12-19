# Catalogo PDF stampabile — design

## Perché

La libreria vuole un catalogo da scaricare, dare o spedire ai clienti e stampare, come fanno le librerie antiquarie,
e un archivio annuale di cosa è passato (in vendita e venduto nell'anno). Il catalogo deve restare aggiornato senza
lavoro manuale: chi gestisce i libri usa solo Pages CMS.

## Obiettivi

- **Catalogo corrente (pubblico):** un PDF scaricabile dal sito con i soli libri in vendita (`stato: disponibile` e
  visibili sul sito). Si rigenera a ogni pubblicazione del sito, quindi a ogni libro aggiunto o modificato.
- **Catalogo annuale (storico):** un PDF con i libri in vendita a fine anno più i libri venduti in quell'anno.
  Si genera da solo il 31 dicembre, o a mano con un pulsante su GitHub. Viene salvato in uno storico dei cataloghi.
- **Stampabile:** copertina, pagine interne, pagina di chiusura; numero di pagine multiplo di 4 (pagine bianche
  aggiunte prima della chiusura) per la rilegatura a punto metallico.
- **Mai cancellare un libro:** un libro si nasconde dal sito, non si elimina, così resta disponibile per lo storico.

## Non obiettivi

- Niente server, niente servizi esterni a pagamento: tutto gira nella pubblicazione su GitHub Actions.
- Lo storico annuale non è pubblicato sul sito: il PDF scaricabile dal sito è solo quello corrente.
- Nessun cambiamento all'aspetto delle pagine del sito esistenti, salvo il link di download nella pagina catalogo.

## Approccio scelto

- Considerati: (a) convertire in PDF la pagina catalogo esistente; (b) una pagina di stampa dedicata generata da
  Eleventy con gli stessi dati, caratteri e colori del sito, impaginata per A4 con CSS di stampa, convertita in PDF da
  Chrome headless durante la build; (c) generare il PDF da codice (pdf-lib/PDFKit) senza HTML.
- Scelto (b). (a) stampa male (griglia, ricerca, animazioni, nessuna copertina); (c) duplica lo stile del sito e
  rende ogni ritocco grafico più costoso.

## Contenuto del PDF

- **Formato:** A4.
- **Copertina:** logo, titolo ("Catalogo" per il corrente, "Catalogo 2026" per l'annuale), data di aggiornamento,
  una foto.
- **Schede:** una per libro, numerate, nello stesso ordine del sito (`ordine` decrescente). Foto di copertina,
  autore, titolo, note tipografiche, anno, descrizione, prezzo.
- **Annuale:** due sezioni, "In vendita" e "Venduti nel <anno>". I venduti portano la dicitura "Venduto" e nessun
  prezzo, come sul sito.
- **Chiusura:** condizioni di vendita in breve, contatti (da `src/_data/sito.json`), QR code che porta al sito.

## Dati e Pages CMS

- **Nuovo campo `data_vendita`** (data) nel modulo dei libri, da compilare quando si segna un libro venduto.
  Se manca, si usa la data del commit in cui `stato` è passato a `venduto` (storia git; il workflow annuale fa il
  checkout completo).
- **Nascondere un libro:** il campo `pubblicato` esiste già e fa proprio questo. Si rende più chiaro in Pages CMS
  (etichetta "Visibile sul sito", descrizione che dice di non cancellare mai un libro: nasconderlo basta e lo
  conserva per il catalogo annuale). Il dato su disco non cambia.
- **Regole di inclusione:**
  - corrente: `pubblicato != false` e `stato == disponibile`;
  - annuale, sezione "In vendita": come il corrente, alla data di generazione;
  - annuale, sezione "Venduti": `stato == venduto` e data di vendita nell'anno, anche se il libro è nascosto.

## Dove finiscono i file

- **Corrente:** pubblicato con il sito a un indirizzo fisso (es. `/catalogo/catalogo.pdf`), link "Scarica il
  catalogo (PDF)" nella pagina catalogo. Non viene committato nel repository.
- **Annuale:** committato dal bot nel repository in una cartella di storico (es. `stampa/cataloghi/2026.pdf`),
  scaricabile da GitHub. Mia scelta: l'utente ha chiesto uno storico e che il PDF pubblico mostri solo i libri in
  vendita; da confermare in revisione se lo storico va anche mostrato sul sito.

## Lasciato a chi costruisce

- Strumento di conversione HTML→PDF (Puppeteer o Playwright con Chromium) e come servire `_site` durante la
  conversione (rispettando `PATH_PREFIX`).
- Come contare le pagine e inserire i bianchi per arrivare a un multiplo di 4.
- Orario del cron (il 31 dicembre in serata, ora italiana; GitHub usa UTC) e gestione di un'esecuzione manuale per
  un anno passato.
- Impaginazione esatta delle schede (una o più per pagina, interruzioni di pagina).
