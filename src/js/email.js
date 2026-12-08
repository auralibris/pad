// Assembles the e-mail address in the browser, so that it never appears in the HTML sent to crawlers.
// Each <a data-email data-u="user" data-d="domain" [data-subject] [data-keep]> becomes a mailto: link;
// its text becomes the address unless data-keep is set (buttons keep their label).
for (const a of document.querySelectorAll('[data-email]')) {
  const addr = a.dataset.u + '@' + a.dataset.d;
  const subject = a.dataset.subject;
  a.href = 'mailto:' + addr + (subject ? '?subject=' + encodeURIComponent(subject) : '');
  if (!a.hasAttribute('data-keep')) a.textContent = addr;
}

// Same for the phone number: <a data-tel data-t="..."> holds it reversed and base64-encoded.
for (const a of document.querySelectorAll('[data-tel]')) {
  const num = [...new TextDecoder().decode(Uint8Array.from(atob(a.dataset.t), (c) => c.charCodeAt(0)))].reverse().join('');
  a.href = 'tel:' + num.replace(/[^\d+]/g, '');
  if (!a.hasAttribute('data-keep')) a.textContent = num;
}
