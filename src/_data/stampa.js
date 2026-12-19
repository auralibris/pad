// Build-time metadata for the printable PDF catalogue (annual year and formatted build date).
const OGGI_FORMAT = new Intl.DateTimeFormat('it-IT', {
  timeZone: 'Europe/Rome',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

module.exports = function () {
  const raw = process.env.CATALOGO_ANNO?.trim();
  const anno = raw && /^\d{4}$/.test(raw) ? Number(raw) : null;
  const oggi = OGGI_FORMAT.format(new Date());
  return { anno, oggi };
};
