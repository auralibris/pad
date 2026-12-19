// The annual catalogue PDFs in src/cataloghi (global data "cataloghi", used by pagine/cataloghi.njk).
const path = require('node:path');

module.exports = async function () {
  const { elencaCataloghi } = await import('../../scripts/catalogo/storico.mjs');
  return elencaCataloghi(path.join(__dirname, '..', 'cataloghi'));
};
