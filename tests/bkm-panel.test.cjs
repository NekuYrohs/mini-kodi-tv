'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
function load() {
  const context = {window: {innerWidth: 1280, innerHeight: 720}, console};
  vm.runInNewContext(fs.readFileSync(path.join(root, 'crt-packs.js'), 'utf8'), context);
  return context.window.CrtPacks;
}
function element(attrs = {}) {
  const classes = new Set();
  return {attrs, style: {}, hidden: false, disabled: false, tagName: 'BUTTON',
    classList: {toggle(k, on) {if (on) classes.add(k); else classes.delete(k);}, contains(k) {return classes.has(k);}},
    setAttribute(k, v) {attrs[k] = String(v);}, getAttribute(k) {return attrs[k];},
    removeAttribute(k) {delete attrs[k];}, hasAttribute(k) {return k in attrs;},
    closest() {return this;}, contains() {return true;}, focus() {},
    querySelectorAll() {return [];},
    getBoundingClientRect() {return {left: 0, top: 0, width: 1280, height: 720};}};
}
function fixture() {
  const api = load(), saved = {}, nodes = {};
  for (const id of ['crtbkmpanel', 'bkm-tv-led', 'bkm-radio-led', 'bkm-standby-led',
    'bkm-signal-label', 'bkm-input-label', 'crtmenu']) nodes[id] = element();
  const actions = ['less', 'more', 'scan', 'wide', 'classic', 'input-sdi1', 'input-sdi2', 'input-rgb']
    .map(a => element({'data-crt-bkm-action': a}));
  const models = ['bkm10', 'bkm15', 'off'].map(a => element({'data-crt-bkm-model': a}));
  const video = element(), player = element(); video.src = 'media://unchanged';
  let opened = true, guide = false, playback = 'playing', kind = 'tv', crt;
  const doc = {getElementById: id => nodes[id] || null, body: {contains: () => true},
    activeElement: null, querySelectorAll: s => s === '[data-crt-bkm-action]' ? actions :
      s === '[data-crt-bkm-model]' ? models : []};
  crt = api.create({doc, load: (k, d) => saved[k] || d, save: (k, v) => {saved[k] = v;},
    getVideo: () => video, getPlayer: () => player, playerOpen: () => opened,
    guideOpen: () => guide, getPlayback: () => playback, getMediaKind: () => kind,
    cancelNumber() {}, refresh() {crt.apply(); crt.layout();}});
  return {api, crt, nodes, actions, models, saved, video,
    set(x) {if ('opened' in x) opened = x.opened; if ('guide' in x) guide = x.guide;
      if ('playback' in x) playback = x.playback; if ('kind' in x) kind = x.kind; crt.sync();}};
}
test('BKM : préférence indépendante et valeurs invalides rejetées', () => {
  const api = load();
  for (const value of [null, undefined, {}, {model: 'invalid'}])
    assert.equal(api.normalizeBkm(value).model, 'bkm10');
  for (const model of ['bkm10', 'bkm15', 'off']) assert.equal(api.normalizeBkm({model}).model, model);
  assert.equal(Object.keys(api.normalize({bkm: {model: 'bkm15'}})).length, 7);
});
test('BKM : TV, radio et attente suivent seulement les états explicites', () => {
  const api = load();
  assert.equal(api.signalState('tv', 'playing', true), 'tv');
  assert.equal(api.signalState('radio', 'playing', true), 'radio');
  for (const playback of ['loading', 'buffering', 'error', 'idle'])
    assert.equal(api.signalState('radio', playback, true), 'standby');
  assert.equal(api.signalState('radio', 'playing', false), 'standby');
});
test('classification radio : groupe ou métadonnée, jamais une chaîne musicale par défaut', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const source = html.match(/^function channelMediaKind\(c\).*$/m)[0];
  const context = {}; vm.runInNewContext(source, context);
  for (const c of [{isRadio: true}, {mediaType: 'radio'}, {type: 'RADIO'}, {group: 'Radios françaises'}, {group: 'Radio / FM'}])
    assert.equal(context.channelMediaKind(c), 'radio');
  for (const c of [null, {}, {group: 'Musique'}, {name: 'Music TV'}, {group: 'Radiotélévision'}])
    assert.equal(context.channelMediaKind(c), 'tv');
});
test('BKM retiré : les deux écrans actifs refusent le retour aux modèles historiques', () => {
  const f = fixture();
  for (const pack of ['broadcast21', 'sonyrackrgbsalon']) {
    f.crt.set('pack', pack);
    for (const removed of ['bvm20', 'pvm20', 'legacy']) {
      f.crt.set('pack', removed);
      assert.equal(f.crt.state().pack, pack);
      assert.equal(f.nodes.crtbkmpanel.hidden, true);
      assert.equal(f.nodes.crtbkmpanel.getAttribute('data-bkm-model'), 'bkm10');
    }
  }
});
test('BKM : changements persistés sans toucher au premier BVM ni au média', () => {
  const f = fixture(); f.crt.set('pack', 'bvm20'); f.crt.setBkm('bkm15');
  assert.equal(f.crt.bkmState().model, 'bkm15');
  assert.equal(f.saved['mkt.bkmPanel'].model, 'bkm15');
  const copy = f.crt.bkmState(); copy.model = 'off'; assert.equal(f.crt.bkmState().model, 'bkm15');
  f.crt.setBkm('invalid'); assert.equal(f.crt.bkmState().model, 'bkm15');
  f.crt.setBkm('off'); assert.equal(f.nodes.crtbkmpanel.hidden, true);
  assert.equal(f.saved['mkt.bvm'], undefined); assert.equal(f.video.src, 'media://unchanged');
});
test('BKM retiré : les anciennes commandes ne modifient ni le pack ni la source', () => {
  const f = fixture();
  const click = a => f.crt.click(f.actions.find(x => x.attrs['data-crt-bkm-action'] === a));
  for (const pack of ['broadcast21', 'sonyrackrgbsalon', 'off']) {
    f.crt.set('pack', pack);
    const before = JSON.stringify(f.crt.state());
    for (const a of ['more', 'scan', 'wide', 'classic', 'input-rgb', 'input-sdi1']) click(a);
    assert.equal(JSON.stringify(f.crt.state()), before);
    assert.equal(f.video.src, 'media://unchanged');
  }
});

test('M3U : radio explicite reconnue sans ajouter de faux champ aux chaînes normales', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const parse = html.match(/^function parseM3u\(txt\)\{[\s\S]*?^\}/m)[0];
  const kind = html.match(/^function channelMediaKind\(c\).*$/m)[0];
  const context = {hueOf: () => 0}; vm.runInNewContext(parse + '\n' + kind, context);
  const channels = context.parseM3u('#EXTM3U\n#EXTINF:-1 is-radio="true",Station FM\nhttps://example.invalid/radio.m3u8\n#EXTINF:-1 tvg-type="radio",Station 2\nhttps://example.invalid/radio2.m3u8\n#EXTINF:-1 group-title="Musique",Music TV\nhttps://example.invalid/tv.m3u8');
  assert.equal(context.channelMediaKind(channels[0]), 'radio');
  assert.equal(context.channelMediaKind(channels[1]), 'radio');
  assert.equal(context.channelMediaKind(channels[2]), 'tv');
  assert.equal('isRadio' in channels[2], false); assert.equal('mediaType' in channels[2], false);
});
