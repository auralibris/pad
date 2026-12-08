# Aura Libris

Sito statico della libreria antiquaria online Aura Libris. Costruito con [Eleventy](https://www.11ty.dev/) 3 e template Nunjucks. I testi sono quelli del sito Google originale, copiati senza modifiche.

## Avviare il sito in locale

Servono Node.js 20 o più recente e npm.

```
npm install
npm start      # server locale con ricarica automatica: http://localhost:8080
npm run build  # genera il sito finito nella cartella _site
```

## Struttura

- `src/libri/*.md`: un file per ogni libro.
- `src/img/libri/<nome-libro>/`: le foto di ogni libro. `src/img/sito/`: logo e foto del sito.
- `src/_data/testi.json`: i testi delle pagine Home, Condizioni di vendita, Valutazioni e Contatti. `src/_data/sito.json`: nome, telefono, partita IVA, menu e le due metà dell'indirizzo email. Anche il telefono (`telefono_visibile`) è protetto dai bot: nelle pagine finisce solo codificato e lo script `src/js/email.js` lo ricompone nel browser; nei modelli si inserisce con `{% telefono %}` (o `{% telefono "classi", "Etichetta" %}` per un pulsante).
- `src/_includes/`: i modelli (testata, piè di pagina, scheda libro).
- `src/assets/`: il kit grafico (non modificare). `src/css/site.css`: gli stili propri del sito.
- `_import/`: i testi e le immagini estratti dal vecchio sito Google. Resta solo in locale (è in `.gitignore`) e non entra nel sito.
- `.pages.yml`: configurazione di Pages CMS. `scripts/`: piccoli script usati una sola volta per l'importazione e per i loghi trasparenti.

Le foto vengono ridimensionate e convertite (webp e jpeg, tre larghezze) automaticamente durante `npm run build`: si possono caricare i file originali.

## Aggiungere, modificare, togliere un libro

Ogni libro è un file `src/libri/<nome>.md` con questa forma:

```
---
titolo_breve: Mattioli Pietro Andrea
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
---

Primo paragrafo della descrizione.

Secondo paragrafo (collazione, legatura...).
```

- `copertina`: foto principale (catalogo e cima della scheda). `immagini`: le altre foto, non ripetere la copertina.
- `prezzo`: solo il numero. Nel sito diventa "Prezzo 2.500 euro".
- `ordine`: i numeri più alti compaiono per primi nel catalogo.
- Il testo sotto la seconda riga `---` è la descrizione: paragrafi separati da una riga vuota.

### Con Pages CMS (consigliato, da browser)

1. Aprire [app.pagescms.org](https://app.pagescms.org), accedere con l'account GitHub che ha accesso al repository e, la prima volta, installare l'app Pages CMS sull'organizzazione `auralibris` (solo sul repository `pad`).
2. Scegliere il repository e la collezione "Libri". Pages CMS salva sul ramo predefinito del repository: deve essere `main`, altrimenti le modifiche non vengono pubblicate.
3. "Add an entry" per un nuovo libro: compilare i campi, trascinare le foto, salvare. "Salva" crea un commit e il sito si aggiorna da solo in uno o due minuti.
4. Per modificare o togliere un libro: aprirlo, cambiare i campi oppure disattivare "Pubblicato" (il libro sparisce dal sito ma resta salvato), oppure eliminarlo.

### Con l'editor web di GitHub

1. Nel repository aprire `src/libri`, aprire un libro esistente e usare "Copy raw file" o creare un nuovo file (Add file > Create new file) con nome `cognome-titolo-anno.md`, incollando la forma indicata sopra.
2. Caricare le foto in `src/img/libri/<nome-libro>/` (Add file > Upload files) e indicare i percorsi in `copertina` e `immagini`.
3. "Commit changes": il sito si aggiorna da solo.

### Segnare un libro come venduto

Cambiare `stato: disponibile` in `stato: venduto`. Il libro resta visibile con la scritta "Venduto" al posto del prezzo. Per toglierlo del tutto: `pubblicato: false`.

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

L'indirizzo email è protetto dai programmi che raccolgono indirizzi dalle pagine web: nel codice delle pagine non compare mai per intero, né come testo né come link `mailto:`. In `sito.json` è diviso in due campi (`email_utente` e `email_dominio`); nell'HTML finiscono solo come attributi `data-u` e `data-d`, e il piccolo script `src/js/email.js` compone nel browser il testo visibile (l'indirizzo completo) e il link `mailto:` (con l'oggetto "Richiesta informazioni: <libro>" nelle schede). Senza JavaScript compare il testo "auralibris [chiocciola] outlook [punto] com". Per cambiare indirizzo basta modificare `email_utente`, `email_dominio` ed `email_fallback` in `src/_data/sito.json`. Nei modelli l'indirizzo si inserisce solo con `{% email %}`.
