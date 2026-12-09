'use strict';

// Contrat pur du module CRT : aucun DOM réel, lecteur média ou effet réseau.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const sourcePath = path.join(root, 'crt-packs.js');
const ACTIVE_PACKS = ['broadcast21', 'sonyrackrgbsalon'];
const CATALOG_PACKS = [...ACTIVE_PACKS, 'sonyroom'];
const RETIRED_PACKS = ['legacy', 'bvm32', 'bvm24', 'regie', 'megaview', 'clean',
  'bvm20', 'pvm20', 'kv29', 'bvm1310', 'bvm1310slim', 'bvm20f1', 'pvm2950',
  'pvm2950ears', 'pvmphoto20', 'pvmwooddark', 'pvmwood', 'nesretro', 'pvmneutral',
  'bvm20mask', 'sonyrack', 'sonyrackrgbcolor'];
const DEFAULTS = { pack: 'broadcast21', mode: 'classic', intensity: 25, pitch: 2,
  mask: 'aperture', input: 'SDI 1', tone: true };
const VIEWPORTS = [[1280, 720], [1920, 1080], [3840, 2160], [7680, 4320], [1024, 768], [390, 844], [844, 390]];
// Références natives indépendantes : photo fournie et SVG du meuble rack conservé.
const REFERENCES = {
  broadcast21: { width: 1672, height: 941, opening: [403, 100, 876, 617],
    src: 'assets/crt-overlays/sony-broadcast21-user/broadcast21.png' },
  sonyrackrgbsalon: { width: 687, height: 491, opening: [84, 83, 519, 302],
    src: 'assets/crt-overlays/sony-rack-user/monitor-rgb-dual-bkm.svg' }
};
const plain = value => JSON.parse(JSON.stringify(value));
function close(actual, expected, message) {
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) < .00001,
    message + ' : ' + actual + ' attendu ' + expected);
}
function loadCrtPacks() {
  assert.ok(fs.existsSync(sourcePath), 'crt-packs.js doit être livré avec le module CRT');
  const context = { window: {}, document: {}, console, setTimeout, clearTimeout };
  vm.runInNewContext(fs.readFileSync(sourcePath, 'utf8'), context, { filename: sourcePath });
  assert.ok(context.window.CrtPacks, 'le module expose window.CrtPacks');
  return context.window.CrtPacks;
}
function createFixture(crt, stored = {}) {
  const storage = new Map(Object.entries(stored)), saves = [];
  let refreshes = 0, cancellations = 0;
  const instance = crt.create({
    doc: { getElementById: () => null, querySelectorAll: () => [] },
    load: (key, fallback) => storage.has(key) ? storage.get(key) : fallback,
    getVideo: () => ({ style: {} }),
    save: (key, value) => { storage.set(key, plain(value)); saves.push(key); },
    cancelNumber: () => { cancellations++; }, refresh: () => { refreshes++; }
  });
  return { instance, storage, saves, refreshes: () => refreshes, cancellations: () => cancellations };
}
function expectedCanvas(pack, width, height) {
  const info = REFERENCES[pack];
  let scale = Math.min(width / info.width, height / info.height);
  if (pack === 'broadcast21') {
    const stageWidth = Math.min(width, height * 16 / 9), stageHeight = stageWidth * 9 / 16;
    scale = Math.hypot(stageWidth, stageHeight) * (20 / 55) / Math.hypot(info.opening[2], info.opening[3]);
    return { left: (width - info.width * scale) / 2,
      top: height / 2 - 104 * stageWidth / 1920 - info.height * scale / 2,
      width: info.width * scale, height: info.height * scale };
  }
  scale = Math.min(scale, Math.hypot(width, height) * (32 / 55) / Math.hypot(info.opening[2], info.opening[3]));
  return { left: (width - info.width * scale) / 2, top: (height - info.height * scale) / 2,
    width: info.width * scale, height: info.height * scale };
}

