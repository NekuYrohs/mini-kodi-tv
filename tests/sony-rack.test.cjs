'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const folder = path.join(root, 'assets/crt-overlays/sony-rack-user');
const read = name => fs.readFileSync(path.join(folder, name));
const geometry = () => JSON.parse(read('geometry.json'));
const plain = value => JSON.parse(JSON.stringify(value));
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
// Empreinte calculée sur les octets du JPEG fourni, sans rouvrir l’image.
const SOURCE_SHA256 = '9f4d6133f83adfdde7c4730e0545b809e50467eeae20a7115111d733ca4828c7';
const VIEWPORTS = [[1920, 1080], [3840, 2160], [1280, 720], [390, 844], [844, 390]];
const close = (actual, expected, label = '') => assert.ok(Number.isFinite(actual)
  && Math.abs(actual - expected) < .001, `${label}: ${actual} != ${expected}`);
function library() {
  const window = {};
  vm.runInNewContext(fs.readFileSync(path.join(root, 'crt-packs.js'), 'utf8'), {window});
  return window.CrtPacks;
}
function stringValues(value) {
  if (typeof value === 'string') return [value];
  if (!value || typeof value !== 'object') return [];
  return Object.values(value).flatMap(stringValues);
}
function nativeCanvas(info, width, height) {
  const scale = Math.min(width / info.width, height / info.height);
  return {left: (width - info.width * scale) / 2, top: (height - info.height * scale) / 2,
    width: info.width * scale, height: info.height * scale, scale};
}

