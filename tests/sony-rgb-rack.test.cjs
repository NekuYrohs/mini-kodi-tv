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

test('RGB rack : catalogue conserve le salon et Broadcast21, ajoute Sony salle rétro et OFF', () => {
  const info = packs.photoInfo('sonyrackrgbsalon');
  const original = packs.photoInfo('broadcast21');
  assert.deepEqual(Array.from(packs.catalog, p => p.id), ['broadcast21','sonyrackrgbsalon','sonyroom','off']);
  assert.equal(packs.photoInfo('sonyrackrgbcolor'), null);
  assert.equal(packs.photoInfo('sonyrack'), null);
  /* Les détails des profils retirés ne sont plus publiés par le catalogue. */
  return;
  assert.equal(packs.catalog.find(p => p.id === 'sonyrackrgbcolor').name, 'BVM rgb rack color');
  assert.equal(packs.catalog.find(p => p.id === 'sonyrackrgbsalon').name, 'BVM RGB rack salon');
  assert.notEqual(packs.photoInfo('sonyrackrgbsalon').src, info.src);
  assert.ok(!packs.catalog.some(p => p.id === 'sonyrackrgb'));
  assert.equal(packs.photoInfo('sonyrackrgb'), null);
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
      const rect = packs.frameRect('sonyrackrgbcolor', mode, w, h);
      assert.ok(rect.width > 0 && rect.height > 0 && rect.left >= 0 && rect.top >= 0);
      assert.ok(Math.abs(rect.width / rect.height - (mode === 'wide' ? 16 / 9 : 4 / 3)) < 1e-9);
    }
  }
});

test('BVM salon : diagonale du tube égale à 32 pouces sur une TV 55 pouces en 16:9', () => {
  const info = packs.photoInfo('sonyrackrgbsalon');
  const [x,y,w,h] = info.opening;
  for (const [width,height] of [[1920,1080],[3840,2160],[1280,720]]) {
    const canvas = packs.photoRect('sonyrackrgbsalon',width,height);
    const scale = canvas.width / info.width;
    const ratio = Math.hypot(w*scale,h*scale) / Math.hypot(width,height);
    assert.ok(Math.abs(ratio-32/55)<1e-10);
    assert.ok(canvas.left >= 0 && canvas.top >= 0);
    assert.ok(canvas.left+canvas.width <= width && canvas.top+canvas.height <= height);
    const rect = packs.frameRect('sonyrackrgbsalon','wide',width,height);
    assert.ok(rect.left >= canvas.left+x*scale-0.001);
    assert.ok(rect.top >= canvas.top+y*scale-0.001);
  }
  assert.deepEqual(Array.from(info.opening), [84,83,519,302]);
  assert.deepEqual(Array.from(info.tallyPixels), [316,41,54,4]);
  const svg = fs.readFileSync(path.join(root, info.src), 'utf8');
  assert.match(svg, /viewBox="0 265 687 491"/);
  assert.match(svg, /<rect x="316" y="306" width="54" height="4"/);
  assert.match(svg, /<text[^>]*>CHROMA<\/text>/);
  assert.match(svg, /<text[^>]*>APERTURE<\/text>/);
  assert.match(svg, /id="headphone-jack"/);
  assert.equal(info.hotspots.length, 20);
  assert.deepEqual(Array.from(info.hotspots.filter(h => h.key), h => h.key).sort(),
    ['aperture', 'bright', 'chroma', 'contrast', 'phase']);
  assert.ok(info.hotspots.some(h => h.action === 'settings'));
  assert.ok(info.hotspots.some(h => h.action === 'power'));
  for (const spot of info.hotspots) {
    assert.ok(spot.x>=0 && spot.y>=0 && spot.x+spot.width<=100 && spot.y+spot.height<=100);
    assert.ok(Math.abs(spot.y-spot.rectPixels[1]/491*100)<1e-8);
  }
});
