'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const window = {};
vm.runInNewContext(fs.readFileSync(path.join(root, 'crt-packs.js'), 'utf8'), {window});
const packs = window.CrtPacks;

test('RGB rack : identité distincte et fenêtre alignée sur le dessin fourni', () => {
  const info = packs.photoInfo('sonyrackrgb');
  const original = packs.photoInfo('sonyrack');
  assert.equal(packs.catalog.find(p => p.id === 'sonyrackrgbcolor').name, 'BVM rgb rack color');
  assert.equal(packs.photoInfo('sonyrackrgbcolor').src, info.src);
  assert.equal(packs.catalog.find(p => p.id === 'sonyrackrgb').name, 'Sony BVM RGB rack');
  assert.match(original.src, /rack\.png$/);
  assert.notEqual(info.src, original.src);
  const svg = fs.readFileSync(path.join(root, info.src), 'utf8');
  assert.match(svg, /viewBox="0 240 687 541"/);
  assert.match(svg, /<rect x="84" y="348" width="519" height="302" fill="#000"\/>/);
  assert.deepEqual(Array.from(info.opening), [84, 108, 519, 302]);
  assert.match(svg, /aria-label="SONY"/);
  assert.doesNotMatch(svg, /fill="url\(#rgb\)"/);
  assert.equal(info.hotspots.length, 19);
  assert.deepEqual(Array.from(info.hotspots.filter(h => h.key), h => h.key).sort(),
    ['bright', 'chroma', 'contrast', 'phase']);
  for (const h of info.hotspots) {
    assert.ok(h.x >= 0 && h.y >= 0 && h.x + h.width <= 100 && h.y + h.height <= 100);
  }
  for (const [w, h] of [[1920, 1080], [1280, 720], [390, 844], [844, 390]]) {
    for (const mode of ['wide', 'classic']) {
      const rect = packs.frameRect('sonyrackrgb', mode, w, h);
      assert.ok(rect.width > 0 && rect.height > 0 && rect.left >= 0 && rect.top >= 0);
      assert.ok(Math.abs(rect.width / rect.height - (mode === 'wide' ? 16 / 9 : 4 / 3)) < 1e-9);
    }
  }
});
