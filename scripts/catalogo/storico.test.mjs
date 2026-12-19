import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { elencaCataloghi } from './storico.mjs';

test('elencaCataloghi: only NNNN.pdf files, newest first, with url and size', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cataloghi-'));
  try {
    fs.writeFileSync(path.join(dir, '2025.pdf'), Buffer.alloc(2048));
    fs.writeFileSync(path.join(dir, '2026.pdf'), Buffer.alloc(5000));
    fs.writeFileSync(path.join(dir, 'bozza.pdf'), 'x');
    fs.writeFileSync(path.join(dir, '.gitkeep'), '');
    const r = elencaCataloghi(dir);
    assert.deepEqual(r.map((c) => c.anno), [2026, 2025]);
    assert.equal(r[0].url, '/cataloghi/2026.pdf');
    assert.equal(r[1].kb, 2);
    assert.equal(r[0].kb, 5);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('elencaCataloghi: missing folder gives an empty list', () => {
  assert.deepEqual(elencaCataloghi(path.join(os.tmpdir(), 'non-esiste-cataloghi-xyz')), []);
});

test('elencaCataloghi: sizes >= 1024 KB format mb with one decimal and Italian comma', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cataloghi-mb-'));
  try {
    fs.writeFileSync(path.join(dir, '2022.pdf'), Buffer.alloc(500));
    fs.writeFileSync(path.join(dir, '2023.pdf'), Buffer.alloc(1023 * 1024));
    fs.writeFileSync(path.join(dir, '2024.pdf'), Buffer.alloc(1024 * 1024));
    fs.writeFileSync(path.join(dir, '2025.pdf'), Buffer.alloc(Math.round(2.3 * 1024 * 1024)));
    fs.writeFileSync(path.join(dir, '2026.pdf'), Buffer.alloc(1023 * 1024 + 600));
    const r = elencaCataloghi(dir);
    assert.deepEqual(
      r.map(({ anno, kb, mb }) => ({ anno, kb, mb })),
      [
        { anno: 2026, kb: 1024, mb: '1,0' },
        { anno: 2025, kb: 2355, mb: '2,3' },
        { anno: 2024, kb: 1024, mb: '1,0' },
        { anno: 2023, kb: 1023, mb: null },
        { anno: 2022, kb: 1, mb: null },
      ],
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
