'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const dir = path.join(root, 'assets/crt-overlays/sony-broadcast21-user');
const read = name => fs.readFileSync(path.join(dir, name));
const geometry = () => JSON.parse(read('geometry.json'));
function crt() {
  const context = { window: {}, console };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'crt-packs.js'), 'utf8'), context);
  return context.window.CrtPacks;
}
const plain = value => JSON.parse(JSON.stringify(value));
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < .0001, actual + ' != ' + expected);
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

test('Broadcast21 : catalogue fermé, défaut Broadcast21 et OFF non-modèle', () => {
  const c = crt(), ids = Array.from(c.catalog, x => x.id);
  assert.deepEqual(ids, ['broadcast21','sonyrackrgbsalon','sonyroom','off']);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(c.normalize(null).pack, 'broadcast21');
  assert.equal(c.photoPack('broadcast21'), true);
  assert.equal(c.catalog[0].defaultMode, 'classic');
  assert.deepEqual(Object.keys(c.normalize({pack:'broadcast21',aperture:42,volume:6})).sort(), ['input','intensity','mask','mode','pack','pitch','tone']);
});

test('Broadcast21 : dimensions natives et référence locale, original distinct du dérivé', () => {
  const c = crt(), g = geometry(), info = c.photoInfo('broadcast21');
  assert.deepEqual([g.width,g.height], [1672,941]);
  assert.equal(info.src, 'assets/crt-overlays/sony-broadcast21-user/broadcast21.png');
  assert.deepEqual(plain(info.opening), g.opening);
  assert.deepEqual(plain(info.screenPathPixels), g.screenPathPixels);
  for (const name of ['original.png','broadcast21.png']) {
    const b = read(name);
    assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.equal(b.readUInt32BE(16),1672);assert.equal(b.readUInt32BE(20),941);
  }
  assert.notEqual(sha(read('original.png')),sha(read('broadcast21.png')));
  assert.match(read('README.md').toString(), /fourni|utilisateur/i);
});

test('Broadcast21 : six molettes univoques et toutes les zones bornées dans la toile', () => {
  const g = geometry(), info = crt().photoInfo('broadcast21');
  assert.deepEqual(plain(info.hotspots),g.hotspots);
  assert.deepEqual(g.hotspots.filter(x => x.key).map(x => x.key).sort(), ['aperture','bright','chroma','contrast','phase','volume']);
  assert.ok(g.hotspots.filter(x => x.action).length >= 15);
  const actions = ['settings','close','format','wide','classic','scan','underscan','hv','blue','mono','power','source-smpte','source-info','source-live','mask','reset'];
  for (const h of g.hotspots) {
    assert.notEqual(!!h.key,!!h.action);
    if(h.action)assert.ok(actions.includes(h.action),h.action);
    assert.ok(h.x>=0&&h.y>=0&&h.width>0&&h.height>0&&h.x+h.width<=100.00001&&h.y+h.height<=100.00001);
    assert.ok(typeof h.label==='string'&&h.label.trim());
  }
  assert.ok(g.hotspots.some(x => x.action==='power'));
  assert.ok(g.hotspots.some(x => x.action==='settings'));
});

test('Broadcast21 : le contour courbe est natif, suffisamment détaillé et borné à l’ouverture', () => {
  const g = geometry(), [x,y,w,h] = g.opening;
  assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=g.width&&y+h<=g.height);
  assert.ok(g.screenPathPixels.length >= 24 && g.screenPathPixels.length <= 100);
  for(const point of g.screenPathPixels){assert.equal(point.length,2);assert.ok(point.every(Number.isFinite));assert.ok(point[0]>=x-.1&&point[0]<=x+w+.1&&point[1]>=y-.1&&point[1]<=y+h+.1)}
  const top = g.screenPathPixels.filter(p => p[1] < y+h*.15);
  assert.ok(new Set(top.map(p => Math.round(p[1]))).size > 2,'bord haut bombé, pas rectangle carré');
});

