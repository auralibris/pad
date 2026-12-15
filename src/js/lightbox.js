// Minimal lightbox for the book pages: every link with [data-lightbox] opens its large image in a <dialog>.
// Arrow keys and the buttons move between the images of the same page; Escape closes (native <dialog>).
// Book gallery: hovering or focusing a thumbnail shows its photo in the big frame ([data-lightbox-main]);
// a click on the big frame opens the lightbox on the photo it shows.
// The gallery adds the remaining large slides on the first pointer, focus or touch interaction.
const links = [...document.querySelectorAll('a[data-lightbox]')];
if (links.length) {
  // The labels come from the page (data-lb-* on the gallery).
  const lb = document.querySelector('[data-lb-chiudi]')?.dataset || {};
  const dlg = document.createElement('dialog');
  dlg.className = 'lb';
  dlg.setAttribute('aria-label', lb.lbEtichetta || '');
  const attr = (s) => String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  dlg.innerHTML = `<button class="lb__btn lb__close" type="button" aria-label="${attr(lb.lbChiudi)}">&times;</button>` +
    `<button class="lb__btn lb__prev" type="button" aria-label="${attr(lb.lbPrecedente)}">&#8249;</button>` +
    '<img class="lb__img" alt="">' +
    `<button class="lb__btn lb__next" type="button" aria-label="${attr(lb.lbSuccessiva)}">&#8250;</button>`;
  document.body.append(dlg);
  const img = dlg.querySelector('.lb__img');
  let i = 0;
  const show = (n) => {
    i = (n + links.length) % links.length;
    img.src = links[i].href;
    img.alt = links[i].dataset.alt || '';
  };
  links.forEach((a, n) => a.addEventListener('click', (e) => { e.preventDefault(); show(n); dlg.showModal(); }));
  dlg.querySelector('.lb__close').addEventListener('click', () => dlg.close());
  dlg.querySelector('.lb__prev').addEventListener('click', () => show(i - 1));
  dlg.querySelector('.lb__next').addEventListener('click', () => show(i + 1));
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(i - 1);
    if (e.key === 'ArrowRight') show(i + 1);
  });

  const main = document.querySelector('a[data-lightbox-main]');
  if (main) {
    const slides = [...main.querySelectorAll('.scheda-foto__slide')];
    let filled = false;
    function fill() {
      if (filled) return;
      filled = true;
      for (const slide of slides) {
        const template = slide.querySelector('template');
        if (template) slide.replaceChildren(template.content.cloneNode(true));
      }
    }
    const gallery = main.closest('.scheda-foto');
    gallery.addEventListener('pointerenter', fill, { once: true });
    gallery.addEventListener('focusin', fill, { once: true });
    gallery.addEventListener('touchstart', fill, { once: true, passive: true });

    let cur = 0;
    const select = (n) => {
      fill();
      if (n === cur) return;
      slides[cur]?.classList.remove('is-on'); slides[cur]?.setAttribute('aria-hidden', 'true');
      links[cur].classList.remove('is-on');
      cur = n;
      slides[cur]?.classList.add('is-on'); slides[cur]?.removeAttribute('aria-hidden');
      links[cur].classList.add('is-on');
      main.href = links[cur].href;
    };
    links.forEach((a, n) => {
      a.addEventListener('mouseenter', () => select(n));
      a.addEventListener('focus', () => select(n));
    });
    main.addEventListener('click', (e) => { e.preventDefault(); show(cur); dlg.showModal(); });
  }
}
