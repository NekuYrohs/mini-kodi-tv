'use strict';

// Contrat pur du module CRT : aucun DOM réel, lecteur média ou effet réseau.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const sourcePath = path.join(root, 'crt-packs.js');

function loadCrtPacks() {
  assert.ok(fs.existsSync(sourcePath), 'crt-packs.js doit être livré avec le module CRT');
  const context = { window: {}, document: {}, console, setTimeout, clearTimeout };
  vm.runInNewContext(fs.readFileSync(sourcePath, 'utf8'), context, { filename: sourcePath });
  assert.ok(context.window.CrtPacks, 'le module expose window.CrtPacks');
  return context.window.CrtPacks;
}

function rectEdges(rect) {
  const left = rect.left === undefined ? rect.x : rect.left;
  const top = rect.top === undefined ? rect.y : rect.top;
  const width = rect.width;
  const height = rect.height;
  assert.ok(Number.isFinite(left) && Number.isFinite(top), 'position de rectangle finie');
  assert.ok(Number.isFinite(width) && Number.isFinite(height), 'dimensions finies');
  return { left, top, width, height };
}

test('le module expose dix packs distincts et conserve legacy comme préférence initiale', () => {
  const crt = loadCrtPacks();
  assert.equal(typeof crt.create, 'function');
  assert.equal(typeof crt.normalize, 'function');
  assert.equal(typeof crt.frameRect, 'function');
  const expected = ['legacy', 'off', 'bvm32', 'bvm24', 'regie', 'megaview', 'clean'];
  const catalogIds = Array.isArray(crt.catalog)
    ? crt.catalog.map(item => typeof item === 'string' ? item : item.id)
    : Object.keys(crt.catalog || {});
  for (const id of expected) assert.ok(catalogIds.includes(id), `pack catalogue ${id}`);
  assert.equal(new Set(catalogIds).size, catalogIds.length, 'identifiants uniques');
  assert.equal(crt.normalize(null).pack, 'legacy', 'le pack historique reste le défaut');
});

test('normalisation valide les modes, intensité, pitch, masque, entrée et tone', () => {
  const crt = loadCrtPacks();
  assert.deepEqual(JSON.parse(JSON.stringify(crt.normalize(null))), {
    pack: 'legacy', mode: 'wide', intensity: 22, pitch: 3,
    mask: 'aperture', input: 'SDI 1', tone: true
  });
  const normalized = crt.normalize({ pack: 'megaview', mode: 'classic', intensity: 35,
    pitch: 2, mask: 'shadow', input: 'HDMI', tone: false });
  assert.equal(normalized.pack, 'megaview');
  assert.equal(normalized.mode, 'classic');
  assert.equal(normalized.intensity, 35);
  assert.equal(normalized.pitch, 2);
  assert.equal(normalized.mask, 'shadow');
  assert.equal(normalized.input, 'HDMI');
  assert.equal(normalized.tone, false);
  const malformed = crt.normalize({ pack: 'not-a-pack', mode: 'ultrawide', intensity: 999,
    pitch: 99, mask: 'noise', input: 'SCART 9', tone: 'yes' });
  assert.equal(malformed.pack, 'legacy');
  assert.equal(malformed.mode, 'wide');
  assert.ok(malformed.intensity >= 0 && malformed.intensity <= 35);
  assert.ok(malformed.pitch === 2 || malformed.pitch === 3);
  assert.ok(['aperture', 'shadow', 'off'].includes(malformed.mask));
  assert.ok(['SDI 1', 'SDI 2', 'HDMI', 'RGB'].includes(malformed.input));
  assert.equal(typeof malformed.tone, 'boolean');
  for (const intensity of [-50, 0, 1, 22, 35, 90]) {
    const result = crt.normalize({ intensity });
    assert.ok(result.intensity >= 0 && result.intensity <= 35);
    if (intensity < 0) assert.equal(result.intensity, 0);
    if (intensity > 35) assert.equal(result.intensity, 35);
  }
});

test('géométrie wide est bornée à tous les formats et clean occupe le viewport entier', () => {
  const crt = loadCrtPacks();
  for (const width of [1280, 1920, 3840]) {
    const height = Math.round(width * 9 / 16);
    const wide = rectEdges(crt.frameRect('bvm32', 'wide', width, height));
    assert.ok(wide.left >= 0 && wide.top >= 0);
    assert.ok(wide.left + wide.width <= width + 1);
    assert.ok(wide.top + wide.height <= height + 1);
    assert.ok(width - wide.width <= 80, `bordures horizontales contenues à ${width}px`);
    assert.ok(height - wide.height <= 80, `bordures verticales contenues à ${width}px`);
    const clean = rectEdges(crt.frameRect('clean', 'wide', width, height));
    assert.deepEqual(clean, { left: 0, top: 0, width, height });
  }
});

