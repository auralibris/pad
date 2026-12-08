# Piano: semplificazione delle pagine, catalogo, CMS esteso e sito multilingue

- Annullato il multilingue su richiesta del proprietario: il sito resta solo in italiano.

- Branch di lavoro: `sito`. Pubblicazione: richiesta di unione verso `main`, la unisce il proprietario.
- Lingue: italiano (predefinito, alla radice `/`), inglese `/en/`, francese `/fr/`, spagnolo `/es/`, tedesco `/de/`.
- Le traduzioni le fa Codex. I testi italiani del cliente restano invariati.

## Fase 1: modifiche alle pagine

- [x] Piè di pagina: togliere la colonna Catalogo e il logo; restano nome, Informazioni, Contatti e riga legale
- [x] Condizioni di vendita e Contatti: pagine solo testo, senza immagini
- [x] Home: apertura con il logo tondo accanto al titolo, poi solo la sezione Aura Libris
- [x] Catalogo: barra di ricerca che filtra i libri mentre si scrive
- [x] Catalogo: quattro libri per riga su computer, tre su tablet, due su telefono
- [x] Scheda libro: descrizione accanto alle immagini, pulsanti sotto le immagini
- [x] Prezzo tolto da scheda, catalogo e Pages CMS (resta la scritta Venduto)
- [x] Libro di prova duplicato (copia del Mattioli) per vedere una riga piena

## Fase 2: struttura multilingue e contenuti modificabili

- [x] Testi delle pagine e dell'interfaccia in un file per lingua (`src/_data/testi/<lingua>.json`)
- [x] Immagini delle sezioni in un file di dati modificabile (`src/_data/immagini.json`)
- [x] Descrizione dei libri come campo, con una versione facoltativa per lingua (se manca: italiano)
- [x] Pagine generate per ogni lingua con percorsi tradotti, `lang`, `hreflang` e selettore della lingua nel menu
- [x] Pages CMS: libri con le descrizioni per lingua, testi per lingua, immagini del sito, dati dell'azienda

## Fase 3: traduzioni

- [x] Testi delle pagine e dell'interfaccia in inglese, francese, spagnolo e tedesco
- [x] Descrizioni dei libri in inglese, francese, spagnolo e tedesco

## Fase 4: verifica e pubblicazione

- [x] Build pulita e controllo delle pagine italiane (1440, 390) e di una pagina per ogni altra lingua (1440)
- [x] Ricerca, galleria, selettore lingua e protezione di email e telefono verificati in Chrome
- [x] README aggiornato
- [ ] Commit e push su `sito`, richiesta di unione verso `main`
