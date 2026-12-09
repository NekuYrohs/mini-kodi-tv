'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const folder = path.join(root, 'assets/crt-overlays/sony-room-user');
const read = name => fs.readFileSync(path.join(folder, name));
const receipt = () => JSON.parse(read('geometry.json'));
const plain = value => JSON.parse(JSON.stringify(value));
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const viewports = [[1920,1080],[3840,2160],[1280,720],[844,390],[390,844]];
const modes = [['classic',4/3],['wide',16/9]];
const close = (actual, expected, message = '') => {
  assert.ok(Number.isFinite(actual) && Number.isFinite(expected));
  assert.ok(Math.abs(actual - expected) < .001, `${message}: ${actual} != ${expected}`);
};
function library() {
  const window = {};
  vm.runInNewContext(fs.readFileSync(path.join(root, 'crt-packs.js'), 'utf8'), {window});
  return window.CrtPacks;
}
function bounded(rect, outer) {
  for (const key of ['left','top','width','height']) assert.ok(Number.isFinite(rect[key]), key);
  assert.ok(rect.width > 0 && rect.height > 0);
  assert.ok(rect.left >= outer.left - .001 && rect.top >= outer.top - .001);
  assert.ok(rect.left + rect.width <= outer.left + outer.width + .001);
  assert.ok(rect.top + rect.height <= outer.top + outer.height + .001);
}
function openingRect(info, canvas, opening = info.opening) {
  const scale = canvas.width / info.width;
  return {left:canvas.left + opening[0]*scale, top:canvas.top + opening[1]*scale,
    width:opening[2]*scale, height:opening[3]*scale};
}
function polygon(clip) {
  assert.match(clip, /^polygon\(.+\)$/);
  return clip.slice(8,-1).split(',').map(pair => {
    assert.match(pair.trim(), /^-?\d+(?:\.\d+)?%\s+-?\d+(?:\.\d+)?%$/);
    return pair.trim().split(/\s+/).map(parseFloat);
  });
}
function projected(points, clip, rect, canvas, info, outer) {
  const values = polygon(clip), scale = canvas.width/info.width;
  assert.equal(values.length, points.length);
  values.forEach(([x,y], i) => {
    const px = rect.left + x*rect.width/100, py = rect.top + y*rect.height/100;
    close(px, canvas.left + points[i][0]*scale, `point ${i} x`);
    close(py, canvas.top + points[i][1]*scale, `point ${i} y`);
    assert.ok(px >= outer.left-.001 && px <= outer.left+outer.width+.001);
    assert.ok(py >= outer.top-.001 && py <= outer.top+outer.height+.001);
  });
}

