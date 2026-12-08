// The photo-chapters counter ("01 / 03", written by the kit) is shown in Roman numerals ("I / III").
const roman = (n) => {
  const t = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let r = '';
  for (const [v, s] of t) while (n >= v) { r += s; n -= v; }
  return r;
};
const fix = (el) => {
  const m = /^\s*(\d+)\s*\/\s*(\d+)\s*$/.exec(el.textContent);
  if (m) el.textContent = `${roman(+m[1])} / ${roman(+m[2])}`;
};
for (const sec of document.querySelectorAll('[data-moment="photo-chapters"]')) {
  const run = () => sec.querySelectorAll('.mo-ph__count').forEach(fix);
  new MutationObserver(run).observe(sec, { subtree: true, childList: true, characterData: true });
  run();
}
