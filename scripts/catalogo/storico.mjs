// Lists the annual catalogue PDFs kept in a folder (src/cataloghi/<year>.pdf), newest first.
import fs from 'node:fs';
import path from 'node:path';

export function elencaCataloghi(cartella) {
  if (!fs.existsSync(cartella)) return [];
  return fs
    .readdirSync(cartella)
    .filter((nome) => /^\d{4}\.pdf$/.test(nome))
    .map((nome) => {
      const anno = Number(nome.slice(0, 4));
      const byte = fs.statSync(path.join(cartella, nome)).size;
      return { anno, url: `/cataloghi/${anno}.pdf`, kb: Math.max(1, Math.round(byte / 1024)) };
    })
    .sort((a, b) => b.anno - a.anno);
}
