import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GAME = path.join(REPO, 'game');

function walkAll(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const lstat = fs.lstatSync(full);
    assert.equal(lstat.isSymbolicLink(), false, `Symlink forbidden in game/: ${full}`);
    if (lstat.isDirectory()) out.push(...walkAll(full));
    else out.push(full);
  }
  return out;
}

describe('offline-references & static safety rules (§9.3)', () => {
  it('verifies zero external URLs, valid imports/assets, no bold/fake weights, no <13px fonts, no eval/timers', () => {
    const files = walkAll(GAME);
    const textExts = new Set(['.html', '.js', '.css', '.json']);

    for (const full of files) {
      const ext = path.extname(full);
      if (!textExts.has(ext)) continue;
      const rel = path.relative(GAME, full).replace(/\\/g, '/');
      const src = fs.readFileSync(full, 'utf8');

      // 1. Offline / zero network
      for (const bad of ['http:', 'https:', '//fonts.', 'cdn', '@import', 'eval(', 'new Function', 'document.cookie']) {
        assert.equal(src.includes(bad), false, `Forbidden string "${bad}" in ${rel}`);
      }

      // 2. HTML src/href references
      if (ext === '.html') {
        const attrRe = /(?:src|href)=['"]([^'"]+)['"]/g;
        let m;
        while ((m = attrRe.exec(src))) {
          if (m[1].startsWith('data:')) continue;
          const target = path.resolve(path.dirname(full), m[1]);
          assert.equal(fs.existsSync(target), true, `Missing asset in ${rel}: ${m[1]}`);
        }
      }

      // 3. CSS checks
      if (ext === '.css') {
        const urlRe = /url\(([^)]+)\)/g;
        let m;
        while ((m = urlRe.exec(src))) {
          const clean = m[1].trim().replace(/^['"]|['"]$/g, '');
          if (clean.startsWith('data:')) continue;
          const target = path.resolve(path.dirname(full), clean);
          assert.equal(fs.existsSync(target), true, `Missing CSS url() in ${rel}: ${clean}`);
        }
        assert.equal(/font-weight\s*:\s*(?:700|bold|bolder)/i.test(src), false, `Forbidden bold font-weight in ${rel}`);
        const sizeRe = /font-size\s*:\s*(\d+(?:\.\d+)?)px/g;
        let sm;
        while ((sm = sizeRe.exec(src))) {
          assert.ok(Number(sm[1]) >= 13, `Font size below 13px in ${rel}: ${sm[1]}px`);
        }
      }

      // 4. tokens.css specific font rules
      if (rel === 'styles/tokens.css') {
        assert.ok(src.includes('font-synthesis: none'), 'tokens.css missing font-synthesis: none');
        const faces = src.match(/@font-face\s*\{/g) || [];
        assert.equal(faces.length, 5, `tokens.css must have 5 @font-face rules, got ${faces.length}`);
      }

      // 5. JS checks
      if (ext === '.js') {
        // Every relative import points to existing file
        const impRe = /(?:from\s+|import\s*\()['"](\.[^'"]+)['"]/g;
        let im;
        while ((im = impRe.exec(src))) {
          const target = path.resolve(path.dirname(full), im[1]);
          assert.equal(fs.existsSync(target), true, `Missing JS import in ${rel}: ${im[1]}`);
        }

        // No word 'bold' anywhere in JS files, no font-weight 700/bolder in strings
        assert.equal(/\bbold\b/.test(src), false, `Forbidden word "bold" in ${rel}`);
        assert.equal(/\bbolder\b/i.test(src), false, `Forbidden word "bolder" in ${rel}`);

        // Every canvas .font assignment must call canvasFont(
        const lines = src.split('\n');
        lines.forEach((line, idx) => {
          if (/\.font\s*=/.test(line)) {
            assert.ok(line.includes('canvasFont('), `Canvas .font without canvasFont() at ${rel}:${idx + 1}`);
          }
        });

        // No setTimeout/setInterval/Date.now/Math.random outside ui/ (with two documented exceptions)
        const outsideUi = !rel.startsWith('js/ui/');
        if (outsideUi) {
          if (rel !== 'js/core/font-loader.js') {
            assert.equal(/\bsetTimeout\s*\(/.test(src), false, `Forbidden setTimeout in ${rel}`);
          }
          assert.equal(/\bsetInterval\s*\(/.test(src), false, `Forbidden setInterval in ${rel}`);
          assert.equal(/\bDate\.now\s*\(/.test(src), false, `Forbidden Date.now in ${rel}`);
          if (rel !== 'js/main.js') {
            assert.equal(/\bMath\.random\s*\(/.test(src), false, `Forbidden Math.random in ${rel}`);
          }
        }
      }
    }
  });
});
