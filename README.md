# Aura Libris

Sito statico della libreria antiquaria online Aura Libris. Costruito con [Eleventy](https://www.11ty.dev/) 3 e template Nunjucks. I testi italiani sono quelli del sito Google originale, copiati senza modifiche.

## Avviare il sito in locale

Servono Node.js 20 o più recente e npm.

```
npm install
npm start      # server locale con ricarica automatica: http://localhost:8080
npm run build  # genera il sito finito nella cartella _site
```

## Struttura

- `src/libri/*.md`: un file per ogni libro (solo dati: le pagine dei libri sono generate per ogni lingua).
- `src/pagine/`: i modelli delle pagine (home, catalogo, condizioni, valutazioni, contatti, scheda libro). Ognuno genera la pagina in tutte le lingue.
- `src/_data/lingue.json`: le lingue, i prefissi degli indirizzi e i nomi delle pagine nell'indirizzo (vedi "Lingue e indirizzi").
- `src/_data/testi/<lingua>.json`: tutti i testi visibili, un file per lingua (`it`, `en`, `fr`, `es`, `de`), con le stesse chiavi.
- `src/_data/foto.json`: le immagini delle pagine (non dei libri), indicate per nome. I testi alternativi sono nei file dei testi, sezione `alt`.
- `src/_data/sito.json`: nome, telefono, partita IVA e le due metà dell'indirizzo email.
- `src/img/libri/<nome-libro>/`: le foto di ogni libro. `src/img/sito/`: logo e foto del sito.
- `src/_includes/`: la struttura comune (testata, piè di pagina, scheda libro nel catalogo).
- `src/assets/`: il kit grafico (non modificare). `src/css/site.css`: gli stili propri del sito. `src/js/`: i piccoli script (ricerca nel catalogo, galleria, email e telefono).
- `_import/`: i testi e le immagini estratti dal vecchio sito Google. Resta solo in locale (è in `.gitignore`) e non entra nel sito.
- `.pages.yml`: configurazione di Pages CMS, generata da `scripts/genera-pages-yml.mjs` a partire da `src/_data/testi/it.json` (se si aggiunge o si rinomina una chiave nei testi si rilancia `node scripts/genera-pages-yml.mjs`). Gli altri script in `scripts/` si sono usati una sola volta.

Le foto vengono ridimensionate e convertite (webp e jpeg, tre larghezze) automaticamente durante `npm run build`: si possono caricare i file originali.

## Lingue e indirizzi

Il sito esiste in cinque lingue: italiano (predefinita, alla radice), inglese `/en/`, francese `/fr/`, spagnolo `/es/`, tedesco `/de/`. Gli indirizzi italiani restano quelli di sempre.

| Pagina | it | en | fr | es | de |
|---|---|---|---|---|---|
| Catalogo | `/catalogo/` | `/en/catalogue/` | `/fr/catalogue/` | `/es/catalogo/` | `/de/katalog/` |
| Condizioni | `/condizioni-di-vendita/` | `/en/terms-of-sale/` | `/fr/conditions-de-vente/` | `/es/condiciones-de-venta/` | `/de/verkaufsbedingungen/` |
| Valutazioni | `/valutazioni-e-acquisto/` | `/en/appraisals-and-purchases/` | `/fr/expertises-et-achats/` | `/es/tasaciones-y-compras/` | `/de/schaetzungen-und-ankauf/` |
| Contatti | `/contatti/` | `/en/contact/` | `/fr/contact/` | `/es/contacto/` | `/de/kontakt/` |

Un libro sta in `<prefisso>/<catalogo>/<nome-del-file>/`, ad esempio `/catalogo/mattioli-opera-1674/` e `/en/catalogue/mattioli-opera-1674/`.

Ogni pagina ha `lang`, il collegamento `canonical`, i collegamenti `hreflang` verso le altre quattro lingue (e `x-default` verso l'italiano) e il selettore della lingua nel menu, che porta alla stessa pagina nell'altra lingua. Per cambiare un indirizzo si modifica `src/_data/lingue.json`; nei modelli un indirizzo si ottiene con il filtro `urlPagina`, ad esempio `{{ 'catalogo' | urlPagina(lingua.codice) }}`.

## Testi e immagini delle pagine

- I testi italiani del cliente sono in `src/_data/testi/it.json`, invariati; lo stesso file contiene anche le scritte dell'interfaccia (menu, pulsanti, ricerca, galleria, titoli e descrizioni delle pagine, testi alternativi delle immagini). I file `en`, `fr`, `es`, `de` hanno le stesse chiavi: per tradurre si modificano i valori, mai le chiavi. Finché una lingua non è tradotta mostra l'italiano.
- Nei testi i segnaposto `{titolo_breve}` e `{anno}` (titolo delle schede) vanno lasciati com'erano.
- `src/_data/foto.json` associa a ogni immagine delle pagine il suo percorso (`home_hero`, `chi_siamo`, `valutazioni_hero`, `valutazioni_valutazioni`, `valutazioni_acquisto`, `condivisione`). Per cambiare una foto si carica il file in `src/img/sito/` e si cambia il percorso.
- In Pages CMS ci sono le voci "Testi – Italiano", "Testi – English", ecc., "Immagini del sito" e "Dati dell'azienda".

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
copertina: /img/libri/mattioli-opera-1674/copertina.jpg
immagini:
  - /img/libri/mattioli-opera-1674/ritratto-bauhin.jpg
stato: disponibile
pubblicato: true
ordine: 30
descrizione: |-
  Primo paragrafo della descrizione.

  Secondo paragrafo (collazione, legatura...).
descrizione_en: |-
  Facoltativa: la descrizione in inglese.
---
```

- `copertina`: foto principale (catalogo e cima della scheda). `immagini`: le altre foto, non ripetere la copertina.
- `ordine`: i numeri più alti compaiono per primi nel catalogo.
- `descrizione`: la descrizione in italiano (paragrafi separati da una riga vuota; si può usare la formattazione Markdown). `descrizione_en`, `descrizione_fr`, `descrizione_es`, `descrizione_de` sono facoltative: se mancano, in quella lingua compare la descrizione italiana.
- `titolo_breve`, `titolo` e `note_tipografiche` sono dati bibliografici e non si traducono. Non c'è il prezzo: il sito non lo mostra.
- Il libro compare automaticamente in tutte le lingue.

### Con Pages CMS (consigliato, da browser)

1. Aprire [app.pagescms.org](https://app.pagescms.org), accedere con l'account GitHub che ha accesso al repository e, la prima volta, installare l'app Pages CMS sull'organizzazione `auralibris` (solo sul repository `pad`).
2. Scegliere il repository e la collezione "Libri". Pages CMS salva sul ramo predefinito del repository: deve essere `main`, altrimenti le modifiche non vengono pubblicate.
3. "Add an entry" per un nuovo libro: compilare i campi (la descrizione italiana e, se si vuole, le altre), trascinare le foto, salvare. "Salva" crea un commit e il sito si aggiorna da solo in uno o due minuti.
4. Per modificare o togliere un libro: aprirlo, cambiare i campi oppure disattivare "Pubblicato" (il libro sparisce dal sito in tutte le lingue ma resta salvato), oppure eliminarlo.

### Con l'editor web di GitHub

1. Nel repository aprire `src/libri`, aprire un libro esistente e usare "Copy raw file" o creare un nuovo file (Add file > Create new file) con nome `cognome-titolo-anno.md`, incollando la forma indicata sopra.
2. Caricare le foto in `src/img/libri/<nome-libro>/` (Add file > Upload files) e indicare i percorsi in `copertina` e `immagini`.
3. "Commit changes": il sito si aggiorna da solo.

### Segnare un libro come venduto

Cambiare `stato: disponibile` in `stato: venduto`. Il libro resta visibile con la scritta "Venduto". Per toglierlo dal sito: `pubblicato: false` (il libro resta salvato e si può rimettere in vendita), oppure si elimina il libro da Pages CMS ("Delete" nella scheda del libro). Dopo l'eliminazione le sue foto restano nella cartella delle immagini, inutilizzate: si possono togliere dalla sezione Media di Pages CMS (cartella "Foto dei libri") oppure cancellando la cartella `src/img/libri/<nome-libro>/` su GitHub.

### Il catalogo

Quattro libri per riga su computer, tre su tablet, due su telefono. Sopra l'elenco c'è un campo di ricerca che filtra i libri mentre si scrive (titolo, autore, note tipografiche, anno; senza distinguere maiuscole e accenti). Senza JavaScript il campo non compare e si vedono tutti i libri.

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

L'indirizzo email è protetto dai programmi che raccolgono indirizzi dalle pagine web: nel codice delle pagine non compare mai per intero, né come testo né come link `mailto:`. In `sito.json` è diviso in due campi (`email_utente` e `email_dominio`); nell'HTML finiscono solo come attributi `data-u` e `data-d`, e il piccolo script `src/js/email.js` compone nel browser il testo visibile (l'indirizzo completo) e il link `mailto:` (con l'oggetto "Richiesta informazioni: <libro>" nelle schede; l'oggetto e il testo di ripiego senza JavaScript sono nei file dei testi, chiavi `libro.oggetto_email` e `ui.email_fallback`). Per cambiare indirizzo basta modificare `email_utente` ed `email_dominio` in `src/_data/sito.json` (e `ui.email_fallback` nei testi). Nei modelli l'indirizzo si inserisce solo con `{% email %}`.

## Aggiornamenti e cache del browser

GitHub Pages fa tenere a ogni browser una copia dei file per 10 minuti e non permette di cambiare questa durata. Per non dover cancellare la cache dopo una modifica, i fogli di stile e gli script sono collegati con un codice di versione (`/css/site.css?v=…`, filtro `ver` in `eleventy.config.mjs`) calcolato dal contenuto del file: quando un file cambia cambia anche il suo indirizzo, e il browser scarica subito quello nuovo. Le foto hanno già nomi che cambiano con il contenuto. Restano solo le pagine stesse: dopo una pubblicazione un browser che le ha appena viste può mostrare la versione precedente per al massimo 10 minuti, poi si aggiorna da solo. Nei modelli un nuovo foglio di stile o script va collegato con `{{ '/percorso/file.css' | ver }}`.
