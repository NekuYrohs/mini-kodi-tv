'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const script = fs.readFileSync(path.join(__dirname, '..', 'crt-rgb.js'), 'utf8');

function fixture(options = {}) {
  const nodes = {};
  for (const id of ['crtrgblight', 'crtrgblightbottom', 'crtrgbcontrols', 'crtrgbstatus', 'crtrgbspeed']) {
    nodes[id] = {hidden:false, attrs:{}, style:{setProperty(k,v){this[k]=v}}, setAttribute(k,v){this.attrs[k]=v}};
  }
  const handlers = {};
  const doc = {hidden:false, getElementById:id=>nodes[id]||null, querySelectorAll:()=>[],
    addEventListener:(name,fn)=>{handlers[name]=fn}};
  let available = true, saved = null, stopped = 0, closed = 0, requests = 0, raf, pack = 'sonyrackrgb';
  const storage = {'mkt.rgbRack': options.saved || {}};
  const track = {stop(){stopped++}};
  const stream = {getTracks:()=>[track],getAudioTracks:()=>[track]};
  let resolveMic, rejectMic;
  const request = new Promise((resolve,reject)=>{resolveMic=resolve;rejectMic=reject});
  class Audio {
    createMediaStreamSource(){return {connect(){},disconnect(){}}}
    createAnalyser(){return {fftSize:0,frequencyBinCount:128,getByteFrequencyData(a){a.fill(128)}}}
    resume(){return Promise.resolve()}
    close(){closed++;return Promise.resolve()}
  }
  const window = {navigator:{mediaDevices:{getUserMedia:()=>{requests++;return request}}}, AudioContext:Audio,
    requestAnimationFrame:fn=>{raf=fn;return 1}, cancelAnimationFrame(){},addEventListener(){}};
  vm.runInNewContext(script,{window,Promise,Uint8Array});
  const api = window.CrtRgb.create({doc, load:key=>storage[key]||{},save:(key,value)=>{storage[key]=value;saved={key,value}},
    pack:()=>pack,selected:()=>true,available:()=>available});
  return {api,nodes,doc,handlers,track,stream,resolveMic,rejectMic,
    setAvailable(v){available=v},setPack(v){pack=v},stats:()=>({stopped,closed,saved,requests}),tick(){raf(100)}};
}
const flush = () => new Promise(resolve => setImmediate(resolve));

test('RGB : modes, couleurs et vitesse sont mémorisés séparément', () => {
  const f=fixture();
  assert.equal(f.nodes.crtrgblight.attrs['data-mode'],'slide');
  assert.equal(f.stats().requests,0);
  f.api.select('mode','pulse');
  assert.equal(f.nodes.crtrgblight.attrs['data-mode'],'pulse');
  f.api.select('color','blue');
  assert.equal(f.nodes.crtrgblight.attrs['data-mode'],'solid');
  assert.equal(f.nodes.crtrgblight.style['--rgb-color'],'#3988ff');
  assert.equal(f.nodes.crtrgblightbottom.attrs['data-mode'],'solid');
  assert.equal(f.nodes.crtrgblightbottom.style['--rgb-color'],'#3988ff');
  assert.equal(f.stats().saved.key,'mkt.rgbRack');
  assert.equal(f.stats().saved.value.mode,'solid');
  assert.equal(f.stats().requests,0);
  f.api.select('speed','-1');
  assert.equal(f.nodes.crtrgbspeed.textContent,'5 s');
  assert.equal(f.nodes.crtrgblightbottom.style['--rgb-speed'],'5s');
  const restored=fixture({saved:f.stats().saved.value});
  assert.equal(restored.nodes.crtrgblight.attrs['data-mode'],'solid');
  assert.equal(restored.nodes.crtrgblight.style['--rgb-color'],'#3988ff');
});

test('RGB micro : activation explicite, analyse et arrêt au changement de cadre', async () => {
  const f=fixture();f.api.select('mode','mic');assert.equal(f.stats().requests,1);f.resolveMic(f.stream);await flush();
  assert.match(f.nodes.crtrgbstatus.textContent,/Micro actif/);
  assert.equal(f.stats().saved, null, 'le micro ne se réactive pas au redémarrage');
  f.tick();
  assert.ok(Number(f.nodes.crtrgblight.style.opacity)>0);
  assert.match(f.nodes.crtrgblight.style.filter,/hue-rotate/);
  assert.equal(f.nodes.crtrgblightbottom.style.opacity,f.nodes.crtrgblight.style.opacity);
  assert.equal(f.nodes.crtrgblightbottom.style.filter,f.nodes.crtrgblight.style.filter);
  f.setAvailable(false);f.api.sync();
  assert.equal(f.stats().stopped,1);
  assert.equal(f.stats().closed,1);
  assert.equal(f.nodes.crtrgblight.attrs['data-mode'],'slide');
});

test('RGB micro : annulation pendant la demande et refus ne conservent aucun accès', async () => {
  const f=fixture();f.api.select('mode','mic');f.api.select('mode','off');f.resolveMic(f.stream);await flush();
  assert.equal(f.stats().stopped,1);
  assert.equal(f.nodes.crtrgblight.attrs['data-mode'],'off');
  const denied=fixture();denied.api.select('mode','mic');denied.rejectMic(new Error('denied'));await flush();
  assert.match(denied.nodes.crtrgbstatus.textContent,/refusé/);
  assert.equal(denied.nodes.crtrgblight.attrs['data-mode'],'slide');
});

test('RGB micro : passage en arrière-plan arrête la capture', async () => {
  const f=fixture();f.api.select('mode','mic');f.resolveMic(f.stream);await flush();
  f.doc.hidden=true;f.handlers.visibilitychange();
  assert.equal(f.stats().stopped,1);
});

test('RGB : préférences distinctes entre les deux cadres et arrêt du micro au changement', async () => {
  const f=fixture();
  f.api.select('color','red');
  f.setPack('sonyrackrgbcolor');f.api.sync();
  assert.equal(f.nodes.crtrgblight.attrs['data-mode'],'slide');
  f.api.select('color','blue');
  assert.equal(f.stats().saved.key,'mkt.rgbRackColor');
  f.api.select('mode','mic');f.resolveMic(f.stream);await flush();
  f.setPack('sonyrackrgb');f.api.sync();
  assert.equal(f.stats().stopped,1);
  assert.equal(f.nodes.crtrgblight.attrs['data-mode'],'solid');
  assert.equal(f.nodes.crtrgblight.style['--rgb-color'],'#ff3030');
  f.setPack('sonyrackrgbcolor');f.api.sync();
  assert.equal(f.nodes.crtrgblight.style['--rgb-color'],'#3988ff');
});

test('RGB salon : ses préférences restent indépendantes du rack color existant', () => {
  const f=fixture();
  f.setPack('sonyrackrgbcolor'); f.api.sync(); f.api.select('color','blue');
  assert.equal(f.stats().saved.key,'mkt.rgbRackColor');
  f.setPack('sonyrackrgbsalon'); f.api.sync();
  assert.equal(f.nodes.crtrgblight.attrs['data-mode'],'slide');
  f.api.select('color','cyan');
  assert.equal(f.stats().saved.key,'mkt.rgbRackSalon');
  assert.equal(f.nodes.crtrgblightbottom.style['--rgb-color'],'#22e7ed');
  f.setPack('sonyrackrgbcolor'); f.api.sync();
  assert.equal(f.nodes.crtrgblight.style['--rgb-color'],'#3988ff');
  f.setPack('sonyrackrgbsalon'); f.api.sync();
  assert.equal(f.nodes.crtrgblight.style['--rgb-color'],'#22e7ed');
});
