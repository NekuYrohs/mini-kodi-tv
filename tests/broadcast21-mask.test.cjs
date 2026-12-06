'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const folder = path.join(root, 'assets/crt-overlays/sony-broadcast21-user');
const read = name => fs.readFileSync(path.join(folder, name));
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
function library() {
  const window = {};
  vm.runInNewContext(fs.readFileSync(path.join(root, 'crt-packs.js'), 'utf8'), {window});
  return window.CrtPacks;
}
const plain = value => JSON.parse(JSON.stringify(value));
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < .001, `${actual} != ${expected}`);

test('Masque 21 : PNG RGBA séparé, même toile que la photo et sources intactes', () => {
  const png = read('mask-16x9.png');
  assert.equal(png.subarray(0,8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16), 1672); assert.equal(png.readUInt32BE(20), 941);
  assert.equal(png[25], 6, 'RGBA');
  assert.equal(sha(read('original.png')), '23ac9673f01917c576e5c5e990bc5fd9025e7ffd7d9e93c03db6fa8d656d87a8');
  assert.equal(sha(read('broadcast21.png')), '11ebc42004de2558ca0b5cfa8cf2de3516746c4220e4b5b5b06283dbb9833e3f');
  const originalMask = fs.readFileSync(path.join(root, 'assets/crt-overlays/sony-user-20261204/bvm20mask.png'));
  assert.equal(sha(originalMask), 'e63322f9ef83502c4f5d9786830d7717422d9f68c4440051bfd4c1dcbdd596a0');
});
test('Masque 21 : métadonnées embarquées correspondant au fichier de géométrie', () => {
  const c = library(), info = c.photoInfo('broadcast21').bezelMask;
  const g = JSON.parse(read('mask-geometry.json'));
  assert.equal(info.src, 'assets/crt-overlays/sony-broadcast21-user/mask-16x9.png');
  assert.equal(info.render, 'css');
  assert.deepEqual(plain(info.aperturePixels), g.aperturePixels);
  assert.deepEqual(plain(info.aperturePathPixels), g.aperturePathPixels);
  const [x,y,w,h] = info.aperturePixels;
  close(w/h, 16/9);
  assert.ok(x >= 403 && y >= 100 && x+w <= 1279 && y+h <= 717);
  assert.ok(info.aperturePathPixels.length >= 12);
});
test('Masque 21 : contient 4:3 ou 16:9 dans le trou, sur sept tailles et sans toucher aux anciens packs', () => {
  const c = library(), g = c.photoInfo('broadcast21').bezelMask;
  for (const [w,h] of [[1920,1080],[3840,2160],[1280,720],[390,844],[844,390],[1024,768],[7680,4320]]) {
    const canvas = c.photoRect('broadcast21',w,h), scale = canvas.width/1672;
    const [x,y,aw,ah] = g.aperturePixels;
    for (const [mode,ratio] of [['wide',16/9],['classic',4/3]]) {
      const r = c.photoMaskRect('broadcast21',mode,w,h);
      close(r.width/r.height,ratio);
      close(r.left+r.width/2,canvas.left+(x+aw/2)*scale);
      close(r.top+r.height/2,canvas.top+(y+ah/2)*scale);
      assert.ok(r.width <= aw*scale+.001 && r.height <= ah*scale+.001);
      assert.ok(r.left>=0 && r.top>=0 && r.left+r.width<=w+.001 && r.top+r.height<=h+.001);
    }
  }
  for (const p of c.catalog.filter(p => !c.bezelInfo(p.id))) assert.equal(c.photoMaskRect(p.id,'wide',1920,1080),null,p.id);
});
test('Masque 21 : clipping projeté au trou y compris underscan, OFF retrouve le verre original', () => {
  const c = library(), info = c.photoInfo('broadcast21');
  for (const [w,h] of [[1920,1080],[3840,2160],[390,844]]) for (const mode of ['wide','classic']) for (const underscan of [false,true]) {
    const r = c.photoMaskRect('broadcast21',mode,w,h);
    if (underscan) { r.left+=r.width*.06;r.top+=r.height*.06;r.width*=.88;r.height*=.88; }
    const canvas=c.photoRect('broadcast21',w,h),scale=canvas.width/1672;
    const points=c.photoClip('broadcast21',r,w,h,true).slice(8,-1).split(',').map(s=>s.trim().split(/\s+/).map(parseFloat));
    assert.equal(points.length,info.bezelMask.aperturePathPixels.length);
    points.forEach(([x,y],i)=>{close(r.left+x*r.width/100,canvas.left+info.bezelMask.aperturePathPixels[i][0]*scale);close(r.top+y*r.height/100,canvas.top+info.bezelMask.aperturePathPixels[i][1]*scale)});
    const old=c.photoClip('broadcast21',r,w,h,false);
    assert.equal(old,c.photoClip('broadcast21',r,w,h));
    assert.notEqual(old,c.photoClip('broadcast21',r,w,h,true));
  }
});
test('Masque 21 : deux boutons photo remplacent TV INFO sans déplacer les contrôles', () => {
  const c=library(),g=JSON.parse(read('geometry.json')),hotspots=c.photoInfo('broadcast21').hotspots;
  assert.deepEqual(plain(hotspots),g.hotspots);
  assert.equal(hotspots.filter(h=>h.action==='mask').length,2);
  assert.equal(hotspots.filter(h=>h.action==='source-info').length,0);
  assert.equal(hotspots.length,28);
  assert.deepEqual(plain(hotspots.filter(h=>h.action==='mask').map(h=>h.id)),['button-upper-03','button-line-b']);
  assert.ok(hotspots.filter(h=>h.action==='mask').every(h=>/masque/i.test(h.label)));
});
