// Pad a PDF to a multiple of 4 pages by inserting blank A4 pages before the closing page.
import { PDFDocument, PageSizes } from 'pdf-lib';
import { bianchePerMultiploDi4 } from './selezione.mjs';

export async function aggiungiBianche(pdf) {
  const doc = await PDFDocument.load(pdf);
  const pagine = doc.getPageCount();
  const daAggiungere = bianchePerMultiploDi4(pagine);
  if (daAggiungere === 0) return pdf;

  // Insert blank A4 pages right before the closing (last) page.
  const indice = Math.max(0, pagine - 1);
  for (let i = 0; i < daAggiungere; i++) {
    doc.insertPage(indice + i, PageSizes.A4);
  }
  return doc.save();
}