test('Broadcast21 : verre de 20 pouces sur une dalle 55 pouces 16:9 et décor contenu sur les autres formats', () => {
  const c = crt(), g = geometry();
  for (const [w,h] of [[1920,1080],[3840,2160],[1280,720],[390,844],[844,390]]) {
    const photo = c.photoRect('broadcast21',w,h), scale = photo.width/g.width;
    const stageWidth = Math.min(w,h*16/9), stageHeight = stageWidth*9/16;
    close(Math.hypot(g.opening[2],g.opening[3])*scale, Math.hypot(stageWidth,stageHeight)*20/55);
    close(photo.height, g.height*scale);
    close(photo.left+photo.width/2,w/2);
    assert.ok(photo.left >= 0 && photo.top >= 0 && photo.left+photo.width <= w && photo.top+photo.height <= h);
  }
});

test('Broadcast21 : contain maximal 4:3/16:9 dans l’ouverture native sur cinq tailles', () => {
  const c = crt(), g = geometry();
  for (const [w,h] of [[1920,1080],[3840,2160],[1280,720],[390,844],[844,390]]) {
    const canvas=c.photoRect('broadcast21',w,h), scale=canvas.width/g.width;
    close(canvas.width/canvas.height,g.width/g.height);
    for (const [mode,ratio] of [['classic',4/3],['wide',16/9]]) {
      const r=c.frameRect('broadcast21',mode,w,h), [x,y,aw,ah]=g.opening;
      const expectedW=Math.min(aw*scale,ah*scale*ratio),expectedH=expectedW/ratio;
      close(r.width,expectedW);close(r.height,expectedH);close(r.width/r.height,ratio);
      close(r.left,canvas.left+x*scale+(aw*scale-expectedW)/2);
      close(r.top,canvas.top+y*scale+(ah*scale-expectedH)/2);
      assert.ok(r.left>=0&&r.top>=0&&r.left+r.width<=w+.0001&&r.top+r.height<=h+.0001);
    }
  }
});

test('Broadcast21 : clipping projeté depuis chaque point source, aussi en underscan', () => {
  const c=crt(),g=geometry();
  for(const [w,h] of [[1920,1080],[3840,2160],[390,844]])for(const mode of ['classic','wide'])for(const underscan of [false,true]){
    const original=c.frameRect('broadcast21',mode,w,h);
    const r=underscan?{left:original.left+original.width*.06,top:original.top+original.height*.06,width:original.width*.88,height:original.height*.88}:original;
    const canvas=c.photoRect('broadcast21',w,h),scale=canvas.width/g.width;
    const clip=c.photoClip('broadcast21',r,w,h);
    assert.match(clip,/^polygon\(.+\)$/);
    const values=clip.slice(8,-1).split(',').map(s=>s.split(' ').map(x=>parseFloat(x)));
    assert.equal(values.length,g.screenPathPixels.length);
    values.forEach(([x,y],i)=>{close(r.left+x*r.width/100,canvas.left+g.screenPathPixels[i][0]*scale);close(r.top+y*r.height/100,canvas.top+g.screenPathPixels[i][1]*scale)});
  }
  assert.equal(c.photoClip('off',{width:1,height:1},1920,1080),'');
  assert.equal(c.photoClip('bvm20f1',{width:1,height:1},1920,1080),'');
});

test('Broadcast21 : le HTML ajoute un bouton réel accessible et les quatre modules sont versionnés', () => {
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  assert.equal((html.match(/data-crt-pack="broadcast21"/g)||[]).length,1);
  assert.match(html,/<button[^>]+data-f[^>]+data-crt-pack="broadcast21"[^>]*>[^<]+<small>[^<]*6 molettes/);
  assert.deepEqual(Array.from(html.matchAll(/data-crt-pack="([^"]+)"/g),m=>m[1]),['broadcast21','sonyrackrgbsalon','sonyroom','off']);
  assert.match(html,/data-crt-open[^>]*>Écrans/);
  for(const f of ['crt-monitor.js','crt-monitor.css','crt-packs.js','crt-packs.css','crt-rgb.js'])assert.match(html,new RegExp(f.replace('.', '\\.')+'\\?v=[^"\\s]+'),f);
});
