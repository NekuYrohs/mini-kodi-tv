'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const folder = path.join(root, 'assets/crt-overlays/pvmwood-black-mask');
const plain = value => JSON.parse(JSON.stringify(value));
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const close = (a, b) => assert.ok(Math.abs(a - b) < .001, `${a} != ${b}`);
function library() {
  const window = {};
  vm.runInNewContext(fs.readFileSync(path.join(root, 'crt-packs.js'), 'utf8'), {window});
  return window.CrtPacks;
}
function geometry() { return JSON.parse(fs.readFileSync(path.join(folder, 'geometry.json'))); }
function fixture(storage) {
  const c = library(), status = {textContent: ''}, writes = [];
  const doc = {getElementById: id => id === 'crtstatus' ? status : null, querySelectorAll: () => []};
  const host = {doc, load: (k, fallback) => storage[k] === undefined ? fallback : plain(storage[k]),
    save: (k, value) => { storage[k] = plain(value); writes.push(k); },
    getVideo: () => ({style: {}}), refresh: () => {}, cancelNumber: () => {}};
  return {c, crt: c.create(host), storage, status, writes};
}

test('PVM bois : insert RGBA 1920×1080 séparé, master IA conservé et photo inchangée', () => {
  const png = fs.readFileSync(path.join(folder, 'mask-16x9.png'));
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16), 1920); assert.equal(png.readUInt32BE(20), 1080);
  assert.equal(png[25], 6);
  assert.ok(fs.statSync(path.join(folder, 'generated-master.png')).size > 10000);
  const proof = JSON.parse(fs.readFileSync(path.join(root, 'assets/crt-overlays/sony-user-20261204/validation.json'))).packs.find(p => p.id === 'pvmwood');
  assert.equal(sha(fs.readFileSync(path.join(root, 'assets/crt-overlays/sony-user-20261204/pvmwood.png'))), proof.sha256);
});

test('PVM bois : coordonnées embarquées identiques à la géométrie du nouveau trou 16:9', () => {
  const c = library(), info = c.photoInfo('pvmwood'), m = info.bezelMask, g = geometry();
  assert.equal(m.src, 'assets/crt-overlays/pvmwood-black-mask/mask-16x9.png');
  assert.deepEqual(plain(info.opening), [483, 78, 948, 711]);
  assert.deepEqual(plain(m.aperturePixels), [507, 180.375, 900, 506.25]);
  assert.deepEqual(plain(m.aperturePixels), g.aperturePixels);
  assert.deepEqual(plain(m.aperturePathPixels), g.aperturePathPixels);
  assert.equal(m.apertureRadius, 8); assert.equal(m.aperturePathPixels.length, 68);
  close(m.aperturePixels[2] / m.aperturePixels[3], 16 / 9);
  assert.equal(info.hotspots.length, 1); assert.equal(info.hotspots[0].action, 'settings');
  assert.equal(m.render, 'css');
  assert.equal(c.photoInfo('pvmwooddark').bezelMask.render, 'css');
});

test('PVM bois : contain 4:3 et 16:9 centré dans le masque sur sept tailles, sans étirement du décor', () => {
  const c = library(), m = c.photoInfo('pvmwood').bezelMask;
  for (const [w, h] of [[1920,1080],[3840,2160],[1280,720],[390,844],[844,390],[1024,768],[7680,4320]]) {
    const canvas = c.photoRect('pvmwood', w, h), scale = canvas.width / 1920;
    close(canvas.width / canvas.height, 16 / 9);
    const [x, y, aw, ah] = m.aperturePixels;
    for (const [mode, ratio] of [['wide',16/9],['classic',4/3]]) {
      const r = c.photoMaskRect('pvmwood', mode, w, h);
      close(r.width / r.height, ratio);
      close(r.left + r.width / 2, canvas.left + (x + aw / 2) * scale);
      close(r.top + r.height / 2, canvas.top + (y + ah / 2) * scale);
      assert.ok(r.width <= aw * scale + .001 && r.height <= ah * scale + .001);
      assert.ok(r.left >= 0 && r.top >= 0 && r.left + r.width <= w + .001 && r.top + r.height <= h + .001);
    }
  }
});

test('PVM bois : clipping du masque projeté y compris underscan ; OFF retrouve le clipping historique vide', () => {
  const c = library(), m = c.photoInfo('pvmwood').bezelMask;
  for (const [w, h] of [[1920,1080],[3840,2160],[1280,720],[390,844],[844,390]])
    for (const mode of ['wide','classic']) for (const underscan of [false,true]) {
      const r = c.photoMaskRect('pvmwood', mode, w, h);
      if (underscan) { r.left += r.width*.06; r.top += r.height*.06; r.width *= .88; r.height *= .88; }
      const canvas = c.photoRect('pvmwood', w, h), scale = canvas.width / 1920;
      const clip = c.photoClip('pvmwood', r, w, h, true);
      assert.ok(clip.startsWith('polygon('));
      const points = clip.slice(8,-1).split(',').map(s => s.trim().split(/\s+/).map(parseFloat));
      assert.equal(points.length, 68);
      points.forEach(([x,y],i) => {
        close(r.left + x*r.width/100, canvas.left + m.aperturePathPixels[i][0]*scale);
        close(r.top + y*r.height/100, canvas.top + m.aperturePathPixels[i][1]*scale);
      });
      assert.equal(c.photoClip('pvmwood', r, w, h, false), '');
      assert.equal(c.photoClip('pvmwood', r, w, h), '');
    }
  assert.equal(c.photoClip('pvmwood', null, 1920, 1080, true), '');
});

