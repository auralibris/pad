import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  inVendita,
  vendutiNellAnno,
  vendutiSenzaData,
  annoVendita,
  ordineAlfabetico,
  bianchePerMultiploDi4,
} from './selezione.mjs';

const L = (data) => ({ data });

test('inVendita: disponibili e visibili; stato mancante vale disponibile', () => {
  const r = inVendita([
    L({ autore: 'A', stato: 'disponibile' }),
    L({ autore: 'B' }),
    L({ autore: 'C', stato: 'venduto' }),
    L({ autore: 'D', stato: 'disponibile', pubblicato: false }),
  ]);
  assert.deepEqual(r.map((l) => l.data.autore), ['A', 'B']);
});

test('annoVendita: Date UTC, stringa, valori non validi', () => {
  assert.equal(annoVendita(new Date('2026-01-01T00:00:00Z')), 2026);
  assert.equal(annoVendita(new Date('invalid')), null);
  assert.equal(annoVendita('2025-12-31'), 2025);
  assert.equal(annoVendita(undefined), null);
  assert.equal(annoVendita(''), null);
  assert.equal(annoVendita('31/12/2025'), null);
});

test('vendutiNellAnno: anche nascosti, solo l\'anno chiesto', () => {
  const r = vendutiNellAnno([
    L({ autore: 'A', stato: 'venduto', data_vendita: '2026-03-14', pubblicato: false }),
    L({ autore: 'B', stato: 'venduto', data_vendita: '2025-06-01' }),
    L({ autore: 'C', stato: 'venduto' }),
    L({ autore: 'D', stato: 'disponibile', data_vendita: '2026-01-02' }),
  ], 2026);
  assert.deepEqual(r.map((l) => l.data.autore), ['A']);
});

test('vendutiNellAnno: data di riserva solo se manca data_vendita', () => {
  const riserva = (l) => ({ C: '2026-05-05', B: '2026-07-07' })[l.data.autore] ?? null;
  const r = vendutiNellAnno([
    L({ autore: 'B', stato: 'venduto', data_vendita: '2025-06-01' }),
    L({ autore: 'C', stato: 'venduto' }),
    L({ autore: 'E', stato: 'venduto' }),
  ], 2026, riserva);
  assert.deepEqual(r.map((l) => l.data.autore), ['C']);
});

test('vendutiSenzaData', () => {
  const libri = [
    L({ autore: 'A', stato: 'venduto' }),
    L({ autore: 'B', stato: 'venduto', data_vendita: '2026-03-14' }),
    L({ autore: 'C' }),
  ];
  assert.deepEqual(vendutiSenzaData(libri).map((l) => l.data.autore), ['A']);
  assert.deepEqual(vendutiSenzaData(libri, () => '2026-01-01'), []);
});

test('ordineAlfabetico: autore poi titolo breve, regole italiane', () => {
  const input = [
    L({ autore: 'Mattioli', titolo_breve: 'Opera' }),
    L({ autore: "d'Alembert", titolo_breve: 'Essai' }),
    L({ autore: 'Ériu', titolo_breve: 'X' }),
    L({ autore: 'Mattioli', titolo_breve: 'Discorsi' }),
    L({ autore: 'Bembo', titolo_breve: 'Prose' }),
  ];
  const r = ordineAlfabetico(input);
  assert.deepEqual(
    r.map((l) => `${l.data.autore}|${l.data.titolo_breve}`),
    ['Bembo|Prose', "d'Alembert|Essai", 'Ériu|X', 'Mattioli|Discorsi', 'Mattioli|Opera'],
  );
  assert.notEqual(r, input);
  assert.equal(input[0].data.autore, 'Mattioli');
});

test('bianchePerMultiploDi4', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 8, 9].map(bianchePerMultiploDi4), [3, 2, 1, 0, 3, 0, 3]);
});
