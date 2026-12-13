import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS_DIR = path.join(REPO, 'screenshots');
const EXPECTED = ['01-cover.jpg', '02-ledger.jpg', '03-shop.jpg', '04-frostlight.jpg'];

function readJpegDimensions(buf) {
  assert.equal(buf[0], 0xff);
  assert.equal(buf[1], 0xd8);
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) {
      i++;
      continue;
    }
    const marker = buf[i + 1];
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      const height = buf.readUInt16BE(i + 5);
      const width = buf.readUInt16BE(i + 7);
      return { width, height };
    }
    if (marker === 0xd8 || marker === 0xd9 || marker === 0x00 || (marker >= 0xd0 && marker <= 0xd7)) {
      i += 2;
      continue;
    }
    const segLen = buf.readUInt16BE(i + 2);
    i += 2 + segLen;
  }
  throw new Error('No JPEG SOF marker found');
}

describe('screenshots (§8.4 & §9.3)', () => {
  it('contains exact 4 1280x800 JPEGs under byte caps', () => {
    const files = fs.readdirSync(SHOTS_DIR).sort();
    assert.deepEqual(files, [...EXPECTED].sort());

    let totalBytes = 0;
    for (const name of EXPECTED) {
      const p = path.join(SHOTS_DIR, name);
      const buf = fs.readFileSync(p);
      assert.ok(buf.length <= 235_000, `${name} exceeds 235,000 bytes: ${buf.length}`);
      totalBytes += buf.length;
      const dims = readJpegDimensions(buf);
      assert.deepEqual(dims, { width: 1280, height: 800 }, `${name} wrong dimensions`);
    }
    assert.ok(totalBytes <= 900_000, `Total screenshot bytes exceed 900,000: ${totalBytes}`);
  });
});
