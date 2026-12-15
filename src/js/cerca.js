// Catalogue search, status filter and client-side pagination.
// Each tile carries its searchable text in data-cerca (case and accent insensitive) and status in data-stato.
// Only the current page of matching tiles is shown (hidden tiles do not download lazy cover images).
// The search box and pagination nav are hidden in the HTML and shown here, so without JavaScript every book stays visible.
const box = document.querySelector('[data-cerca-box]');
const grid = document.querySelector('[data-cerca-griglia]');
const emptyMsg = document.querySelector('[data-cerca-vuoto]');
const nav = document.querySelector('[data-pagine]');

if (box && grid) {
  const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const tiles = [...grid.querySelectorAll('[data-cerca]')].map((el) => ({ el, text: norm(el.dataset.cerca), status: el.dataset.stato }));
  const input = box.querySelector('input[type="search"]');
  const statuses = [...box.querySelectorAll('input[name="stato"]')];
  const perPage = Math.max(1, parseInt(grid.dataset.perPagina, 10) || 24);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const labels = {
    prev: nav?.dataset.precedente || 'Precedente',
    next: nav?.dataset.successiva || 'Successiva',
    page: nav?.dataset.pagina || 'Pagina',
  };

  // Build the URL for a given page, omitting ?pagina on page 1 while preserving other params and hash.
  const pageUrl = (p) => {
    const url = new URL(location.href);
    if (p > 1) url.searchParams.set('pagina', String(p));
    else url.searchParams.delete('pagina');
    return url.pathname + url.search + url.hash;
  };

  const readPageFromUrl = () => {
    const raw = new URLSearchParams(location.search).get('pagina');
    const n = /^\d+$/.test(raw || '') ? Number(raw) : 1;
    return n >= 1 ? n : 1;
  };

  const updateUrl = (p) => {
    const next = pageUrl(p);
    if (next !== location.pathname + location.search + location.hash) {
      history.replaceState(null, '', next);
    }
  };

  // Compact page list: all numbers up to 7 pages, otherwise 1 … p-1 p p+1 … n (avoiding single-page gaps).
  const pageList = (p, n) => {
    if (n <= 7) return Array.from({ length: n }, (_, i) => i + 1);
    const nums = new Set([1, n]);
    for (let i = Math.max(1, p - 1); i <= Math.min(n, p + 1); i++) nums.add(i);
    const sorted = [...nums].sort((a, b) => a - b);
    const out = [];
    for (let i = 0; i < sorted.length; i++) {
      const cur = sorted[i];
      if (i > 0) {
        const prev = sorted[i - 1];
        if (cur - prev === 2) out.push(prev + 1);
        else if (cur - prev > 2) out.push('…');
      }
      out.push(cur);
    }
    return out;
  };

  const buildNavControl = (label, arrow, arrowFirst, targetPage) => {
    const disabled = targetPage === null;
    const el = document.createElement(disabled ? 'span' : 'a');
    el.className = 'pagine__voce pagine__nav' + (disabled ? ' is-disabilitata' : '');
    if (disabled) {
      el.setAttribute('aria-disabled', 'true');
    } else {
      el.href = pageUrl(targetPage);
      el.dataset.vai = String(targetPage);
      el.setAttribute('aria-label', label);
    }
    const arrowSpan = document.createElement('span');
    arrowSpan.setAttribute('aria-hidden', 'true');
    arrowSpan.textContent = arrow;
    const textSpan = document.createElement('span');
    textSpan.className = 'pagine__testo';
    textSpan.textContent = label;
    if (arrowFirst) el.append(arrowSpan, textSpan);
    else el.append(textSpan, arrowSpan);
    return el;
  };

  const renderPagination = (current, total) => {
    if (!nav) return;
    if (total <= 1) {
      nav.hidden = true;
      nav.textContent = '';
      return;
    }
    const frag = document.createDocumentFragment();
    frag.append(buildNavControl(labels.prev, '‹', true, current > 1 ? current - 1 : null));
    for (const item of pageList(current, total)) {
      if (item === '…') {
        const dots = document.createElement('span');
        dots.className = 'pagine__puntini';
        dots.setAttribute('aria-hidden', 'true');
        dots.textContent = '…';
        frag.append(dots);
      } else if (item === current) {
        const cur = document.createElement('span');
        cur.className = 'pagine__voce is-corrente';
        cur.setAttribute('aria-current', 'page');
        cur.textContent = String(item);
        frag.append(cur);
      } else {
        const link = document.createElement('a');
        link.className = 'pagine__voce';
        link.href = pageUrl(item);
        link.dataset.vai = String(item);
        link.setAttribute('aria-label', `${labels.page} ${item}`);
        link.textContent = String(item);
        frag.append(link);
      }
    }
    frag.append(buildNavControl(labels.next, '›', false, current < total ? current + 1 : null));
    nav.replaceChildren(frag);
    nav.hidden = false;
  };

  let page = readPageFromUrl();

  const apply = ({ scroll = false } = {}) => {
    const words = norm(input.value).split(' ').filter(Boolean);
    const status = statuses.find((r) => r.checked)?.value || '';
    const matches = [];
    for (const t of tiles) {
      const ok = (!status || t.status === status) && words.every((w) => t.text.includes(w));
      if (ok) matches.push(t.el);
      else t.el.hidden = true;
    }
    const totalPages = Math.ceil(matches.length / perPage);
    page = totalPages > 0 ? Math.min(Math.max(1, page), totalPages) : 1;
    const start = (page - 1) * perPage;
    const end = start + perPage;
    for (let i = 0; i < matches.length; i++) {
      matches[i].hidden = i < start || i >= end;
    }
    if (emptyMsg) emptyMsg.hidden = matches.length > 0;
    updateUrl(page);
    renderPagination(page, totalPages);
    if (scroll) {
      grid.scrollIntoView({ block: 'start', behavior: reducedMotion.matches ? 'auto' : 'smooth' });
      grid.focus({ preventScroll: true });
    }
  };

  const filter = () => {
    page = 1;
    apply();
  };

  input.addEventListener('input', filter);
  for (const r of statuses) r.addEventListener('change', filter);
  box.addEventListener('submit', (e) => e.preventDefault());
  if (nav) {
    nav.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target.closest('a[data-vai]');
      if (!link) return;
      e.preventDefault();
      const next = Number(link.dataset.vai);
      if (!next || next === page) return;
      page = next;
      apply({ scroll: true });
    });
  }

  box.hidden = false;
  apply();
}
