import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { dataCambioStato } from './data-git.mjs';

function git(cwd, args, env = {}) {
  execFileSync('git', args, {
    cwd,
    env: { ...process.env, ...env },
    stdio: 'pipe',
  });
}

function initTempRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aura-libris-git-'));
  git(dir, ['init']);
  git(dir, ['config', 'user.name', 'Test User']);
  git(dir, ['config', 'user.email', 'test@example.com']);
  git(dir, ['config', 'commit.gpgsign', 'false']);
  return dir;
}

function commitFile(dir, name, content, message, isoDate) {
  fs.writeFileSync(path.join(dir, name), content, 'utf8');
  git(dir, ['add', name]);
  git(dir, ['commit', '-m', message], {
    GIT_AUTHOR_DATE: isoDate,
    GIT_COMMITTER_DATE: isoDate,
  });
}

test('dataCambioStato: returns Rome date of the commit that set stato to venduto', () => {
  const dir = initTempRepo();
  try {
    commitFile(
      dir,
      'libro.md',
      '---\nautore: Mattioli\nstato: disponibile\n---\n',
      'Add available book',
      '2025-06-10T10:00:00Z',
    );
    commitFile(
      dir,
      'libro.md',
      '---\nautore: Mattioli\nstato: venduto\n---\n',
      'Mark book sold at 00:30 Rome time on Jan 1 2026',
      '2025-12-31T23:30:00Z',
    );
    commitFile(
      dir,
      'libro.md',
      '---\nautore: Mattioli\nstato: venduto\nordine: 5\n---\n',
      'Edit unrelated field later',
      '2026-02-15T12:00:00Z',
    );

    assert.equal(dataCambioStato('libro.md', dir), '2026-01-01');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('dataCambioStato: handles quoted venduto value, never-sold files, and untracked files', () => {
  const dir = initTempRepo();
  try {
    commitFile(
      dir,
      'quotato.md',
      '---\nautore: Bembo\nstato: "venduto"\n---\n',
      'Mark book sold with quotes',
      '2026-07-04T15:00:00Z',
    );
    commitFile(
      dir,
      'mai-venduto.md',
      '---\nautore: Bembo\nstato: disponibile\n---\n',
      'Add available book',
      '2026-01-10T10:00:00Z',
    );
    fs.writeFileSync(
      path.join(dir, 'non-tracciato.md'),
      '---\nautore: Bembo\nstato: venduto\n---\n',
      'utf8',
    );

    assert.equal(dataCambioStato('quotato.md', dir), '2026-07-04');
    assert.equal(dataCambioStato('mai-venduto.md', dir), null);
    assert.equal(dataCambioStato('non-tracciato.md', dir), null);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('dataCambioStato: returns null outside a git repository', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aura-libris-nogit-'));
  try {
    fs.writeFileSync(path.join(dir, 'libro.md'), '---\nstato: venduto\n---\n', 'utf8');
    assert.equal(dataCambioStato('libro.md', dir), null);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
