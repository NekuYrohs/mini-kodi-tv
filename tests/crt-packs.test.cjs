'use strict';

// Contrat pur du module CRT : aucun DOM réel, lecteur média ou effet réseau.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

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

test('le module expose vingt-trois packs distincts et conserve legacy comme préférence initiale', () => {
  const crt = loadCrtPacks();
  assert.equal(typeof crt.create, 'function');
  assert.equal(typeof crt.normalize, 'function');
  assert.equal(typeof crt.frameRect, 'function');
  const expected = ['legacy', 'off', 'bvm32', 'bvm24', 'regie', 'megaview', 'clean',
    'bvm20', 'pvm20', 'kv29', 'bvm1310', 'bvm1310slim', 'bvm20f1', 'pvm2950',
    'pvm2950ears', 'pvmphoto20', 'pvmwooddark', 'pvmwood', 'nesretro', 'pvmneutral', 'bvm20mask', 'broadcast21'];
  const catalogIds = Array.isArray(crt.catalog)
    ? crt.catalog.map(item => typeof item === 'string' ? item : item.id)
    : Object.keys(crt.catalog || {});
  assert.deepEqual(Array.from(catalogIds).slice(0, 22), expected, 'les 22 choix historiques restent exactement dans leur ordre');
  assert.deepEqual(Array.from(catalogIds).slice(22), ['sonyrack', 'sonyrackrgbcolor', 'sonyrackrgbsalon'], 'Sony rack est ajouté seulement à la fin');
  assert.equal(catalogIds.length, 25, 'les 22 choix antérieurs et le rack fourni');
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
  assert.equal(ids.length, 25);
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

test('les deux châssis de régie réservent un panneau bas et une grande image ajustée en 16:9 ou 4:3', () => {
  const crt = loadCrtPacks();
  const width = 1920, height = 1080;
  const previous = rectEdges(crt.frameRect('bvm32', 'wide', width, height));
  for (const pack of ['bvm20', 'pvm20']) for (const [mode, ratio] of [['wide', 16 / 9], ['classic', 4 / 3]]) {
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

// Packs photo BVM-1310 : la photo 1920×1080 est distincte de sa fenêtre vidéo.
const PHOTO_PACKS = ['bvm1310', 'bvm1310slim'];
const ORIGINAL_CRT_PACKS = ['legacy', 'off', 'bvm32', 'bvm24', 'regie', 'megaview', 'clean', 'bvm20', 'pvm20', 'kv29'];
const PHOTO_VIEWPORTS = [[1280, 720], [1920, 1080], [3840, 2160], [7680, 4320], [1024, 768], [390, 844], [844, 390]];

// Référence indépendante, figée avant l’ajout des photos : égalité stricte, border compris.
function originalFrameRect(pack, mode, w, h) {
  if (pack === 'off' || pack === 'legacy' || pack === 'clean' && mode !== 'classic')
    return { left: 0, top: 0, width: w, height: h, border: 0 };
  let border = pack === 'clean' ? 0 : Math.min(40, Math.max(25, Math.round(w / 64)));
  border = Math.min(border, Math.round(Math.min(w, h) * .035));
  const area = { left: border, top: border, width: Math.max(1, w - 2 * border), height: Math.max(1, h - 2 * border), border };
  if (['bvm20', 'pvm20', 'kv29'].includes(pack)) {
    const side = Math.min(160, w * .06), top = Math.min(90, h * .06);
    const bottom = pack === 'pvm20' ? Math.min(195, Math.max(150, h * .18), h * .4)
      : pack === 'bvm20' ? Math.min(210, Math.max(160, h * .17), h * .4)
        : Math.min(130, Math.max(75, h * .12), h * .25);
    Object.assign(area, { left: side, top, width: Math.max(1, w - side * 2), height: Math.max(1, h - top - bottom), border: side });
    const ratio = mode === 'classic' ? 4 / 3 : 16 / 9;
    let cw = area.width, ch = area.height;
    if (cw / ch > ratio) cw = ch * ratio; else ch = cw / ratio;
    area.left += (area.width - cw) / 2; area.top += (area.height - ch) / 2;
    area.width = cw; area.height = ch;
  } else if (mode === 'classic') {
    let ww = area.width, hh = area.height;
    if (ww / hh > 4 / 3) ww = hh * 4 / 3; else hh = ww * 3 / 4;
    area.left += (area.width - ww) / 2; area.top += (area.height - hh) / 2;
    area.width = ww; area.height = hh;
  }
  return area;
}

test('photoPack distingue les cadres image des packs non photo et normalize conserve exactement ses sept clés', () => {
  const crt = loadCrtPacks();
  assert.equal(typeof crt.photoPack, 'function');
  assert.equal(typeof crt.photoRect, 'function');
  for (const pack of [...ORIGINAL_CRT_PACKS.filter(id => id !== 'kv29'), 'unknown', '', null, undefined])
    assert.equal(crt.photoPack(pack), false, String(pack) + ' n’est pas un pack photo');
  for (const pack of PHOTO_PACKS) {
    assert.equal(crt.photoPack(pack), true, pack);
    const expected = { pack, mode: 'classic', intensity: 25, pitch: 2, mask: 'aperture', input: 'SDI 1', tone: true };
    assert.deepEqual(JSON.parse(JSON.stringify(crt.normalize({ pack, mode: 'classic', photo: true,
      src: 'external.png', studio: { phase: 10 }, phase: 10, chroma: 150, bright: 120 }))), expected);
    const custom = { pack, mode: 'wide', intensity: 7, pitch: 3, mask: 'off', input: 'RGB', tone: false };
    assert.deepEqual(JSON.parse(JSON.stringify(crt.normalize(custom))), custom, pack + ' respecte les réglages explicites');
  }
});

test('photoRect conserve l’intégralité du PNG 16:9 en contain centré, y compris portrait et 8K', () => {
  const crt = loadCrtPacks();
  for (const pack of PHOTO_PACKS) for (const [width, height] of PHOTO_VIEWPORTS) {
    const raw = crt.photoRect(pack, width, height), r = rectEdges(raw);
    assert.deepEqual(Object.keys(raw).sort(), ['height', 'left', 'top', 'width'], pack + ' rectangle photo à quatre clés');
    const scale = Math.min(width / 1920, height / 1080), imageWidth = 1920 * scale, imageHeight = 1080 * scale;
    const expected = { left: (width - imageWidth) / 2, top: (height - imageHeight) / 2, width: imageWidth, height: imageHeight };
    for (const key of Object.keys(expected)) assert.ok(Math.abs(r[key] - expected[key]) < .00001, pack + '/' + width + '×' + height + '/' + key);
    assert.ok(Math.abs(r.width / r.height - 16 / 9) < .00001, 'la photo n’est jamais étirée en 4:3');
    assert.ok(r.left >= -.00001 && r.top >= -.00001 && r.left + r.width <= width + .00001 && r.top + r.height <= height + .00001);
    assert.ok(Math.abs(r.width - width) < .00001 || Math.abs(r.height - height) < .00001, 'contain maximal, sans crop');
  }
});

test('les fenêtres vidéo photo restent dans la photo et le viewport aux ratios 4:3 et 16:9', () => {
  const crt = loadCrtPacks();
  for (const pack of PHOTO_PACKS) for (const [width, height] of PHOTO_VIEWPORTS) {
    const photo = rectEdges(crt.photoRect(pack, width, height));
    const [x, y, apertureWidth, apertureHeight] = pack === 'bvm1310' ? [261, 65, 1402, 942] : [261, 26, 1402, 1019];
    const scale = photo.width / 1920;
    const aperture = { left: photo.left + x * scale, top: photo.top + y * scale,
      width: apertureWidth * scale, height: apertureHeight * scale };
    for (const [mode, ratio] of [['classic', 4 / 3], ['wide', 16 / 9]]) {
      const r = rectEdges(crt.frameRect(pack, mode, width, height)), message = pack + '/' + mode + '/' + width + '×' + height;
      assert.ok(r.width > 0 && r.height > 0, message + ' image non vide');
      assert.ok(Math.abs(r.width / r.height - ratio) < .00001, message + ' ratio sans distorsion');
      assert.ok(r.left >= -.00001 && r.top >= -.00001 && r.left + r.width <= width + .00001 && r.top + r.height <= height + .00001, message + ' bornes viewport');
      assert.ok(r.left >= photo.left - .00001 && r.top >= photo.top - .00001
        && r.left + r.width <= photo.left + photo.width + .00001 && r.top + r.height <= photo.top + photo.height + .00001, message + ' fenêtre à l’intérieur du PNG');
      assert.ok(r.width < photo.width && r.height < photo.height, message + ' le châssis photo reste autour de l’image');
      assert.ok(r.left >= aperture.left - .00001 && r.top >= aperture.top - .00001
        && r.left + r.width <= aperture.left + aperture.width + .00001
        && r.top + r.height <= aperture.top + aperture.height + .00001, message + ' bornes ouverture transparente');
      assert.ok(Math.abs(r.width - aperture.width) < .00001 || Math.abs(r.height - aperture.height) < .00001, message + ' contain maximal dans l’ouverture');
      assert.ok(Math.abs(r.left + r.width / 2 - aperture.left - aperture.width / 2) < .00001
        && Math.abs(r.top + r.height / 2 - aperture.top - aperture.height / 2) < .00001, message + ' centrage dans l’ouverture, non dans le viewport');
    }
  }
});

test('les neuf autres packs historiques conservent strictement leur géométrie complète à tous les viewports', () => {
  const crt = loadCrtPacks();
  for (const pack of ORIGINAL_CRT_PACKS.filter(id => id !== 'kv29')) for (const [width, height] of PHOTO_VIEWPORTS) for (const mode of ['wide', 'classic'])
    assert.deepEqual(JSON.parse(JSON.stringify(crt.frameRect(pack, mode, width, height))),
      originalFrameRect(pack, mode, width, height), pack + '/' + mode + '/' + width + '×' + height);
});

test('les deux PNG et le preset slangp sont copiés octet pour octet depuis les fichiers utilisateur', () => {
  // Empreintes des fichiers fournis, indépendantes de la disponibilité de /home/ubuntu/upload.
  const assets = path.join(root, 'assets', 'crt-overlays', 'sony-bvm1310');
  const pngs = [
    ['Sony-BVM-1310_Overlay_Standard.png', 'f05c0d7b57fc50d10495b8ce928d7c2acf97da3d2e5fae67bf893e2ff0dc86d3'],
    ['Sony-BVM-1310_Overlay_Slimframe.png', 'd45f2d5cd09d0b99edec6c726aa0994d5a4e3ea22729170f839d27755aa27aea']
  ];
  for (const [name, hash] of pngs) {
    const bytes = fs.readFileSync(path.join(assets, name));
    assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', name + ' vrai PNG');
    assert.equal(bytes.subarray(12, 16).toString('ascii'), 'IHDR', name + ' en-tête PNG');
    assert.equal(bytes.readUInt32BE(16), 1920, name + ' largeur originale');
    assert.equal(bytes.readUInt32BE(20), 1080, name + ' hauteur originale');
    assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'), hash, name + ' octets originaux non réencodés');
  }
  const preset = fs.readFileSync(path.join(assets, 'crt-guest-advanced-trinitron.PVM-BVM.slangp'));
  assert.equal(crypto.createHash('sha256').update(preset).digest('hex'),
    'f67f70d0f5c30082f95cfbb66b1d782f50eb237de2e99472fca1295a98b374a6', 'preset utilisateur inchangé');
});

// Extension 2026-12-04 : références sur disque, sans élargir les fixtures photo historiques.
const NEW_PHOTO_PACKS = ['bvm20f1', 'pvm2950', 'pvm2950ears', 'pvmphoto20',
  'pvmwooddark', 'pvmwood', 'nesretro', 'pvmneutral', 'bvm20mask'];
const userPhotoDirectory = path.join(root, 'assets', 'crt-overlays', 'sony-user-20261204');
function photoReferences() {
  const manifest = JSON.parse(fs.readFileSync(path.join(userPhotoDirectory, 'manifest.json'), 'utf8'));
  const generated = JSON.parse(fs.readFileSync(path.join(root, 'assets', 'crt-overlays', 'bvm20f1-generated', 'geometry.json'), 'utf8'));
  return { manifest, generated, packs: [generated, ...manifest.packs] };
}
function localAsset(src) {
  assert.equal(typeof src, 'string');
  assert.match(src, /^assets\/crt-overlays\//, 'asset local relatif à la racine du projet');
  assert.doesNotMatch(src, /(?:^|\/)\.\.(?:\/|$)|[\\?#]|^[a-z]+:/i, 'ni traversée ni URL distante');
  const filename = path.resolve(root, src);
  assert.ok(filename.startsWith(root + path.sep));
  assert.ok(fs.statSync(filename).isFile(), src + ' existe');
  return filename;
}
function sha256(bytes) { return crypto.createHash('sha256').update(bytes).digest('hex'); }
function closeNumber(actual, expected, message) {
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) < .00001,
    message + ' : ' + actual + ' attendu ' + expected);
}

test('extension photo : neuf identifiants historiques uniques, seize cadres image au total et normalize strictement à sept clés', () => {
  const crt = loadCrtPacks(), ids = Array.from(crt.catalog, item => item.id);
  assert.deepEqual(ids.slice(0, 12), [...ORIGINAL_CRT_PACKS, ...PHOTO_PACKS], 'ordre et présence des douze anciens choix');
  assert.deepEqual(ids.slice(12, 21).sort(), [...NEW_PHOTO_PACKS].sort());
  assert.equal(new Set(NEW_PHOTO_PACKS).size, 9);
  assert.equal(crt.catalog.filter(item => crt.photoPack(item.id)).length, 16);
  for (const pack of NEW_PHOTO_PACKS) {
    assert.equal(crt.photoPack(pack), true, pack);
    assert.equal(ids.filter(id => id === pack).length, 1, pack + ' unique');
    assert.deepEqual(JSON.parse(JSON.stringify(crt.normalize({ pack }))), {
      pack, mode: 'wide', intensity: 25, pitch: 2, mask: 'aperture', input: 'SDI 1', tone: true
    }, pack + ' normalisation pure ne force pas un défaut de sélection');
    for (const mode of ['wide', 'classic']) {
      const expected = { pack, mode, intensity: 7, pitch: 3, mask: 'off', input: 'RGB', tone: false };
      const result = crt.normalize({ ...expected, src: 'https://invalid.example/test.png',
        photo: true, opening: [0, 0, 1, 1], defaultMode: 'classic', phase: 12,
        studio: { phase: 12 }, monitor: { power: false } });
      assert.deepEqual(Object.keys(result).sort(), ['input', 'intensity', 'mask', 'mode', 'pack', 'pitch', 'tone']);
      assert.deepEqual(JSON.parse(JSON.stringify(result)), expected, pack + '/' + mode);
    }
  }
});

test('extension photo : photoRect contient les neuf PNG à leurs dimensions natives sans étirement, du portrait à la 8K', () => {
  const crt = loadCrtPacks(), { packs } = photoReferences();
  assert.deepEqual(packs.map(item => item.id).sort(), [...NEW_PHOTO_PACKS].sort());
  for (const info of packs) for (const [width, height] of PHOTO_VIEWPORTS) {
    if (info.id === 'broadcast21') continue; // Calibré dans broadcast21.test.cjs.
    const raw = crt.photoRect(info.id, width, height), r = rectEdges(raw);
    const scale = Math.min(width / info.width, height / info.height);
    const expected = { left: (width - info.width * scale) / 2, top: (height - info.height * scale) / 2,
      width: info.width * scale, height: info.height * scale };
    const message = info.id + '/' + width + '×' + height;
    assert.deepEqual(Object.keys(raw).sort(), ['height', 'left', 'top', 'width']);
    for (const key of Object.keys(expected)) closeNumber(r[key], expected[key], message + '/' + key);
    closeNumber(r.width / r.height, info.width / info.height, message + ' ratio natif, pas forcément 16:9');
    assert.ok(r.left >= -.00001 && r.top >= -.00001 && r.left + r.width <= width + .00001 && r.top + r.height <= height + .00001, message + ' bornes');
    assert.ok(Math.abs(r.width - width) < .00001 || Math.abs(r.height - height) < .00001, message + ' contain maximal');
  }
});

test('extension photo : frameRect est le contain maximal centré dans chaque ouverture fournie, aux deux modes et sept viewports', () => {
  const crt = loadCrtPacks(), { packs } = photoReferences();
  for (const info of packs) for (const [width, height] of PHOTO_VIEWPORTS) {
    const canvas = crt.photoRect(info.id, width, height), scale = canvas.width / info.width;
    const [x, y, aw, ah] = info.opening;
    const opening = { left: canvas.left + x * scale,
      top: canvas.top + y * scale, width: aw * scale, height: ah * scale };
    for (const [mode, ratio] of [['wide', 16 / 9], ['classic', 4 / 3]]) {
      const raw = crt.frameRect(info.id, mode, width, height), r = rectEdges(raw);
      const expectedWidth = Math.min(opening.width, opening.height * ratio), expectedHeight = expectedWidth / ratio;
      const message = info.id + '/' + mode + '/' + width + '×' + height;
      assert.deepEqual(Object.keys(raw).sort(), ['border', 'height', 'left', 'top', 'width']);
      assert.equal(raw.border, 0, message + ' pas de bord fictif');
      assert.ok(r.width > 0 && r.height > 0, message + ' fenêtre non vide');
      closeNumber(r.width, expectedWidth, message + ' largeur maximale');
      closeNumber(r.height, expectedHeight, message + ' hauteur maximale');
      closeNumber(r.width / r.height, ratio, message + ' ratio vidéo');
      closeNumber(r.left, opening.left + (opening.width - expectedWidth) / 2, message + ' left');
      closeNumber(r.top, opening.top + (opening.height - expectedHeight) / 2, message + ' top');
      assert.ok(r.left >= opening.left - .00001 && r.top >= opening.top - .00001
        && r.left + r.width <= opening.left + opening.width + .00001
        && r.top + r.height <= opening.top + opening.height + .00001, message + ' ouverture');
      assert.ok(r.left >= -.00001 && r.top >= -.00001 && r.left + r.width <= width + .00001 && r.top + r.height <= height + .00001, message + ' viewport');
    }
  }
});

test('extension photo : photoInfo, ouvertures et hotspots bornés correspondent aux manifestes sans inventer des boutons', () => {
  const crt = loadCrtPacks(), { manifest, generated, packs } = photoReferences();
  assert.equal(typeof crt.photoInfo, 'function');
  assert.equal(crt.photoInfo('not-a-pack'), null);
  for (const pack of [...PHOTO_PACKS, ...NEW_PHOTO_PACKS]) {
    const info = crt.photoInfo(pack), bytes = fs.readFileSync(localAsset(info.src));
    assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', pack + ' PNG');
    assert.equal(bytes.subarray(12, 16).toString('ascii'), 'IHDR');
    assert.equal(bytes.readUInt32BE(16), info.width, pack + ' largeur native');
    assert.equal(bytes.readUInt32BE(20), info.height, pack + ' hauteur native');
    assert.ok(Number.isInteger(info.width) && info.width > 0 && Number.isInteger(info.height) && info.height > 0);
    assert.equal(info.opening.length, 4);
    const [x, y, w, h] = info.opening;
    assert.ok(info.opening.every(Number.isFinite) && x >= 0 && y >= 0 && w > 0 && h > 0
      && x + w <= info.width && y + h <= info.height, pack + ' ouverture native bornée');
    assert.ok(Array.isArray(info.hotspots) && info.hotspots.length > 0, pack + ' commandes présentes');
    for (const hotspot of info.hotspots) {
      assert.ok(['x', 'y', 'width', 'height'].every(key => Number.isFinite(hotspot[key])));
      assert.ok(hotspot.x >= 0 && hotspot.y >= 0 && hotspot.width > 0 && hotspot.height > 0
        && hotspot.x + hotspot.width <= 100 + .00001 && hotspot.y + hotspot.height <= 100 + .00001, pack + ' hotspot borné');
      assert.equal(typeof hotspot.label, 'string'); assert.ok(hotspot.label.trim());
      assert.notEqual(Boolean(hotspot.action), Boolean(hotspot.key), pack + ' action OU potentiomètre');
      if (hotspot.key) assert.ok(['phase', 'chroma', 'bright', 'contrast'].includes(hotspot.key));
      if (hotspot.action) assert.ok(['power', 'mono', 'blue', 'underscan', 'scan', 'format', 'settings', 'wide', 'classic', 'hv', 'source-smpte'].includes(hotspot.action));
    }
  }
  for (const expected of packs) {
    const info = crt.photoInfo(expected.id);
    assert.equal(info.src, expected.src); assert.equal(info.width, expected.width); assert.equal(info.height, expected.height);
    assert.deepEqual(Array.from(info.opening), expected.opening, expected.id + ' ouverture issue de la référence');
    assert.equal(info.hotspots.length, expected.hotspots.length, expected.id + ' aucun bouton supplémentaire');
    for (const [i, hotspot] of Array.from(info.hotspots).entries()) {
      const reference = expected.hotspots[i];
      assert.equal(hotspot.label, reference.label);
      assert.equal(hotspot.action, reference.action); assert.equal(hotspot.key, reference.key);
      for (const key of ['x', 'y', 'width', 'height']) {
        const divisor = expected.id === 'bvm20f1' ? 1 : (key === 'x' || key === 'width' ? expected.width : expected.height) / 100;
        closeNumber(hotspot[key], reference[key] / divisor, expected.id + '/hotspot' + i + '/' + key);
      }
    }
  }
  assert.equal(generated.defaultMode, 'wide');
  assert.equal(generated.hotspots.length, 14);
  assert.deepEqual(generated.hotspots.filter(item => item.key).map(item => item.key).sort(), ['bright', 'chroma', 'contrast', 'phase']);
  assert.equal(manifest.coordinateSystem, 'native-photo-pixels-top-left');
  assert.equal(manifest.pathBase, 'project-root');
  const originals = new Map(manifest.originals.map(item => [item.name, item]));
  for (const info of manifest.packs) {
    const original = originals.get(info.original); assert.ok(original, info.id + ' provenance utilisateur');
    assert.equal(info.width, original.width); assert.equal(info.height, original.height);
    assert.ok(info.geometryBasis && info.rgbPolicy, info.id + ' politique documentée');
  }
  for (const src of [...manifest.referenceSources, manifest.duplicateSource]) {
    localAsset(src);
    assert.ok(manifest.originals.some(item => item.src === src));
    assert.ok(!manifest.packs.some(item => item.original === path.basename(src)), 'références et doublon ne créent pas de faux packs');
  }
});

test('extension photo : les onze originaux restent vérifiés par leurs SHA-256, tailles et inventaire du manifeste', () => {
  const { manifest } = photoReferences();
  const validation = JSON.parse(fs.readFileSync(path.join(userPhotoDirectory, 'validation.json'), 'utf8'));
  assert.equal(manifest.version, 1); assert.equal(manifest.originals.length, 11);
  assert.equal(new Set(manifest.originals.map(item => item.name)).size, 11);
  assert.equal(new Set(manifest.originals.map(item => item.src)).size, 11);
  assert.equal(validation.ok, true); assert.equal(validation.originalCount, 11); assert.equal(validation.originals.length, 11);
  assert.deepEqual(fs.readdirSync(path.join(userPhotoDirectory, 'originals')).sort(), manifest.originals.map(item => item.name).sort(), 'onze fichiers archivés, pas uniquement onze entrées JSON');
  for (const original of manifest.originals) {
    assert.equal(path.basename(original.src), original.name);
    assert.match(original.src, /^assets\/crt-overlays\/sony-user-20261204\/originals\//);
    assert.match(original.sha256, /^[a-f0-9]{64}$/);
    const bytes = fs.readFileSync(localAsset(original.src));
    assert.equal(bytes.length, original.bytes, original.name + ' taille originale');
    assert.equal(sha256(bytes), original.sha256, original.name + ' SHA-256 original');
    const proof = validation.originals.find(item => item.name === original.name);
    assert.ok(proof, original.name + ' preuve de validation');
    assert.equal(proof.sha256Verified, true); assert.equal(proof.bytes, bytes.length);
  }
});

test('extension photo : les huit dérivés correspondent aux hashes de validation et aux ouvertures alpha/RGB certifiées', () => {
  const { manifest } = photoReferences();
  const validation = JSON.parse(fs.readFileSync(path.join(userPhotoDirectory, 'validation.json'), 'utf8'));
  assert.equal(manifest.packs.length, 8); assert.equal(validation.packCount, 8); assert.equal(validation.packs.length, 8);
  assert.deepEqual(validation.packs.map(item => item.id).sort(), manifest.packs.map(item => item.id).sort());
  for (const info of manifest.packs) {
    const proof = validation.packs.find(item => item.id === info.id);
    assert.match(proof.sha256, /^[a-f0-9]{64}$/);
    assert.equal(sha256(fs.readFileSync(localAsset(info.src))), proof.sha256, info.id + ' PNG effectivement validé');
    assert.equal(proof.width, info.width); assert.equal(proof.height, info.height);
    assert.deepEqual(proof.opening, info.opening);
    assert.equal(proof.safeRectangleAlphaMin, 0); assert.equal(proof.safeRectangleAlphaMax, 0);
    assert.equal(proof.centerAlpha, 0); assert.equal(proof.rgbPreservedExactly, true);
    if (proof.edgeRefinement) {
      assert.equal(proof.edgeRefinement.residualPixelsAfter, 0);
      assert.equal(proof.edgeRefinement.componentTouchesSearchBoundary, false);
    }
  }
});

test('extension photo : bvm20mask est exactement le BVM20MASKF fourni, sans réencodage ni retouche alpha', () => {
  const { manifest } = photoReferences(), info = manifest.packs.find(item => item.id === 'bvm20mask');
  assert.ok(info);
  assert.equal(info.original, 'BVM20MASKF.png'); assert.equal(info.cutoutShape, 'original-alpha');
  assert.equal(info.rgbPolicy, 'original-file-byte-identical');
  assert.equal(info.maskSource, 'assets/crt-overlays/sony-user-20261204/originals/BVM20MASKF.png');
  const bytes = fs.readFileSync(localAsset(info.src)), original = fs.readFileSync(localAsset(info.maskSource));
  assert.deepEqual(bytes, original, 'égalité binaire, pas seulement dimensions ou apparence');
  assert.equal(sha256(bytes), 'e63322f9ef83502c4f5d9786830d7717422d9f68c4440051bfd4c1dcbdd596a0');
});