test('le catalogue expose uniquement Broadcast21, le rack RGB salon, Sony salle rétro et OFF ; Broadcast21 est le défaut', () => {
  const crt = loadCrtPacks();
  for (const name of ['create', 'normalize', 'frameRect', 'photoPack', 'photoRect', 'photoInfo', 'photoClip'])
    assert.equal(typeof crt[name], 'function', name);
  const ids = Array.from(crt.catalog, item => item.id);
  assert.deepEqual(ids, [...CATALOG_PACKS, 'off']);
  assert.equal(new Set(ids).size, 4, 'identifiants uniques');
  assert.equal(crt.catalog.filter(item => crt.photoPack(item.id)).length, 3, 'trois overlays photo, OFF sans modèle');
  assert.equal(crt.catalog.find(item => item.id === 'sonyroom').name, 'Sony HR Trinitron · Salle rétro');
  assert.deepEqual(plain(crt.normalize(null)), DEFAULTS);
  assert.equal(crt.catalog[0].defaultMode, 'classic');
  assert.equal(crt.catalog[1].defaultMode, 'wide');
  for (const id of [...RETIRED_PACKS, 'unknown', '', null, undefined]) {
    assert.equal(crt.photoPack(id), false, String(id) + ' non publié');
    assert.equal(crt.photoInfo(id), null, String(id) + ' sans géométrie photo publique');
  }
  assert.equal(crt.photoPack('off'), false); assert.equal(crt.photoInfo('off'), null);
});

test('normalisation conserve les sept clés, valide les réglages et respecte les deux modes explicites', () => {
  const crt = loadCrtPacks();
  for (const pack of [...CATALOG_PACKS, 'off']) for (const mode of ['wide', 'classic']) {
    const expected = { pack, mode, intensity: 35, pitch: 3, mask: 'shadow', input: 'HDMI', tone: false };
    assert.deepEqual(plain(crt.normalize({ ...expected, studio: { phase: 12 }, photo: true,
      src: 'external.png', aperture: 42, volume: 6 })), expected);
  }
  const malformed = crt.normalize({ pack: 'not-a-pack', mode: 'ultrawide', intensity: 999,
    pitch: 99, mask: 'noise', input: 'SCART 9', tone: 'yes' });
  assert.deepEqual(plain(malformed), { ...DEFAULTS, intensity: 35, pitch: 3 });
  for (const intensity of [-50, 0, 1, 22, 35, 90])
    assert.equal(crt.normalize({ intensity }).intensity, Math.min(35, Math.max(0, intensity)));
  assert.deepEqual(plain(crt.normalize({ pack: 'sonyrackrgbsalon' })), { ...DEFAULTS, pack: 'sonyrackrgbsalon', mode: 'wide' });
  assert.deepEqual(plain(crt.normalize({ pack: 'off' })), { ...DEFAULTS, pack: 'off', mode: 'wide', intensity: 22, pitch: 3, mask: 'off' });
  for (const value of [null, undefined, 42, [], 'incorrect']) assert.deepEqual(plain(crt.normalize(value)), DEFAULTS);
});

test('toutes les anciennes préférences migrent vers Broadcast21 sans perdre les réglages explicites', () => {
  const crt = loadCrtPacks();
  for (const pack of [...RETIRED_PACKS, 'unknown', '', null, undefined]) {
    const old = { pack, mode: 'wide', intensity: 7, pitch: 3, mask: 'off', input: 'RGB', tone: false };
    assert.deepEqual(plain(crt.normalize(old)), { ...old, pack: 'broadcast21' }, String(pack));
    assert.deepEqual(plain(crt.normalize({ pack })), DEFAULTS, String(pack) + ' défauts manquants');
  }
});