test('Sony Salle rétro : catalogue distinct, défaut 4:3 / 25 % / 2 px / aperture et modèle inconnu', () => {
  const c = library(), ids = Array.from(c.catalog, p => p.id);
  assert.deepEqual(ids, ['broadcast21','sonyrackrgbsalon','sonyroom','off']);
  assert.equal(new Set(ids).size, ids.length);
  const preset = c.catalog.find(p => p.id === 'sonyroom');
  assert.equal(preset.name, 'Sony HR Trinitron · Salle rétro');
  assert.equal(preset.defaultMode, 'classic');
  assert.deepEqual(plain(c.normalize({pack:'sonyroom'})), {
    pack:'sonyroom', mode:'classic', intensity:25, pitch:2, mask:'aperture', input:'SDI 1', tone:true
  });
  assert.doesNotMatch(`${preset.name} ${preset.label}`, /\d\s*(?:″|"|pouces?|inches?)/i);
  assert.equal(c.photoPack('sonyroom'), true);
  assert.equal(c.photoPack('off'), false);
  assert.equal(c.photoInfo('unknownmodelid'), null);
  assert.equal(c.photoPack('unknownmodelid'), false);
  assert.equal(c.normalize({pack:'unknownmodelid'}).pack, 'broadcast21');
  assert.equal(c.normalize(null).pack, 'broadcast21');
  assert.equal(c.photoInfo('broadcast21').src, 'assets/crt-overlays/sony-broadcast21-user/broadcast21.png');
  assert.equal(c.photoInfo('sonyrackrgbsalon').src, 'assets/crt-overlays/sony-rack-user/monitor-rgb-dual-bkm.svg');
  assert.notEqual(c.photoInfo('sonyroom').src, c.photoInfo('broadcast21').src);
  assert.notEqual(c.photoInfo('sonyroom').src, c.photoInfo('sonyrackrgbsalon').src);
});

test('Sony Salle rétro : métadonnées identiques au reçu, hors masque ajouté au runtime', () => {
  const g = receipt(), info = plain(library().photoInfo('sonyroom'));
  const {bezelMask, ...metadata} = info;
  assert.deepEqual(metadata, g.geometry);
  assert.ok(bezelMask);
  assert.equal(Object.hasOwn(g.geometry, 'bezelMask'), false);
  assert.deepEqual(g.masterSize, [2816,1584]);
  assert.deepEqual(g.runtimeSize, [1920,1080]);
  assert.equal(info.src, 'assets/crt-overlays/sony-room-user/sony-room-overlay-hd.png');
  assert.deepEqual([info.width,info.height], g.runtimeSize);
});

test('Sony Salle rétro : deux PNG RGBA intègres, dimensions IHDR et preuve alpha du reçu', () => {
  const g = receipt();
  const expected = {
    'sony-room-overlay.png': {size:[2816,1584], hash:'07b087fd92c0848b88ffbdb5fe3aab789b52bf05b92c275179755cc82699043a'},
    'sony-room-overlay-hd.png': {size:[1920,1080], hash:'b8ee8b7ae9d49954b9432c4b1c2f8e5bb63386b7edd86f5dd32b472b4afd2d42'}
  };
  assert.deepEqual(Object.keys(g.sha256).sort(), Object.keys(expected).sort());
  for (const [name, data] of Object.entries(expected)) {
    const bytes = read(name);
    assert.equal(bytes.subarray(0,8).toString('hex'), '89504e470d0a1a0a', name);
    assert.equal(bytes.readUInt32BE(8), 13, 'taille du chunk IHDR');
    assert.equal(bytes.subarray(12,16).toString(), 'IHDR');
    assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)], data.size, name);
    assert.equal(bytes[24], 8, '8 bits par canal');
    assert.equal(bytes[25], 6, 'RGBA avec canal alpha');
    assert.equal(sha(bytes), data.hash, name);
    assert.equal(g.sha256[name], data.hash, `reçu ${name}`);
  }
  assert.notEqual(expected['sony-room-overlay.png'].hash, expected['sony-room-overlay-hd.png'].hash);
  // Le reçu atteste l'alpha natif ; aucun décodage ni inspection des images source n'est nécessaire.
  assert.equal(g.nativeTransparentPixels, 485798);
  assert.deepEqual(g.nativeAlphaHoleBounds, [1014,469,806,621]);
  assert.equal(g.transparentComponents, 1);
  assert.equal(g.opaqueSceneEdges, true);
  assert.equal(g.postprocessedAlphaRemoval, false);
  const [x,y,w,h] = g.nativeAlphaHoleBounds;
  bounded({left:x,top:y,width:w,height:h}, {left:0,top:0,width:g.masterSize[0],height:g.masterSize[1]});
  assert.ok(g.nativeTransparentPixels > 0 && g.nativeTransparentPixels <= w*h);
});

test('Sony Salle rétro : 21 hotspots simulés, quatre molettes et dix-sept boutons bornés', () => {
  const info = plain(library().photoInfo('sonyroom')), spots = info.hotspots;
  assert.deepEqual(spots, receipt().geometry.hotspots);
  assert.equal(spots.length, 21);
  assert.equal(new Set(spots.map(h => h.id)).size, 21);
  assert.deepEqual(spots.filter(h => h.key).map(h => h.key).sort(), ['bright','chroma','contrast','phase']);
  assert.equal(spots.filter(h => h.kind === 'knob').length, 4);
  assert.equal(spots.filter(h => h.kind === 'button').length, 17);
  assert.deepEqual(spots.filter(h => h.action).map(h => h.action).sort(), [
    'settings','settings','source-live','source-smpte','wide','classic','scan','underscan','hv','blue','mono','retro',
    'mask','reset','settings','source-live','power'
  ].sort());
  for (const h of spots) {
    assert.ok(typeof h.id === 'string' && h.id.trim());
    assert.ok(typeof h.label === 'string' && h.label.trim());
    assert.equal(h.simulated, true, h.id);
    assert.notEqual(!!h.key, !!h.action, h.id);
    assert.equal(h.kind, h.key ? 'knob' : 'button');
    bounded({left:h.x,top:h.y,width:h.width,height:h.height}, {left:0,top:0,width:100,height:100});
    assert.equal(h.rectPixels.length, 4);
    const [x,y,w,hp] = h.rectPixels;
    bounded({left:x,top:y,width:w,height:hp}, {left:0,top:0,width:info.width,height:info.height});
    close(h.x, x/info.width*100); close(h.y, y/info.height*100);
    close(h.width, w/info.width*100); close(h.height, hp/info.height*100);
  }
  assert.equal(spots.find(h => h.id === 'controller-jog').action, 'settings');
  assert.equal(spots.find(h => h.id === 'controller-settings').action, 'settings');
  assert.equal(spots.find(h => h.id === 'monitor-power').action, 'power');
});

