// Book selection, ordering, and page padding helpers for the PDF catalogue.

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const IT_SORT_OPTS = { sensitivity: 'base' };

// Extract the sale year from a YAML Date (UTC) or an ISO YYYY-MM-DD string.
export function annoVendita(valore) {
  if (valore instanceof Date) {
    return Number.isNaN(valore.getTime()) ? null : valore.getUTCFullYear();
  }
  if (typeof valore === 'string' && ISO_DATE_RE.test(valore)) {
    return Number(valore.slice(0, 4));
  }
  return null;
}

// Available and visible books (missing stato counts as disponibile).
export function inVendita(libri) {
  return libri.filter(
    (libro) => libro.data.pubblicato !== false && (libro.data.stato ?? 'disponibile') === 'disponibile',
  );
}

// Books sold in the given year (including hidden ones), falling back to dataRiserva when data_vendita is missing/invalid.
export function vendutiNellAnno(libri, anno, dataRiserva = () => null) {
  return libri.filter((libro) => {
    if (libro.data.stato !== 'venduto') return false;
    const year = annoVendita(libro.data.data_vendita) ?? annoVendita(dataRiserva(libro));
    return year === anno;
  });
}

// Sold books without a valid data_vendita or fallback date.
export function vendutiSenzaData(libri, dataRiserva = () => null) {
  return libri.filter(
    (libro) =>
      libro.data.stato === 'venduto' &&
      annoVendita(libro.data.data_vendita) === null &&
      annoVendita(dataRiserva(libro)) === null,
  );
}

// Return a new array sorted alphabetically by autore, then titolo_breve (Italian locale).
export function ordineAlfabetico(libri) {
  return [...libri].sort((a, b) => {
    const cmpAutore = (a.data.autore ?? '').localeCompare(b.data.autore ?? '', 'it', IT_SORT_OPTS);
    if (cmpAutore !== 0) return cmpAutore;
    return (a.data.titolo_breve ?? '').localeCompare(b.data.titolo_breve ?? '', 'it', IT_SORT_OPTS);
  });
}

// Number of blank pages needed to reach a multiple of 4.
export function bianchePerMultiploDi4(pagine) {
  return (4 - (pagine % 4)) % 4;
}