test('create persiste la migration une seule fois et ne réécrit pas une préférence valide au rechargement', () => {
  const crt = loadCrtPacks(), bvm = { enabled: true, phase: 17 };
  for (const pack of RETIRED_PACKS) {
    const old = { pack, mode: 'wide', intensity: 11, pitch: 3, mask: 'shadow', input: 'HDMI', tone: false };
    const f = createFixture(crt, { 'mkt.crtPacks': old, 'mkt.bvm': bvm });
    const expected = { ...old, pack: 'broadcast21' };
    assert.deepEqual(plain(f.instance.state()), expected, pack);
    assert.deepEqual(f.storage.get('mkt.crtPacks'), expected);
    assert.deepEqual(f.saves, ['mkt.crtPacks']);
    assert.deepEqual(f.storage.get('mkt.bvm'), bvm);
    const fresh = createFixture(crt, Object.fromEntries(f.storage));
    assert.deepEqual(plain(fresh.instance.state()), expected); assert.deepEqual(fresh.saves, []);
    assert.equal(f.instance.legacy(), false, 'la migration ne réactive pas le premier cadre');
  }
  const empty = createFixture(crt);
  assert.deepEqual(empty.storage.get('mkt.crtPacks'), DEFAULTS); assert.deepEqual(empty.saves, ['mkt.crtPacks']);
  for (const pack of [...CATALOG_PACKS, 'off']) {
    const f = createFixture(crt, { 'mkt.crtPacks': plain(crt.normalize({ pack })) });
    assert.deepEqual(f.saves, [], pack + ' ne déclenche pas de migration');
  }
});

test('setter refuse les packs supprimés sans écrire, rafraîchir ni annuler un numéro ; les choix valides restent libres', () => {
  const crt = loadCrtPacks();
  for (const current of [...CATALOG_PACKS, 'off']) {
    const expected = plain(crt.normalize({ pack: current })), f = createFixture(crt, { 'mkt.crtPacks': expected });
    for (const pack of [...RETIRED_PACKS, 'missing', '', null, undefined]) f.instance.set('pack', pack);
    for (const key of ['src', 'photo', 'unknown', '__proto__']) f.instance.set(key, 1);
    assert.deepEqual(plain(f.instance.state()), expected);
    assert.deepEqual(f.saves, []); assert.equal(f.refreshes(), 0); assert.equal(f.cancellations(), 0);
    const copy = f.instance.state(); copy.pack = 'off'; copy.intensity = 0;
    assert.deepEqual(plain(f.instance.state()), expected, 'state renvoie une copie isolée');
  }
  const f = createFixture(crt, { 'mkt.crtPacks': { ...DEFAULTS, pack: 'off' } });
  for (const pack of ACTIVE_PACKS) {
    f.instance.set('pack', pack);
    assert.deepEqual(plain(f.instance.state()), { ...DEFAULTS, pack, mode: pack === 'broadcast21' ? 'classic' : 'wide' });
    f.instance.set('intensity', 13); f.instance.set('mode', 'classic'); f.instance.set('pack', pack);
    assert.equal(f.instance.state().intensity, 13); assert.equal(f.instance.state().mode, 'classic', 'même choix ne réinitialise pas les réglages');
  }
});

