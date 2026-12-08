// One-off import: builds src/libri/*.md and src/_data/testi.json from _import/content.json
// (the text extracted from the client's Google Site). Every paragraph is copied without any change.
// Run: node scripts/importa-contenuti.mjs   (it overwrites the generated files)
import fs from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (f) => fs.readFileSync(new URL(f, root), 'utf8');
const write = (f, s) => { fs.mkdirSync(new URL('.', new URL(f, root)), { recursive: true }); fs.writeFileSync(new URL(f, root), s); };
const c = JSON.parse(read('_import/content.json'));
const P = (page) => c[page].items.filter((i) => i.P).map((i) => i.P);

// YAML literal block: keeps every character as it is.
const block = (s) => '|-\n' + s.split('\n').map((l) => '  ' + l).join('\n');

const libri = [
  {
    file: 'mattioli-opera-1674', page: 'sub1', breve: 'Mattioli Pietro Andrea', anno: 1674, prezzo: 2500, ordine: 30,
    copertina: 'copertina.jpg', immagini: ['ritratto-bauhin.jpg', 'piante.jpg', 'distillazione-1.jpg', 'distillazione-2.jpg'],
  },
  {
    file: 'tricasso-chyromantia-1525', page: 'sub2', breve: 'Tricasso Patrizio', anno: 1525, prezzo: 2200, ordine: 20,
    copertina: 'copertina.jpg', immagini: ['mano-1.jpg', 'mano-2.jpg', 'mano-3.jpg'],
  },
  {
    file: 'castiglione-prospectus-pharmaceutici-1698', page: 'sub3', breve: 'Castiglione Giovanni Onorato', anno: 1698, prezzo: 1200, ordine: 10,
    copertina: 'copertina.jpg', immagini: [],
  },
];

for (const b of libri) {
  const items = P(b.page);
  const titolo = items[0];
  const note = items[1];
  const prezzoLine = items[items.length - 1]; // "Prezzo 2.500 euro"
  const corpo = items.slice(2, -1);
  const dir = `/img/libri/${b.file}/`;
  const fm = [
    '---',
    `titolo_breve: ${b.breve}`,
    `titolo: ${block(titolo)}`,
    `note_tipografiche: ${block(note)}`,
    `anno: ${b.anno}`,
    `prezzo: ${b.prezzo}`,
    `copertina: ${dir}${b.copertina}`,
    b.immagini.length ? 'immagini:\n' + b.immagini.map((i) => `  - ${dir}${i}`).join('\n') : 'immagini: []',
    'stato: disponibile',
    'pubblicato: true',
    `ordine: ${b.ordine}`,
    '---',
    '',
  ].join('\n');
  write(`src/libri/${b.file}.md`, fm + '\n' + corpo.join('\n\n') + '\n');
  console.log(b.file, '| source price line:', prezzoLine);
}

const testi = {
  home: P('home'),
  condizioni: { titolo: c.condizioni.items[0].P, generale: c.condizioni.items[1].P, pagamenti: { titolo: c.condizioni.items[2].P, testi: [c.condizioni.items[3].P, c.condizioni.items[4].P] }, spedizioni: { titolo: c.condizioni.items[5].P, testi: [c.condizioni.items[6].P] } },
  valutazioni: { valutazioni: { titolo: c.valutazioni.items[0].H2, testo: c.valutazioni.items[1].P }, acquisto: { titolo: c.valutazioni.items[2].H2, testo: c.valutazioni.items[3].P } },
  contatti: [P('contatti')[0]], // phone, VAT and the (obfuscated) email live in src/_data/sito.json
};
write('src/_data/testi.json', JSON.stringify(testi, null, 2) + '\n');