test('Sony Salle rétro : ouverture et contour natif bombé à 21 points, pas de rectangle inventé', () => {
  const info = plain(library().photoInfo('sonyroom')), [x,y,w,h] = info.opening;
  bounded({left:x,top:y,width:w,height:h}, {left:0,top:0,width:info.width,height:info.height});
  const points = info.screenPathPixels;
  assert.equal(points.length, 21);
  assert.equal(new Set(points.map(p => p.join(','))).size, 21);
  for (const point of points) {
    assert.equal(point.length, 2);
    assert.ok(point.every(Number.isFinite));
    assert.ok(point[0] >= x-.001 && point[0] <= x+w+.001);
    assert.ok(point[1] >= y-.001 && point[1] <= y+h+.001);
  }
  const top = points.filter(p => p[1] < y+h*.1), bottom = points.filter(p => p[1] > y+h*.9);
  assert.ok(new Set(top.map(p => p[1])).size > 3, 'bord supérieur courbe');
  assert.ok(new Set(bottom.map(p => p[1])).size > 3, 'bord inférieur courbe');
});

test('Sony Salle rétro : scène entière 16:9 contain centrée avec marges sur cinq viewports', () => {
  const c = library(), info = c.photoInfo('sonyroom');
  for (const [w,h] of viewports) {
    const canvas = c.photoRect('sonyroom',w,h), scale = Math.min(w/info.width,h/info.height);
    close(canvas.width, info.width*scale); close(canvas.height, info.height*scale);
    close(canvas.width/canvas.height, 16/9);
    close(canvas.left, (w-canvas.width)/2); close(canvas.top, (h-canvas.height)/2);
    bounded(canvas, {left:0,top:0,width:w,height:h});
    assert.ok(Math.abs(canvas.width-w)<.001 || Math.abs(canvas.height-h)<.001, 'contain maximal');
    if (Math.abs(w/h-16/9) > .001) assert.ok(canvas.left > 0 || canvas.top > 0, 'marge visible sans recadrage');
    bounded(openingRect(info,canvas), canvas);
  }
});

test('Sony Salle rétro : vidéo 4:3 ou 16:9 contain dans le verre, sans étirement', () => {
  const c = library(), info = c.photoInfo('sonyroom');
  for (const [w,h] of viewports) {
    const canvas = c.photoRect('sonyroom',w,h), opening = openingRect(info,canvas);
    for (const [mode,ratio] of modes) {
      const r = c.frameRect('sonyroom',mode,w,h), expectedW = Math.min(opening.width,opening.height*ratio);
      close(r.width, expectedW); close(r.height, expectedW/ratio); close(r.width/r.height, ratio);
      close(r.left+r.width/2, opening.left+opening.width/2);
      close(r.top+r.height/2, opening.top+opening.height/2);
      assert.equal(r.border, 0);
      bounded(r, opening); bounded(r, {left:0,top:0,width:w,height:h});
    }
  }
});

test('Sony Salle rétro : insert runtime apertureIn .94, 16:9 centré et contenu', () => {
  const c = library(), info = plain(c.photoInfo('sonyroom')), mask = info.bezelMask;
  assert.deepEqual(plain(c.bezelInfo('sonyroom')), mask);
  assert.equal(mask.render, 'css'); assert.equal(mask.apertureRadius, 0);
  const [x,y,w,h] = info.opening, aw = Math.min(w*.94,h*.9*16/9), ah = aw*9/16;
  const expected = [x+(w-aw)/2,y+(h-ah)/2,aw,ah];
  mask.aperturePixels.forEach((n,i) => close(n, expected[i]));
  const [mx,my,mw,mh] = mask.aperturePixels;
  close(mw/mh, 16/9);
  assert.ok(mx > x && my > y && mx+mw < x+w && my+mh < y+h);
  assert.deepEqual(mask.aperturePathPixels, [[mx,my],[mx+mw,my],[mx+mw,my+mh],[mx,my+mh]]);
  for (const [vw,vh] of viewports) {
    const canvas = c.photoRect('sonyroom',vw,vh), aperture = openingRect(info,canvas,mask.aperturePixels);
    bounded(aperture, openingRect(info,canvas));
    for (const [mode,ratio] of modes) {
      const r = c.photoMaskRect('sonyroom',mode,vw,vh), pw = Math.min(aperture.width,aperture.height*ratio);
      close(r.width, pw); close(r.height, pw/ratio); close(r.width/r.height, ratio);
      close(r.left+r.width/2, aperture.left+aperture.width/2);
      close(r.top+r.height/2, aperture.top+aperture.height/2);
      bounded(r, aperture); bounded(r, canvas);
    }
  }
});

