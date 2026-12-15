// Assembles the e-mail address in the browser, so that it never appears in the HTML sent to crawlers.
// Each <a data-email data-u="user" data-d="domain" [data-subject] [data-body] [data-keep]> becomes a mailto: link;
// its text becomes the address unless data-keep is set (buttons keep their label).
// On PC and tablet, clicking an e-mail button (data-keep) opens a dialog (partials/posta.njk) with webmail and copy options.

// One helper for "is this a phone?": touch pointer and a small physical screen.
const isPhone = () => matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
const phone = isPhone();

const dialog = document.querySelector('[data-posta]');
const q = (sel) => dialog.querySelector(sel);

// Copies text to the clipboard, with a fallback for contexts where the Clipboard API is unavailable.
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    // Inside the open modal dialog: everything outside it is inert and cannot be selected.
    (dialog?.open ? dialog : document.body).append(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { /* ignored */ }
    ta.remove();
    return ok;
  }
}

function openDialog(a, addr, subject, body, mailto) {
  const p = (s) => encodeURIComponent(s);
  q('[data-posta-indirizzo]').textContent = addr;
  q('[data-posta-gmail]').href = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + p(addr) + '&su=' + p(subject) + '&body=' + p(body);
  q('[data-posta-outlook]').href = 'https://outlook.live.com/mail/0/deeplink/compose?to=' + p(addr) + '&subject=' + p(subject) + '&body=' + p(body);
  q('[data-posta-programma]').href = mailto;
  const label = q('[data-posta-oggetto]').textContent;
  const msg = (subject ? label + ': ' + subject : '') + (subject && body ? '\n\n' : '') + body;
  const btnMsg = q('[data-posta-copia-messaggio]');
  btnMsg.hidden = !msg;
  dialog._msg = msg;
  dialog._addr = addr;
  dialog._opener = a;
  q('[data-posta-stato]').textContent = '';
  dialog.showModal();
}

if (dialog) {
  const done = (btn) => {
    btn.textContent = dialog.dataset.copiato;
    q('[data-posta-stato]').textContent = dialog.dataset.copiato;
    clearTimeout(btn._t);
    btn._t = setTimeout(() => { btn.textContent = btn.dataset.etichetta; q('[data-posta-stato]').textContent = ''; }, 1800);
  };
  // currentTarget is null after the await, so the button is taken first.
  q('[data-posta-copia-indirizzo]').addEventListener('click', async (e) => { const b = e.currentTarget; if (await copy(dialog._addr)) done(b); });
  q('[data-posta-copia-messaggio]').addEventListener('click', async (e) => { const b = e.currentTarget; if (await copy(dialog._msg)) done(b); });
  q('[data-posta-chiudi]').addEventListener('click', () => dialog.close());
  // A click on the backdrop lands on the dialog element itself.
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => dialog._opener?.focus());
}

for (const a of document.querySelectorAll('[data-email]')) {
  const addr = a.dataset.u + '@' + a.dataset.d;
  const enc = (s) => encodeURIComponent(s.replace(/\r?\n/g, '\r\n'));
  const query = [];
  if (a.dataset.subject) query.push('subject=' + enc(a.dataset.subject));
  if (a.dataset.body) query.push('body=' + enc(a.dataset.body));
  const mailto = 'mailto:' + addr + (query.length ? '?' + query.join('&') : '');
  a.href = mailto;
  if (!a.hasAttribute('data-keep')) a.textContent = addr;
  else if (!phone && dialog) {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      openDialog(a, addr, a.dataset.subject || '', a.dataset.body || '', mailto);
    });
  }
}

// Same for the phone number: <a data-tel data-t="..."> holds it reversed and base64-encoded.
// With data-solo-telefono the tel: link is set on phones only; elsewhere the existing href (Contatti page) stays.
for (const a of document.querySelectorAll('[data-tel]')) {
  const num = [...new TextDecoder().decode(Uint8Array.from(atob(a.dataset.t), (c) => c.charCodeAt(0)))].reverse().join('');
  if (!a.hasAttribute('data-solo-telefono') || phone) a.href = 'tel:' + num.replace(/[^\d+]/g, '');
  if (!a.hasAttribute('data-keep')) a.textContent = num;
}
