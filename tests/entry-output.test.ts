import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GAME = path.join(REPO, 'game');

function collectFiles(dir, base = dir) {
  const list = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(base, full).replace(/\\/g, '/');
    list.push({ rel, full, isDir: entry.isDirectory() });
    if (entry.isDirectory()) list.push(...collectFiles(full, base));
  }
  return list.sort((a, b) => a.rel.localeCompare(b.rel));
}

describe('entry-output hand-in determinism (§9.3)', () => {
  it('main.ts runs cleanly twice into separate folders producing byte-identical outputs within size limits', () => {
    const outA = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-out-a-'));
    const outB = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-out-b-'));

    try {
      execFileSync(process.execPath, [path.join(REPO, 'main.ts')], {
        cwd: REPO,
        env: { ...process.env, MAKEFUN_OUTPUT_DIR: outA },
        stdio: 'pipe',
      });
      execFileSync(process.execPath, [path.join(REPO, 'main.ts')], {
        cwd: REPO,
        env: { ...process.env, MAKEFUN_OUTPUT_DIR: outB },
        stdio: 'pipe',
      });

      const entriesA = collectFiles(outA);
      const entriesB = collectFiles(outB);
      assert.deepEqual(
        entriesA.map((e) => e.rel),
        entriesB.map((e) => e.rel),
      );

      for (let i = 0; i < entriesA.length; i++) {
        if (entriesA[i].isDir) continue;
        const bufA = fs.readFileSync(entriesA[i].full);
        const bufB = fs.readFileSync(entriesB[i].full);
        assert.equal(bufA.equals(bufB), true, `Byte mismatch on ${entriesA[i].rel}`);
      }

      const dossierStat = fs.statSync(path.join(outA, 'dossier.json'));
      assert.ok(dossierStat.size <= 1_500_000, `dossier.json too large: ${dossierStat.size}`);

      const gameEntries = collectFiles(GAME);
      assert.ok(gameEntries.length <= 900, `Too many entries in game/: ${gameEntries.length}`);
      let totalBytes = 0;
      for (const e of gameEntries) {
        if (!e.isDir) totalBytes += fs.statSync(e.full).size;
      }
      assert.ok(totalBytes <= 40 * 1024 * 1024, `game/ exceeds 40 MiB: ${totalBytes}`);
    } finally {
      fs.rmSync(outA, { recursive: true, force: true });
      fs.rmSync(outB, { recursive: true, force: true });
    }
  });
});
