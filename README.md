# Aura Libris

Sito statico della libreria antiquaria online Aura Libris. Costruito con [Eleventy](https://www.11ty.dev/) 3 e template Nunjucks. I testi italiani sono quelli del sito Google originale, copiati senza modifiche.

## Avviare il sito in locale

Servono Node.js 22.12 o più recente e npm.

```
npm install
npm start      # server locale con ricarica automatica: http://localhost:8080
npm run build  # genera il sito finito nella cartella _site
```

## Struttura

- `src/libri/*.md`: un file per ogni libro (solo dati: la pagina di ogni libro, `/catalogo/<nome-del-file>/`, è generata dal modello `libro.njk`).
- `src/pagine/`: i modelli delle pagine (home, catalogo, cataloghi annuali, condizioni, valutazioni, contatti, scheda libro). Ognuno genera una pagina con il suo indirizzo fisso.
- `src/_data/testi.json`: tutti i testi visibili (testi del cliente, scritte dell'interfaccia, titoli e descrizioni delle pagine, testi alternativi delle immagini).
- `src/_data/foto.json`: le immagini delle pagine (non dei libri), indicate per nome. I testi alternativi sono in `testi.json`, sezione `alt`.
- `src/_data/sito.json`: nome, telefono, partita IVA e le due metà dell'indirizzo email.
- `src/img/libri/<nome-libro>/`: le foto di ogni libro. `src/img/sito/`: logo e foto del sito.
- `src/_includes/`: la struttura comune (testata, piè di pagina, scheda libro nel catalogo).
- `src/assets/`: il kit grafico (non modificare). `src/css/site.css`: gli stili propri del sito. `src/js/`: i piccoli script (ricerca nel catalogo, galleria, email e telefono).
- `_import/`: i testi e le immagini estratti dal vecchio sito Google. Resta solo in locale (è in `.gitignore`) e non entra nel sito.
- `.pages.yml`: configurazione di Pages CMS, generata da `scripts/genera-pages-yml.mjs` a partire da `src/_data/testi.json` (se si aggiunge o si rinomina una chiave nei testi si rilancia `node scripts/genera-pages-yml.mjs`). In `scripts/` si trovano anche `scripts/catalogo/` (che gira a ogni pubblicazione e nel workflow del catalogo annuale), `scripts/riduci-foto.mjs` (riduce le foto caricate su `main`) e gli altri script di importazione usati una sola volta.

Le foto vengono ridimensionate e convertite (webp e jpeg, tre larghezze) automaticamente durante `npm run build`: si possono caricare i file originali.

## Indirizzi

Il sito è solo in italiano. Le pagine hanno indirizzi fissi, scritti nel `permalink` di ciascun modello in `src/pagine/`: `/`, `/catalogo/`, `/cataloghi/`, `/condizioni-di-vendita/`, `/valutazioni-e-acquisto/`, `/contatti/`, oltre al PDF corrente `/catalogo/catalogo.pdf`. Un libro sta in `/catalogo/<nome-del-file>/`, ad esempio `/catalogo/mattioli-opera-1674/`. Ogni pagina ha `lang="it"` e il collegamento `canonical`.

## Testi e immagini delle pagine

- I testi del cliente sono in `src/_data/testi.json`, invariati; lo stesso file contiene anche le scritte dell'interfaccia (menu, pulsanti, ricerca, galleria, titoli e descrizioni delle pagine, testi alternativi delle immagini). Nei modelli si usano come `testi.home.titolo`, ecc.
- Nei testi i segnaposto `{autore}` e `{anno}` (titolo delle schede) vanno lasciati com'erano.
- `src/_data/foto.json` associa a ogni immagine delle pagine il suo percorso (`home_hero`, `chi_siamo`, `condivisione`; le pagine Valutazioni, Condizioni di vendita e Contatti sono solo testo). Per cambiare una foto si carica il file in `src/img/sito/` e si cambia il percorso.
- In Pages CMS ci sono le voci "Testi del sito", "Foto del sito" e "Dati dell'azienda", oltre alla collezione "Libri".

## Aggiungere, modificare, togliere un libro

Ogni libro è un file `src/libri/<nome>.md` con questa forma:

```
---
autore: Mattioli Pietro Andrea
titolo_breve: Opera quae extant omnia
titolo: |-
  Titolo completo dell'opera
note_tipografiche: |-
  Basileae : sumptibus Joannis König, 1674.
anno: 1674
prezzo: 2500
copertina: /img/libri/mattioli-opera-1674/copertina.jpg
immagini:
  - /img/libri/mattioli-opera-1674/ritratto-bauhin.jpg
stato: disponibile
pubblicato: true
ordine: 30
descrizione: |-
  Primo paragrafo della descrizione.

  Secondo paragrafo (collazione, legatura...).
---
```

- `copertina`: foto principale (catalogo e cima della scheda). `immagini`: le altre foto, non ripetere la copertina.
- `ordine`: i numeri più alti compaiono per primi nel catalogo.
- `descrizione`: la descrizione del libro (paragrafi separati da una riga vuota; si può usare la formattazione Markdown).
- `autore`, `titolo_breve`, `titolo` e `note_tipografiche` sono dati bibliografici. Nel catalogo ogni libro mostra l'autore, sotto il titolo breve e sotto ancora le note tipografiche (luogo di stampa e anno). `prezzo` (in euro, solo il numero) compare nella scheda del libro tra le foto e i pulsanti; se manca o il libro è venduto non compare.
- `data_vendita`: data di vendita nel formato `AAAA-MM-GG` (da compilare quando il libro viene segnato come venduto; se manca vale il giorno in cui lo stato è passato a `venduto`).
- Per togliere un libro dal sito usare `pubblicato: false` ("Visibile sul sito" spento) invece di cancellare il file: nascosto resta disponibile per i cataloghi annuali.
- Il libro compare automaticamente nel catalogo e ha la sua pagina.

### Con Pages CMS (consigliato, da browser)

1. Aprire [app.pagescms.org](https://app.pagescms.org), accedere con l'account GitHub che ha accesso al repository e, la prima volta, installare l'app Pages CMS sull'organizzazione `auralibris` (solo sul repository `pad`).
2. Scegliere il repository e la collezione "Libri". Pages CMS salva sul ramo predefinito del repository: deve essere `main`, altrimenti le modifiche non vengono pubblicate.
3. "Add an entry" per un nuovo libro: compilare i campi (compresa la descrizione), trascinare le foto, salvare. "Salva" crea un commit e il sito si aggiorna da solo in uno o due minuti.
4. Per modificare o nascondere un libro: aprirlo, cambiare i campi oppure spegnere "Visibile sul sito" (`pubblicato: false`). Non cancellare mai un libro: nascosto sparisce dal sito ma resta salvato per i cataloghi annuali.

### Con l'editor web di GitHub

1. Nel repository aprire `src/libri`, aprire un libro esistente e usare "Copy raw file" o creare un nuovo file (Add file > Create new file) con nome `cognome-titolo-anno.md`, incollando la forma indicata sopra.
2. Caricare le foto in `src/img/libri/<nome-libro>/` (Add file > Upload files) e indicare i percorsi in `copertina` e `immagini`.
3. "Commit changes": il sito si aggiorna da solo.

### Segnare un libro come venduto

Cambiare `stato: disponibile` in `stato: venduto` e compilare `data_vendita` ("Data di vendita" in Pages CMS, formato `AAAA-MM-GG`): decide in quale catalogo annuale compare il libro (se manca, vale automaticamente il giorno in cui il libro è stato segnato come venduto). Il libro resta visibile sul sito con la scritta "Venduto". Per toglierlo dal sito, spegnere "Visibile sul sito" (`pubblicato: false`) invece di cancellarlo: un libro nascosto non compare più sul sito, ma resta salvato, si può rimettere in vendita e continua a entrare nei cataloghi annuali.

### Il catalogo

Quattro libri per riga su computer, tre su tablet, due su telefono. Sopra l'elenco c'è un campo di ricerca che filtra i libri mentre si scrive (titolo, autore, note tipografiche, anno; senza distinguere maiuscole e accenti). Senza JavaScript il campo non compare e si vedono tutti i libri.

## Catalogo PDF

Il catalogo PDF corrente (`/catalogo/catalogo.pdf`, scaricabile dalla pagina Catalogo) raccoglie solo i libri in vendita (`stato: disponibile` e visibili sul sito), in ordine alfabetico per autore e titolo breve. Viene rigenerato da zero a ogni pubblicazione del sito e non viene committato nel repository. Se la generazione del PDF fallisce durante il deploy, la pubblicazione del sito si ferma (online resta la versione precedente): in quel caso va controllato il log nella scheda Actions su GitHub.

In locale il PDF corrente si genera eseguendo prima `npm run build` e poi `npm run catalogo` (usando lo stesso `PATH_PREFIX` per entrambi i comandi, così link e immagini coincidono). I test automatici degli script si eseguono con `npm test`.

Quando si segna un libro come venduto conviene compilare `data_vendita` (`AAAA-MM-GG`): stabilisce in quale catalogo annuale comparirà. Se manca, il sistema risale automaticamente al giorno in cui il libro è stato segnato come venduto nella storia git. Non cancellare mai un libro: per toglierlo dal sito basta nasconderlo (`pubblicato: false`, "Visibile sul sito" spento in Pages CMS), così resta conservato per lo storico dei cataloghi annuali.

### Catalogo annuale e storico

Il catalogo annuale raccoglie i libri in vendita e quelli venduti nell'anno, viene salvato in `src/cataloghi/<anno>.pdf` ed è pubblicato nella pagina `/cataloghi/`. Il pulsante "Cataloghi degli anni passati" nella pagina del catalogo compare solo quando c'è almeno un PDF.

- **Esecuzione automatica:** il workflow "Annual PDF catalogue" (`.github/workflows/catalogo-annuale.yml`) parte da solo la sera del 31 dicembre (il primo sarà quello del 2027), committa il PDF dell'anno e rilancia la pubblicazione del sito.
- **Avvio manuale:** su GitHub, in **Actions > Annual PDF catalogue > Run workflow**, si possono impostare `anno` (vuoto = anno corrente, o quello appena concluso se si lancia a gennaio) e `sovrascrivi` (per sostituire un PDF già presente per quell'anno). Se si genera un anno passato, la sezione "In vendita" mostra comunque i libri disponibili oggi.
- **Se l'esecuzione del 31 dicembre fallisce:** basta rilanciare manualmente il workflow "Annual PDF catalogue" da Actions indicando quell'anno in `anno` (a gennaio si può anche lasciare il campo vuoto).
- **Togliere un PDF di prova:** su GitHub aprire il file `src/cataloghi/<anno>.pdf` ed eliminarlo; il sito si ripubblica da solo senza quel file.

## Pubblicare su GitHub Pages

Il repository è `github.com/auralibris/pad`. Il codice parte da un ramo `sito`; quando il proprietario crea il ramo `main` (o lo unisce da `sito`) il workflow parte da solo.

1. **Prima di tutto, a cura del proprietario:** in Settings > Pages del repository scegliere come Source "GitHub Actions". Il workflow non attiva Pages da solo (non ha il permesso di farlo e non lo tenta): finché questo passaggio non è fatto, il deploy non parte e la pubblicazione fallisce con un errore "Pages non abilitato"; dopo averlo fatto basta rilanciare con "Run workflow" nella scheda Actions.
2. Ad ogni push su `main` (o con "Run workflow" nella scheda Actions) il file `.github/workflows/deploy.yml` costruisce e pubblica il sito.
3. Finché non c'è un dominio proprio il sito sta su **https://auralibris.github.io/pad/**: il workflow imposta `PATH_PREFIX=/pad/` e tutti i link e le immagini lo rispettano. In locale il prefisso è `/`.

## Collegare un dominio proprio

Il dominio attuale è `auralibris.com` (già impostato in `src/CNAME`).

1. Creare il file `src/CNAME` con una sola riga: il dominio, ad esempio `www.auralibris.it`.
2. Presso chi gestisce il dominio configurare il DNS: per un sottodominio come `www` un record `CNAME` verso `auralibris.github.io`; per il dominio nudo quattro record `A` verso 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153.
3. In Settings > Pages inserire il dominio e attivare "Enforce HTTPS".
4. Con `src/CNAME` presente il workflow passa da solo al prefisso `/` (il sito sta alla radice del dominio). Se si preferisce impostarlo a mano, si cambia il valore `/pad/` nel passaggio "Build" di `.github/workflows/deploy.yml` (variabile `PATH_PREFIX`). L'indirizzo definitivo (`url` in `src/_data/sito.json`) serve per i tag `canonical` e `og:url`/`og:image`: se cambia il dominio, si aggiornano sia `src/CNAME` sia `url`.

## Dati dell'azienda e protezione dell'email

Telefono e partita IVA sono i dati reali del cliente, in `src/_data/sito.json`; non vanno modificati senza il consenso del titolare.

L'indirizzo email è protetto dai programmi che raccolgono indirizzi dalle pagine web: nel codice delle pagine non compare mai per intero, né come testo né come link `mailto:`. In `sito.json` è diviso in due campi (`email_utente` e `email_dominio`); nell'HTML finiscono solo come attributi `data-u` e `data-d`, e il piccolo script `src/js/email.js` compone nel browser il testo visibile (l'indirizzo completo) e il link `mailto:` (con l'oggetto "Richiesta informazioni: <libro>" nelle schede; l'oggetto e il testo di ripiego senza JavaScript sono in `testi.json`, chiavi `libro.oggetto_email` e `ui.email_fallback`). Per cambiare indirizzo basta modificare `email_utente` ed `email_dominio` in `src/_data/sito.json` (e `ui.email_fallback` nei testi). Nei modelli l'indirizzo si inserisce solo con `{% email %}`.

## Aggiornamenti e cache del browser

GitHub Pages fa tenere a ogni browser una copia dei file per 10 minuti e non permette di cambiare questa durata. Per non dover cancellare la cache dopo una modifica, i fogli di stile e gli script sono collegati con un codice di versione (`/css/site.css?v=…`, filtro `ver` in `eleventy.config.mjs`) calcolato dal contenuto del file: quando un file cambia cambia anche il suo indirizzo, e il browser scarica subito quello nuovo. Le foto hanno già nomi che cambiano con il contenuto. Restano solo le pagine stesse: dopo una pubblicazione un browser che le ha appena viste può mostrare la versione precedente per al massimo 10 minuti, poi si aggiorna da solo. Nei modelli un nuovo foglio di stile o script va collegato con `{{ '/percorso/file.css' | ver }}`.