test('Sony rack : JPEG utilisateur conservé octet pour octet, dérivé PNG RGBA 1376×768 et hash documenté', () => {
  const original = read('original.jpg'), derived = read('rack.png'), g = geometry();
  const validation = JSON.parse(read('validation.json'));
  assert.equal(original.subarray(0, 2).toString('hex'), 'ffd8', 'véritable source JPEG');
  assert.equal(sha(original), SOURCE_SHA256, 'archive identique à 1796444295039.jpg');
  assert.equal(derived.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(derived.subarray(12, 16).toString('ascii'), 'IHDR');
  assert.equal(derived.readUInt32BE(16), 1376); assert.equal(derived.readUInt32BE(20), 768);
  assert.equal(derived[24], 8, 'profondeur 8 bits'); assert.equal(derived[25], 6, 'RGBA');
  assert.notEqual(sha(derived), SOURCE_SHA256, 'le dérivé ne remplace pas le JPEG original');
  // Le nom des champs de provenance n’est pas imposé au producteur des assets.
  const hashes = stringValues({geometry: g, validation});
  assert.ok(hashes.includes(SOURCE_SHA256), 'hash de la source référencé dans les preuves');
  assert.ok(hashes.includes(sha(derived)), 'hash du PNG livré référencé dans les preuves');
  if (g.provenance && g.provenance.originalSha256 !== undefined)
    assert.equal(g.provenance.originalSha256, SOURCE_SHA256);
  if (validation.ok !== undefined) assert.equal(validation.ok, true);
});

test('Sony rack : photoInfo reprend la géométrie livrée, sans inventer un modèle exact ni élargir normalize', () => {
  const c = library(), g = geometry(), info = c.photoInfo('sonyrack');
  assert.equal(c.photoPack('sonyrack'), true);
  assert.ok(info, 'métadonnées photo présentes');
  assert.equal(info.src, 'assets/crt-overlays/sony-rack-user/rack.png');
  assert.deepEqual([info.width, info.height], [1376, 768]);
  for (const key of ['width', 'height', 'opening', 'screenPathPixels', 'hotspots'])
    assert.deepEqual(plain(info[key]), g[key], key + ' identique au manifeste, coordonnées non recodées');
  assert.equal(info.opening.length, 4);
  const [x, y, width, height] = info.opening;
  assert.ok(info.opening.every(Number.isFinite) && x >= 0 && y >= 0 && width > 0 && height > 0
    && x + width <= info.width && y + height <= info.height, 'ouverture sûre native bornée');
  assert.ok(info.screenPathPixels.length >= 4, 'contour natif réel, non vide');
  for (const point of info.screenPathPixels) {
    assert.equal(point.length, 2); assert.ok(point.every(Number.isFinite));
    assert.ok(point[0] >= 0 && point[0] <= info.width && point[1] >= 0 && point[1] <= info.height);
  }
  const entry = c.catalog.find(item => item.id === 'sonyrack');
  assert.equal(entry.name, 'Sony BVM — rack fourni');
  assert.doesNotMatch([entry.name, entry.label, info.model || '', g.model || ''].join(' '), /BVM-D32/i,
    'le modèle exact n’est pas garanti par cette photo');
  const expected = {pack: 'sonyrack', mode: 'classic', intensity: 13, pitch: 3,
    mask: 'off', input: 'RGB', tone: false};
  assert.deepEqual(plain(c.normalize({...expected, photo: true, opening: [0, 0, 1, 1],
    aperture: 90, volume: 5, monitor: {power: false}})), expected, 'contrat CRT à sept clés inchangé');
  assert.equal(c.normalize(null).pack, 'legacy');
  assert.equal(info.bezelMask, undefined);
  assert.equal(c.photoMaskRect('sonyrack', 'wide', 1920, 1080), null, 'pas de masque additionnel inventé');
});

test('Sony rack : 16 boutons, quatre molettes et afficheur de réglages, actions locales et zones normalisées bornées', () => {
  const info = library().photoInfo('sonyrack'), hotspots = info.hotspots;
  assert.equal(hotspots.length, 21, 'seulement les 20 commandes et l’afficheur');
  assert.deepEqual(Array.from(hotspots.filter(h => h.key), h => h.key).sort(),
    ['bright', 'chroma', 'contrast', 'phase']);
  assert.equal(hotspots.filter(h => h.action).length, 17);
  const allowed = ['settings', 'close', 'format', 'wide', 'classic', 'scan', 'underscan',
    'hv', 'blue', 'mono', 'power', 'source-smpte', 'source-info', 'source-live', 'reset'];
  for (const h of hotspots) {
    assert.notEqual(Boolean(h.key), Boolean(h.action), 'action OU potentiomètre');
    if (h.action) assert.ok(allowed.includes(h.action), h.action + ' commande exclusivement locale');
    assert.ok(['x', 'y', 'width', 'height'].every(key => Number.isFinite(h[key])));
    assert.ok(h.x >= 0 && h.y >= 0 && h.width > 0 && h.height > 0
      && h.x + h.width <= 100.00001 && h.y + h.height <= 100.00001, 'zone bornée');
    assert.equal(typeof h.label, 'string'); assert.ok(h.label.trim(), 'nom accessible non vide');
    assert.doesNotMatch(h.label, /BVM-D32/i, 'aucune identification exacte garantie');
    if (h.rectPixels) {
      assert.equal(h.rectPixels.length, 4);
      for (const [index, key] of ['x', 'y', 'width', 'height'].entries())
        close(h[key], h.rectPixels[index] / (index % 2 ? info.height : info.width) * 100, h.label + '/' + key);
    }
  }
  for (const action of ['power', 'settings', 'source-live', 'source-smpte', 'source-info'])
    assert.ok(hotspots.some(h => h.action === action), action + ' disponible');
  assert.ok(!hotspots.some(h => ['aperture', 'volume'].includes(h.key) || h.action === 'mask'));
});

test('Sony rack : les photos gardent leur ratio natif en contain centré sur cinq tailles', () => {
  const c = library(), photos = Array.from(c.catalog).filter(item => c.photoPack(item.id));
  assert.equal(photos.length, 16); assert.deepEqual(photos.slice(-3).map(p => p.id), ['sonyrack', 'sonyrackrgbcolor', 'sonyrackrgbsalon']);
  for (const pack of photos) {
    const info = c.photoInfo(pack.id), bytes = fs.readFileSync(path.join(root, info.src));
    if (pack.id === 'kv29') {
      assert.match(bytes.toString(), /viewBox="0 0 1280 1000"/);
    } else if (['sonyrackrgbcolor', 'sonyrackrgbsalon'].includes(pack.id)) {
      assert.match(bytes.toString(), pack.id === 'sonyrackrgbsalon' ? /viewBox="0 265 687 491"/ : /viewBox="0 240 687 541"/);
    } else {
      assert.equal(bytes.readUInt32BE(16), info.width, pack.id + ' largeur native du fichier');
      assert.equal(bytes.readUInt32BE(20), info.height, pack.id + ' hauteur native du fichier');
    }
    if (pack.id === 'broadcast21') continue; // Le calage du studio est couvert dans broadcast21.test.cjs.
    for (const [width, height] of VIEWPORTS) {
      const actual = c.photoRect(pack.id, width, height), expected = nativeCanvas(info, width, height);
      if (pack.id === 'sonyrackrgbsalon') {
        expected.scale = Math.min(expected.scale, Math.hypot(width, height) * 32 / 55 / Math.hypot(info.opening[2], info.opening[3]));
        expected.width = info.width * expected.scale; expected.height = info.height * expected.scale;
        expected.left = (width - expected.width) / 2; expected.top = (height - expected.height) / 2;
      }
      assert.deepEqual(Object.keys(actual).sort(), ['height', 'left', 'top', 'width']);
      for (const key of ['left', 'top', 'width', 'height']) close(actual[key], expected[key], pack.id + '/' + key);
      close(actual.width / actual.height, info.width / info.height, pack.id + ' ratio non étiré');
      assert.ok(actual.left >= -.001 && actual.top >= -.001 && actual.left + actual.width <= width + .001
        && actual.top + actual.height <= height + .001, pack.id + ' sans crop');
      if (pack.id !== 'sonyrackrgbsalon')
        assert.ok(Math.abs(actual.width - width) < .001 || Math.abs(actual.height - height) < .001, pack.id + ' contain maximal');
    }
  }
});

test('Sony rack : frameRect contient au maximum une image 4:3 ou 16:9 dans l’ouverture sûre native', () => {
  const c = library(), g = geometry(), [x, y, aw, ah] = g.opening;
  for (const [width, height] of VIEWPORTS) for (const [mode, ratio] of [['classic', 4 / 3], ['wide', 16 / 9]]) {
    const photo = nativeCanvas(g, width, height), r = c.frameRect('sonyrack', mode, width, height);
    const left = photo.left + x * photo.scale, top = photo.top + y * photo.scale;
    const openingWidth = aw * photo.scale, openingHeight = ah * photo.scale;
    const expectedWidth = Math.min(openingWidth, openingHeight * ratio), expectedHeight = expectedWidth / ratio;
    assert.deepEqual(Object.keys(r).sort(), ['border', 'height', 'left', 'top', 'width']);
    assert.equal(r.border, 0); assert.ok(r.width > 0 && r.height > 0);
    close(r.width, expectedWidth); close(r.height, expectedHeight); close(r.width / r.height, ratio);
    close(r.left, left + (openingWidth - expectedWidth) / 2);
    close(r.top, top + (openingHeight - expectedHeight) / 2);
    assert.ok(r.left >= left - .001 && r.top >= top - .001
      && r.left + r.width <= left + openingWidth + .001 && r.top + r.height <= top + openingHeight + .001);
    assert.ok(r.left >= -.001 && r.top >= -.001 && r.left + r.width <= width + .001 && r.top + r.height <= height + .001);
  }
});

test('Sony rack : chaque point du clipping reste aligné à la photo dans 20 cas, deux modes et underscan ON/OFF', () => {
  const c = library(), g = geometry();
  let cases = 0;
  for (const [width, height] of VIEWPORTS) for (const mode of ['classic', 'wide']) for (const underscan of [false, true]) {
    const base = c.frameRect('sonyrack', mode, width, height), before = plain(base);
    const r = underscan ? {left: base.left + base.width * .06, top: base.top + base.height * .06,
      width: base.width * .88, height: base.height * .88} : base;
    const canvas = nativeCanvas(g, width, height), clip = c.photoClip('sonyrack', r, width, height);
    assert.match(clip, /^polygon\(.+\)$/);
    const points = clip.slice(8, -1).split(',').map(part => {
      const match = /^\s*(-?\d+(?:\.\d+)?)%\s+(-?\d+(?:\.\d+)?)%\s*$/.exec(part);
      assert.ok(match, 'coordonnées CSS explicites et finies'); return [Number(match[1]), Number(match[2])];
    });
    assert.equal(points.length, g.screenPathPixels.length);
    points.forEach(([x, y], i) => {
      close(r.left + x * r.width / 100, canvas.left + g.screenPathPixels[i][0] * canvas.scale, 'projection X');
      close(r.top + y * r.height / 100, canvas.top + g.screenPathPixels[i][1] * canvas.scale, 'projection Y');
    });
    assert.equal(c.photoClip('sonyrack', r, width, height, true), clip, 'aucun masque optionnel pour Sony rack');
    assert.deepEqual(plain(base), before, 'projection sans mutation');
    cases++;
  }
  assert.equal(cases, 20);
  assert.equal(c.photoClip('sonyrack', null, 1920, 1080), '');
});