test('PVM bois : catalogue et sept clés du profil préservés ; inserts réservés aux modèles demandés', () => {
  const c = library();
  assert.equal(c.catalog.length, 25); assert.equal(c.normalize(null).pack, 'legacy');
  assert.deepEqual(Object.keys(c.normalize({pack:'pvmwood', bezelMask:true})).sort(), ['input','intensity','mask','mode','pack','pitch','tone']);
  const expected = ['broadcast21', 'bvm20', 'bvm20f1', 'kv29', 'pvm20', 'pvm2950',
    'pvm2950ears', 'pvmphoto20', 'pvmwood', 'pvmwooddark', 'sonyrackrgbsalon'];
  const actual = Array.from(c.catalog.filter(p => c.photoMaskRect(p.id, 'wide', 1920, 1080)), p => p.id);
  assert.deepEqual(actual.sort(), expected);
  for (const id of actual) for (const [w,h] of [[1920,1080],[3840,2160],[390,844]]) {
    const frame = c.maskCanvasRect(id,w,h), wide = c.photoMaskRect(id,'wide',w,h), classic = c.photoMaskRect(id,'classic',w,h);
    close(wide.width/wide.height,16/9); close(classic.width/classic.height,4/3);
    close(wide.top,classic.top); close(wide.height,classic.height);
    close(wide.left+wide.width/2,classic.left+classic.width/2);
    assert.ok(wide.left >= frame.left && wide.top >= frame.top && wide.left+wide.width <= frame.left+frame.width && wide.top+wide.height <= frame.top+frame.height,id);
    assert.match(c.maskOuterClip(id,frame,w,h),/^(polygon|inset)\(/,id);
  }
});

test('PVM bois : profil Trinitron appliqué une seule fois au pack déjà actif, cadrage et tonalité conservés', () => {
  const storage = {'mkt.crtPacks': {pack:'pvmwood', mode:'classic', intensity:0, pitch:3, mask:'shadow', input:'RGB', tone:false},
    'mkt.crtMonitor': {packs:{broadcast21:{bezelMask:true, aperture:27, volume:43}}}, 'mkt.bvm': {phase:14}};
  const monitor = plain(storage['mkt.crtMonitor']), oldBvm = plain(storage['mkt.bvm']);
  const f = fixture(storage), cfg = f.crt.state();
  assert.equal(cfg.mask, 'aperture'); assert.equal(cfg.pitch, 2); assert.equal(cfg.intensity, 25);
  assert.equal(cfg.mode, 'classic'); assert.equal(cfg.tone, false); assert.equal(cfg.input, 'RGB');
  assert.equal(storage['mkt.pvmwoodTrinitron.v1'], true);
  assert.match(f.status.textContent, /Profil Trinitron/);
  assert.deepEqual(storage['mkt.crtMonitor'], monitor); assert.deepEqual(storage['mkt.bvm'], oldBvm);
  f.crt.set('intensity', 0); f.crt.set('pitch', 3); f.crt.set('mask', 'off');
  const reloaded = fixture(storage);
  assert.equal(reloaded.crt.state().intensity, 0); assert.equal(reloaded.crt.state().pitch, 3); assert.equal(reloaded.crt.state().mask, 'off');
  assert.equal(reloaded.writes.length, 0, 'le profil ne force pas les valeurs à chaque ouverture');
});

test('PVM bois : migration n’écrit rien pour les autres cadres et respecte leurs préférences', () => {
  for (const pack of ['legacy','broadcast21','pvmwooddark','bvm20f1','off']) {
    const pref = {pack, mode:'wide', intensity:9, pitch:3, mask:'shadow', input:'HDMI', tone:false};
    const f = fixture({'mkt.crtPacks':pref});
    assert.deepEqual(plain(f.crt.state()), pref); assert.deepEqual(f.writes, []);
    assert.equal(f.storage['mkt.pvmwoodTrinitron.v1'], undefined);
  }
});

test('PVM bois : première sélection applique Trinitron et laisse ensuite SCANLINES OFF libre', () => {
  const f = fixture({'mkt.crtPacks': {pack:'broadcast21', mode:'wide', intensity:9, pitch:3, mask:'shadow'}});
  f.crt.set('pack', 'pvmwood');
  assert.equal(f.crt.state().mask, 'aperture'); assert.equal(f.crt.state().pitch, 2); assert.equal(f.crt.state().intensity, 25);
  assert.equal(f.storage['mkt.pvmwoodTrinitron.v1'], true);
  f.crt.set('intensity', 0); f.crt.set('pack', 'pvmwood');
  assert.equal(f.crt.state().intensity, 0);
});
