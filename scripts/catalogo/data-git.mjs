// Fallback sale date lookup using git history (Italian local time).
import { execFileSync } from 'node:child_process';

const SOLD_STATUS_REGEX = '^stato:[[:space:]]*[\'"]?venduto[\'"]?[[:space:]]*$';

const ROME_DATE_PARTS = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Europe/Rome',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function formatDateRome(epochSeconds) {
  const parts = ROME_DATE_PARTS.formatToParts(new Date(epochSeconds * 1000));
  const byType = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${byType.year}-${byType.month}-${byType.day}`;
}

// Return YYYY-MM-DD (Europe/Rome) of the most recent commit touching a sold status line,
// or null if git is unavailable, the file is untracked, or no matching commit exists.
export function dataCambioStato(file, cwd = process.cwd()) {
  try {
    const out = execFileSync(
      'git',
      ['log', '-1', '--format=%ct', `-G${SOLD_STATUS_REGEX}`, '--', file],
      { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    ).trim();
    if (!out) return null;
    const epochSeconds = Number(out);
    if (!Number.isFinite(epochSeconds)) return null;
    return formatDateRome(epochSeconds);
  } catch {
    return null;
  }
}
