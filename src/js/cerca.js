// Catalogue search: filters the book tiles as you type. Case and accent insensitive.
// Each tile carries its searchable text in data-cerca (title, short title, imprint, year).
// The status filter (Tutti / Disponibili / Venduti) reads data-stato; an empty value shows every book.
// The search box is hidden in the HTML and shown here, so without JavaScript every book stays visible.
const box = document.querySelector('[data-cerca-box]');
const grid = document.querySelector('[data-cerca-griglia]');
const vuoto = document.querySelector('[data-cerca-vuoto]');
if (box && grid) {
  const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const tiles = [...grid.querySelectorAll('[data-cerca]')].map((el) => ({ el, testo: norm(el.dataset.cerca), stato: el.dataset.stato }));
  const input = box.querySelector('input[type="search"]');
  const stati = [...box.querySelectorAll('input[name="stato"]')];
  const filtra = () => {
    const parole = norm(input.value).split(' ').filter(Boolean);
    const stato = stati.find((r) => r.checked)?.value || '';
    let n = 0;
    for (const t of tiles) {
      const ok = (!stato || t.stato === stato) && parole.every((p) => t.testo.includes(p));
      t.el.hidden = !ok;
      if (ok) n++;
    }
    if (vuoto) vuoto.hidden = n > 0;
  };
  input.addEventListener('input', filtra);
  for (const r of stati) r.addEventListener('change', filtra);
  box.addEventListener('submit', (e) => e.preventDefault());
  box.hidden = false;
  filtra();
}