test('Sony Salle rétro : contours et masque correctement projetés sur cinq viewports, aussi en underscan', () => {
  const c = library(), info = c.photoInfo('sonyroom');
  for (const [w,h] of viewports) {
    const canvas = c.photoRect('sonyroom',w,h), opening = openingRect(info,canvas);
    projected(info.screenPathPixels, c.maskOuterClip('sonyroom',canvas,w,h), canvas,canvas,info,opening);
    for (const [mode] of modes) for (const masked of [false,true]) for (const underscan of [false,true]) {
      const original = masked ? c.photoMaskRect('sonyroom',mode,w,h) : c.frameRect('sonyroom',mode,w,h);
      const rect = underscan ? {left:original.left+original.width*.06,top:original.top+original.height*.06,
        width:original.width*.88,height:original.height*.88} : original;
      const points = masked ? info.bezelMask.aperturePathPixels : info.screenPathPixels;
      const clip = c.photoClip('sonyroom',rect,w,h,masked);
      // Les pourcentages peuvent dépasser 0..100 en contain/underscan : la projection source reste bornée au verre.
      projected(points,clip,rect,canvas,info,opening);
      if (!masked) assert.equal(clip, c.photoClip('sonyroom',rect,w,h));
      assert.notEqual(c.photoClip('sonyroom',rect,w,h,false), c.photoClip('sonyroom',rect,w,h,true));
    }
  }
  assert.equal(c.photoClip('off',{left:0,top:0,width:1,height:1},1920,1080), '');
  assert.equal(c.photoClip('unknownmodelid',{left:0,top:0,width:1,height:1},1920,1080), '');
});

test('Sony Salle rétro : trois indicateurs bornés et couche HTML/CSS unique non interactive', () => {
  const info = plain(library().photoInfo('sonyroom')), ip = info.indicatorPixels;
  assert.deepEqual(ip, receipt().geometry.indicatorPixels);
  assert.deepEqual(Object.keys(ip).sort(), ['overload','power','standby']);
  for (const rect of Object.values(ip)) {
    assert.equal(rect.length, 4);
    const [x,y,w,h] = rect;
    bounded({left:x,top:y,width:w,height:h}, {left:0,top:0,width:info.width,height:info.height});
    for (const [vw,vh] of viewports) {
      const canvas = library().photoRect('sonyroom',vw,vh);
      bounded(openingRect(info,canvas,rect), canvas);
    }
  }
  const html = fs.readFileSync(path.join(root,'index.html'),'utf8');
  assert.equal((html.match(/\bid=["']crtphotoindicators["']/g)||[]).length, 1);
  assert.match(html, /<div\b[^>]*\bid="crtphotoindicators"[^>]*\baria-hidden="true"[^>]*\bhidden\b[^>]*><\/div>/);
  assert.deepEqual(Array.from(html.matchAll(/data-crt-pack="([^"]+)"/g),m=>m[1]), ['broadcast21','sonyrackrgbsalon','sonyroom','off']);
  const choice = html.match(/<button\b[^>]*data-crt-pack="sonyroom"[^>]*>[\s\S]*?<\/button>/);
  assert.ok(choice); assert.match(choice[0], /\bdata-f\b/);
  assert.match(choice[0], /aria-pressed="false"/);
  assert.match(choice[0], /Sony HR Trinitron · Salle rétro/);
  assert.doesNotMatch(choice[0], /\d\s*(?:″|pouces?|inches?)/i);
  const css = fs.readFileSync(path.join(root,'crt-packs.css'),'utf8');
  const layer = css.match(/#crtphotoindicators\s*\{([^}]+)\}/);
  const led = css.match(/\.crt-room-led\s*\{([^}]+)\}/);
  assert.ok(layer); assert.ok(led);
  assert.match(layer[1], /pointer-events\s*:\s*none\b/);
  assert.match(layer[1], /position\s*:\s*absolute\b/);
  assert.match(layer[1], /inset\s*:\s*0\b/);
  assert.match(led[1], /pointer-events\s*:\s*none\b/);
  assert.match(css, /#crtphotoindicators\[hidden\]\s*\{[^}]*display\s*:\s*none\s*!important/);
});