test('les deux façades utilisent leurs dimensions natives, assets locaux et hotspots bornés', () => {
  const crt = loadCrtPacks();
  for (const pack of ACTIVE_PACKS) {
    const info = crt.photoInfo(pack), expected = REFERENCES[pack];
    assert.equal(info.width, expected.width); assert.equal(info.height, expected.height);
    assert.deepEqual(Array.from(info.opening), expected.opening); assert.equal(info.src, expected.src);
    assert.match(info.src, /^assets\/crt-overlays\//); assert.doesNotMatch(info.src, /\.\.|[\\?#]|^[a-z]+:/i);
    const bytes = fs.readFileSync(path.join(root, info.src));
    if (pack === 'broadcast21') {
      assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
      assert.equal(bytes.readUInt32BE(16), expected.width); assert.equal(bytes.readUInt32BE(20), expected.height);
    } else assert.match(bytes.toString(), /viewBox="0 265 687 491"/);
    assert.ok(info.hotspots.some(h => h.action === 'power')); assert.ok(info.hotspots.some(h => h.action === 'settings'));
    for (const h of info.hotspots) {
      assert.ok(['x', 'y', 'width', 'height'].every(key => Number.isFinite(h[key])));
      assert.ok(h.x >= 0 && h.y >= 0 && h.width > 0 && h.height > 0 && h.x + h.width <= 100.00001 && h.y + h.height <= 100.00001);
      assert.notEqual(Boolean(h.action), Boolean(h.key)); assert.ok(typeof h.label === 'string' && h.label.trim());
    }
  }
});

test('les deux vrais décors respectent le calage 20/55 et 32/55 sans étirement, du portrait à la 8K', () => {
  const crt = loadCrtPacks();
  for (const pack of ACTIVE_PACKS) for (const [width, height] of VIEWPORTS) {
    const r = crt.photoRect(pack, width, height), expected = expectedCanvas(pack, width, height);
    assert.deepEqual(Object.keys(r).sort(), ['height', 'left', 'top', 'width']);
    for (const key of Object.keys(expected)) close(r[key], expected[key], pack + '/' + width + '×' + height + '/' + key);
    close(r.width / r.height, REFERENCES[pack].width / REFERENCES[pack].height, 'ratio natif');
    assert.ok(r.left >= 0 && r.top >= 0 && r.left + r.width <= width + .00001 && r.top + r.height <= height + .00001);
  }
});

test('les deux fenêtres vidéo sont le contain maximal centré dans leur vraie ouverture aux ratios 4:3 et 16:9', () => {
  const crt = loadCrtPacks();
  for (const pack of ACTIVE_PACKS) for (const [width, height] of VIEWPORTS) for (const [mode, ratio] of [['classic', 4 / 3], ['wide', 16 / 9]]) {
    const canvas = expectedCanvas(pack, width, height), info = REFERENCES[pack], scale = canvas.width / info.width;
    const [x, y, aw, ah] = info.opening, w = Math.min(aw * scale, ah * scale * ratio), h = w / ratio;
    const expected = { left: canvas.left + x * scale + (aw * scale - w) / 2,
      top: canvas.top + y * scale + (ah * scale - h) / 2, width: w, height: h, border: 0 };
    const r = crt.frameRect(pack, mode, width, height), message = pack + '/' + mode + '/' + width + '×' + height;
    assert.deepEqual(Object.keys(r).sort(), Object.keys(expected).sort());
    for (const key of Object.keys(expected)) close(r[key], expected[key], message + '/' + key);
    close(r.width / r.height, ratio, message + ' sans distorsion');
    assert.ok(r.left >= 0 && r.top >= 0 && r.left + r.width <= width + .00001 && r.top + r.height <= height + .00001);
  }
});

test('OFF occupe le viewport entier dans les deux modes, sans cadre fictif', () => {
  const crt = loadCrtPacks();
  for (const [width, height] of VIEWPORTS) for (const mode of ['wide', 'classic'])
    assert.deepEqual(plain(crt.frameRect('off', mode, width, height)), { left: 0, top: 0, width, height, border: 0 });
});

test('le catalogue de styles CRT ne dépend pas de WebGL et évite les filtres empilés', () => {
  // RetroArch peut mentionner WebGL dans le HTML ; les effets CRT restent autonomes en CSS.
  const source = fs.readFileSync(sourcePath, 'utf8');
  assert.doesNotMatch(source, /WebGLRenderingContext|webgl2?/i);
  assert.doesNotMatch(fs.readFileSync(path.join(root, 'crt-packs.css'), 'utf8'), /WebGLRenderingContext|webgl2?/i);
  assert.doesNotMatch(source, /filter\s*\+=/i, 'les mises à jour ne concatènent pas les filtres');
});
