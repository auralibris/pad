import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument, PageSizes } from 'pdf-lib';
import { aggiungiBianche } from './bianche.mjs';

async function creaPdf(pagine, misuraUltima = PageSizes.A4) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pagine; i++) {
    doc.addPage(i === pagine - 1 ? misuraUltima : PageSizes.A4);
  }
  return doc.save();
}

test('aggiungiBianche: 5 pages become 8, blanks inserted before last page as A4', async () => {
  const input = await creaPdf(5, [600, 841.89]);
  const output = await aggiungiBianche(input);
  const doc = await PDFDocument.load(output);

  assert.equal(doc.getPageCount(), 8);
  assert.equal(doc.getPage(7).getWidth(), 600);

  for (const indice of [4, 5, 6]) {
    const { width, height } = doc.getPage(indice).getSize();
    assert.equal(width, 595.28);
    assert.equal(height, 841.89);
  }
});

test('aggiungiBianche: 8 pages stay 8 pages', async () => {
  const input = await creaPdf(8, [600, 841.89]);
  const output = await aggiungiBianche(input);
  const doc = await PDFDocument.load(output);

  assert.equal(doc.getPageCount(), 8);
  assert.equal(doc.getPage(7).getWidth(), 600);
});
