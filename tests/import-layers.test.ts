import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../game/js');

const LAYER_OF = {
  core: 0,
  data: 1,
  fishing: 2,
  economy: 2,
  fish: 3,
  characters: 3,
  world: 4,
  audio: 5,
  state: 6,
  ui: 7,
  photo: 8,
};

const ALLOWED_IMPORTS = {
  core: ['core'],
  data: ['core', 'data'],
  fishing: ['core', 'data', 'fishing'],
  economy: ['core', 'data', 'economy', 'fishing/catch-valuation.js'],
  fish: ['core', 'data', 'fishing', 'fish'],
  characters: ['core', 'data', 'fishing', 'characters'],
  world: ['core', 'data', 'fishing', 'fish', 'characters', 'world'],
  audio: ['core', 'audio'],
  state: ['core', 'data', 'fishing', 'economy', 'state'],
  ui: ['core', 'data', 'fishing', 'economy', 'fish', 'characters', 'world', 'state', 'ui'],
  photo: ['core', 'data', 'fishing', 'state', 'photo'],
};

const HUBS = new Set([
  'data/content-counts.js',
  'fishing/fishing-session.js',
  'world/scene-composer.js',
  'audio/sound-engine.js',
  'state/game-state.js',
  'ui/screen-router.js',
  'photo/scene-director.js',
]);

function walkJs(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkJs(full));
    else if (entry.name.endsWith('.js')) out.push(full);
  }
  return out;
}

function parseImports(file) {
  const src = fs.readFileSync(file, 'utf8');
  const results = [];
  const re = /(?:import|export)\s+[^'"]*?from\s+['"]([^'"]+)['"]/g;
  let m;
  while ((m = re.exec(src))) {
    const resolved = path.normalize(path.join(path.dirname(file), m[1]));
    results.push(path.relative(ROOT, resolved).replace(/\\/g, '/'));
  }
  return results;
}

describe('import-layers (§6.3 & §9.1)', () => {
  it('enforces strict top-down layer rules, hub isolation, and zero cycles across game/js/', () => {
    const files = walkJs(ROOT);
    const graph = new Map();

    for (const full of files) {
      const rel = path.relative(ROOT, full).replace(/\\/g, '/');
      const imports = parseImports(full);
      graph.set(rel, imports);

      if (rel === 'main.js') continue;
      const folder = rel.split('/')[0];
      const allowed = ALLOWED_IMPORTS[folder];
      assert.ok(allowed, `Unknown folder for layer rule: ${rel}`);
      assert.ok(folder in LAYER_OF);

      for (const imp of imports) {
        assert.ok(!HUBS.has(imp) || folder !== imp.split('/')[0], `${rel} imports its own hub ${imp}`);
        assert.notEqual(imp, 'main.js', `${rel} must not import main.js`);
        const impFolder = imp.split('/')[0];
        const ok = allowed.includes(impFolder) || allowed.includes(imp);
        assert.ok(ok, `Layer violation: ${rel} imports ${imp}`);
      }
    }

    // Cycle detection (DFS)
    const visiting = new Set();
    const visited = new Set();
    function dfs(node, stack) {
      if (visited.has(node)) return;
      assert.equal(visiting.has(node), false, `Import cycle detected: ${[...stack, node].join(' -> ')}`);
      visiting.add(node);
      for (const dep of graph.get(node) || []) {
        dfs(dep, [...stack, node]);
      }
      visiting.delete(node);
      visited.add(node);
    }
    for (const rel of graph.keys()) {
      dfs(rel, []);
    }
  });
});