test('géométrie classic respecte un 4:3 centré sans dépassement ni distorsion', () => {
  const crt = loadCrtPacks();
  for (const [width, height] of [[1280, 720], [1920, 1080], [3840, 2160], [1024, 768]]) {
    const r = rectEdges(crt.frameRect('bvm24', 'classic', width, height));
    assert.ok(r.left >= -0.01 && r.top >= -0.01);
    assert.ok(r.left + r.width <= width + 0.01);
    assert.ok(r.top + r.height <= height + 0.01);
    assert.ok(Math.abs(r.width / r.height - 4 / 3) < 0.005, 'ratio image classique 4:3');
    assert.ok(Math.abs((r.left + r.width / 2) - width / 2) < 0.01, 'centrage horizontal');
    assert.ok(Math.abs((r.top + r.height / 2) - height / 2) < 0.01, 'centrage vertical');
  }
});

test('le catalogue de styles CRT ne dépend pas de WebGL et évite les filtres empilés', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.doesNotMatch(html, /WebGLRenderingContext|webgl2?/i);
  assert.ok(fs.existsSync(sourcePath));
  const source = fs.readFileSync(sourcePath, 'utf8');
  assert.doesNotMatch(source, /filter\s*\+=|filter\s*\+\=/i, 'les mises à jour ne concatènent pas les filtres');
});

// Nouveaux moniteurs 4:3 : les contrats historiques ci-dessus restent inchangés.
test('les trois moniteurs 4:3 complètent le catalogue et studio ne pollue jamais normalize', () => {
  const crt = loadCrtPacks();
  const ids = crt.catalog.map(item => typeof item === 'string' ? item : item.id);
  assert.equal(ids.length, 10);
  for (const pack of ['bvm20', 'pvm20', 'kv29']) {
    assert.ok(ids.includes(pack), pack);
    for (const mode of ['wide', 'classic']) {
      const cfg = { pack, mode, intensity: 25, pitch: 2, mask: 'off', input: 'RGB', tone: false };
      assert.deepEqual(JSON.parse(JSON.stringify(crt.normalize({ ...cfg, phase: 30, chroma: 175, bright: 120 }))), cfg);
    }
  }
  const old = { pack: 'bvm24', mode: 'wide', intensity: 11, pitch: 3, mask: 'shadow', input: 'HDMI', tone: false };
  assert.deepEqual(JSON.parse(JSON.stringify(crt.normalize({ ...old, studio: { phase: 15 } }))), old);
});

test('les trois nouveaux châssis réservent un panneau bas et une grande image ajustée en 16:9 ou 4:3', () => {
  const crt = loadCrtPacks();
  const width = 1920, height = 1080;
  const previous = rectEdges(crt.frameRect('bvm32', 'wide', width, height));
  for (const pack of ['bvm20', 'pvm20', 'kv29']) for (const [mode, ratio] of [['wide', 16 / 9], ['classic', 4 / 3]]) {
    const r = rectEdges(crt.frameRect(pack, mode, width, height));
    assert.ok(r.left >= 0 && r.top >= 0 && r.left + r.width <= width && r.top + r.height <= height, pack + '/' + mode);
    assert.ok(Math.abs(r.width / r.height - ratio) < .00001, pack + '/' + mode + ' ratio');
    assert.ok(Math.abs(r.left + r.width / 2 - width / 2) < .01, 'image centrée horizontalement');
    assert.ok(height - r.top - r.height > r.top, 'panneau inférieur plus haut que le bord supérieur');
    assert.ok(r.height > height * .65, 'image utilisable, sans vignette minuscule');
    if (mode === 'wide') assert.ok(r.left > previous.left, 'nouveau châssis plus large que le pack HD historique');
  }
});

test('les cinq anciens packs pro conservent exactement leurs rectangles wide et classic', () => {
  const crt = loadCrtPacks();
  const width = 1280, height = 720, border = 25;
  for (const pack of ['bvm32', 'bvm24', 'regie', 'megaview', 'clean']) {
    const clean = pack === 'clean';
    const wide = clean ? { left: 0, top: 0, width, height, border: 0 } :
      { left: border, top: border, width: width - 2 * border, height: height - 2 * border, border };
    assert.deepEqual(JSON.parse(JSON.stringify(crt.frameRect(pack, 'wide', width, height))), wide, pack + '/wide');
    const classicHeight = clean ? height : height - 2 * border;
    const classicWidth = classicHeight * 4 / 3;
    const r = crt.frameRect(pack, 'classic', width, height);
    assert.ok(Math.abs(r.left - (width - classicWidth) / 2) < .00001, pack + '/classic left');
    assert.equal(r.top, clean ? 0 : border);
    assert.equal(r.width, classicWidth); assert.equal(r.height, classicHeight); assert.equal(r.border, clean ? 0 : border);
  }
});
