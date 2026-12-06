'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '..', 'crt-monitor.js'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, '..', 'crt-monitor.css'), 'utf8');
const plain = x => JSON.parse(JSON.stringify(x));

/* Petit DOM déterministe : pas de dépendance ni téléchargement de navigateur.
   Les tests appellent les fonctions publiques et dispatchent les vrais
   listeners drag/focus. Aucun code d'application dupliqué dans le fixture. */
class Element {
  constructor(tag, doc) {
    this.tagName = tag.toUpperCase(); this.ownerDocument = doc;
    this.parentNode = null; this.children = []; this.attrs = {}; this.style = {};
    this.className = ''; this.hidden = false; this.disabled = false; this.textContent = '';
    this.tabIndex = 0; this.listeners = {}; this.clientWidth = 1280; this.clientHeight = 720;
    this.classList = {
      contains: name => this.className.split(/\s+/).includes(name),
      toggle: (name, on) => {
        const classes = this.className.split(/\s+/).filter(Boolean);
        const next = on ? [...new Set([...classes, name])] : classes.filter(x => x !== name);
        this.className = next.join(' ');
      }
    };
  }
  get firstChild() { return this.children[0] || null; }
  get lastChild() { return this.children[this.children.length - 1] || null; }
  appendChild(el) { el.parentNode = this; this.children.push(el); return el; }
  removeChild(el) { this.children.splice(this.children.indexOf(el), 1); el.parentNode = null; return el; }
  contains(el) { return this === el || this.children.some(x => x.contains(el)); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.hasAttribute(k) ? this.attrs[k] : null; }
  hasAttribute(k) { return Object.hasOwn(this.attrs, k); }
  removeAttribute(k) { delete this.attrs[k]; }
  matches(selector) {
    if (selector.startsWith('#')) return this.id === selector.slice(1);
    if (selector.startsWith('.')) return this.classList.contains(selector.slice(1));
    const attr = /^\[([^=\]]+)(?:="([^"]*)")?\]$/.exec(selector);
    if (attr) return this.hasAttribute(attr[1]) && (attr[2] === undefined || this.getAttribute(attr[1]) === attr[2]);
    return this.tagName === selector.toUpperCase();
  }
  querySelectorAll(selector) {
    const output = [], choices = selector.split(',');
    const walk = el => { for (const child of el.children) { if (choices.some(s => child.matches(s))) output.push(child); walk(child); } };
    walk(this); return output;
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
  focus() { this.ownerDocument.activeElement = this; }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  removeEventListener(type, fn) { this.listeners[type] = (this.listeners[type] || []).filter(x => x !== fn); }
  dispatch(type, event = {}) { for (const fn of [...(this.listeners[type] || [])]) fn(event); }
  getBoundingClientRect() { return {left: 0, top: 0, width: 1280, height: 720}; }
}
function fixture(options = {}) {
  const doc = {listeners: {}, activeElement: null};
  doc.body = new Element('body', doc);
  doc.createElement = tag => new Element(tag, doc);
  doc.addEventListener = Element.prototype.addEventListener;
  doc.removeEventListener = Element.prototype.removeEventListener;
  doc.dispatch = Element.prototype.dispatch;
  doc.getElementById = id => doc.body.querySelector('#' + id);
  const window = {document: doc, listeners: {}, addEventListener: Element.prototype.addEventListener,
    removeEventListener: Element.prototype.removeEventListener};
  const timers = new Map(); let timerId = 0;
  window.setTimeout = fn => { timers.set(++timerId, fn); return timerId; };
  window.clearTimeout = id => timers.delete(id);
  vm.runInNewContext(source, {window, console});
  const exported = window.CrtMonitor;
  const player = doc.body.appendChild(doc.createElement('section'));
  player.id = 'pl';
  const frame = player.appendChild(doc.createElement('div')); frame.id = 'crtframe';
  const video = player.appendChild(doc.createElement('video')); video.id = 'vid';
  video.src = 'media://keep-connected'; video.srcObject = {stream: true}; video.muted = !!options.muted;
  video.style = {left: '100px', top: '40px', width: '800px', height: '600px', filter: 'sepia(.2)', transform: 'rotate(1deg)', visibility: 'visible', objectFit: 'contain', borderRadius: '8px'};
  video.load = video.play = video.pause = () => { throw new Error('Le moteur ne doit pas piloter le flux'); };
  const origin = player.appendChild(doc.createElement('button')); origin.textContent = 'Image'; origin.focus();
  const saved = options.saved ? plain(options.saved) : {};
  const writes = [], loads = [], consumed = [], moves = [];
  let opened = true, guide = false, crtMenu = false, pack = 'bvm20', mode = 'classic', intensity = 25;
  let playback = 'playing', kind = 'tv', refreshes = 0, cancellations = 0, api;
  let hotspots = [
    {action: 'settings', label: 'Réglages image', x: 84, y: 91, width: 8, height: 6},
    {action: 'power', label: 'Power', x: 92, y: 91, width: 6, height: 6},
    {key: 'phase', label: 'Phase physique', x: 25, y: 89, width: 5, height: 7},
    {key: 'chroma', label: 'Chroma physique', x: 35, y: 89, width: 5, height: 7}
  ];
  let canvas = {left: 20, top: 10, width: 1200, height: 680};
  const host = {doc, load(k, fallback) { loads.push(k); return Object.hasOwn(saved, k) ? saved[k] : fallback; },
    save(k, value) { writes.push(k); saved[k] = plain(value); },
    getVideo: () => video, getPlayer: () => player, playerOpen: () => opened, guideOpen: () => guide,
    menuOpen: () => crtMenu, getPack: () => pack, supported: p => ['bvm20', 'photo-a', 'photo-b'].includes(p),
    getMode: () => mode, setMode: v => { mode = v; }, getIntensity: () => intensity, setIntensity: v => { intensity = v; },
    refresh() { refreshes++; if (refreshes > 1000) throw new Error('Boucle refresh'); if (api) api.apply(); },
    getPlayback: () => playback, getMediaKind: () => kind, cancelNumber() { cancellations++; },
    keyName: e => e.key, consumeKey(e) { consumed.push(e.key); e.preventDefault(); e.stopPropagation(); },
    isBack: e => ['Escape', 'GoBack'].includes(e.key) || e.keyCode === 10009,
    isGreen: e => ['Green', 'ColorF1Green'].includes(e.key) || e.keyCode === 404,
    move(dir, root) { moves.push({dir, root}); }, getHotspots: () => hotspots, getCanvasRect: () => canvas};
  if (options.noOptional) { delete host.menuOpen; delete host.getHotspots; delete host.getCanvasRect; }
  api = exported.create(host);
  const node = id => doc.getElementById(id);
  const dock = node('crtmonitorcontrols'), hs = node('crtmonitorhotspots');
  const button = (action, root = dock) => root.querySelector('[data-crt-monitor-action="' + action + '"]');
  const range = (name, root = dock) => root.querySelector('[data-crt-monitor-range="' + name + '"]');
  const event = (key, rest = {}) => ({key, prevented: false, stopped: false,
    preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; }, ...rest});
  return {api, exported, host, doc, window, player, frame, video, origin, saved, writes, loads, consumed, moves,
    dock, hs, node, button, range, event, timers,
    set(values, sync = true) {
      if ('opened' in values) opened = values.opened; if ('guide' in values) guide = values.guide;
      if ('menu' in values) crtMenu = values.menu; if ('pack' in values) pack = values.pack;
      if ('mode' in values) mode = values.mode; if ('intensity' in values) intensity = values.intensity;
      if ('playback' in values) playback = values.playback; if ('kind' in values) kind = values.kind;
      if ('hotspots' in values) hotspots = values.hotspots; if ('canvas' in values) canvas = values.canvas;
      if (sync) api.sync();
    },
    get mode() { return mode; }, get intensity() { return intensity; },
    get refreshes() { return refreshes; }, get cancellations() { return cancellations; }};
}
function library() {
  const window = {}; vm.runInNewContext(source, {window}); return window.CrtMonitor;
}

test('API globale limitée aux quatre points d’entrée annoncés', () => {
  assert.deepEqual(Object.keys(library()).sort(), ['adjustRect', 'create', 'filter', 'normalize']);
});
test('normalize : valeurs par défaut et whitelist sans champs hérités du legacy', () => {
  const api = library(), expected = {phase: 0, chroma: 100, bright: 100, contrast: 100,
    underscan: false, hv: false, blue: false, mono: false, power: true, source: 'live'};
  for (const input of [null, undefined, false, 1, '', [], {}]) assert.deepEqual(plain(api.normalize(input)), expected);
  assert.deepEqual(plain(api.normalize({enabled: false, mask: 'off', opacity: .8, pitch: 8})), expected);
});
test('normalize : limites, chaînes numériques et nombres décimaux finis', () => {
  const api = library();
  assert.deepEqual(plain(api.normalize({phase: '-90', chroma: 999, bright: 0, contrast: 700})),
    {...plain(api.normalize(null)), phase: -45, chroma: 200, bright: 40, contrast: 160});
  const s = api.normalize({phase: 12.5, chroma: -1, bright: '150', contrast: -1});
  assert.equal(s.phase, 12.5); assert.equal(s.chroma, 0); assert.equal(s.bright, 150); assert.equal(s.contrast, 40);
});
test('normalize : NaN/Infinity/objets/booléens/vides ne deviennent pas zéro', () => {
  const api = library();
  for (const value of [NaN, Infinity, -Infinity, 'NaN', 'Infinity', '', '  ', null, undefined, {}, [], true, false]) {
    const s = api.normalize({phase: value, chroma: value, bright: value, contrast: value});
    assert.deepEqual([s.phase, s.chroma, s.bright, s.contrast], [0, 100, 100, 100]);
  }
});
test('normalize : booléens stricts, source locale whitelistée, pas de mutation', () => {
  const api = library(), input = {underscan: true, hv: 1, blue: 'true', mono: true, power: false, source: 'smpte', unknown: 'x'};
  const s = api.normalize(input);
  assert.deepEqual([s.underscan, s.hv, s.blue, s.mono, s.power, s.source], [true, false, false, true, false, 'smpte']);
  s.phase = 30; assert.equal(input.phase, undefined);
  for (const source of ['live', 'info', 'smpte']) assert.equal(api.normalize({source}).source, source);
  assert.equal(api.normalize({source: 'https://not-a-feed'}).source, 'live');
});
test('adjustRect : copie complète, underscan centré .88, sans mutation ni cumul', () => {
  const api = library(), r = {left: 20, top: 10, width: 1000, height: 500, border: 3};
  const clone = api.adjustRect(r, {}); assert.notEqual(clone, r); assert.deepEqual(plain(clone), r);
  const expected = {left: 80, top: 40, width: 880, height: 440, border: 3};
  assert.deepEqual(plain(api.adjustRect(r, {underscan: true})), expected);
  assert.deepEqual(plain(api.adjustRect(r, {underscan: true})), expected);
  assert.equal(r.width, 1000);
});
test('filter : chaîne déterministe, ordre mono/blue original et normalisation', () => {
  const api = library();
  assert.equal(api.filter(null), 'hue-rotate(0deg) saturate(1) brightness(1) contrast(1)');
  assert.equal(api.filter({phase: 90, chroma: 50, bright: 120, contrast: 80, mono: true, blue: true}),
    'hue-rotate(45deg) saturate(0.5) brightness(1.2) contrast(0.8) grayscale(1) url("#bvm-blue")');
  assert.ok(!api.filter({phase: NaN}).includes('NaN'));
});
test('create : DOM hors #crtframe, dock fermé, seulement quatre ranges et un seul média', () => {
  const f = fixture();
  for (const id of ['crtmonitorfx', 'crtmonitorcontrols', 'crtmonitorhotspots', 'crtmonitorbadge']) {
    assert.equal(f.node(id).parentNode, f.player); assert.ok(!f.frame.contains(f.node(id)));
  }
  assert.equal(f.api.isOpen(), false); assert.equal(f.dock.hidden, true);
  assert.equal(f.node('crtmonitorbadge').hidden, false); assert.equal(f.node('crtmonitorfx').hidden, true);
  assert.equal(f.dock.getAttribute('role'), 'group'); assert.equal(f.dock.getAttribute('aria-modal'), null);
  assert.equal(f.dock.querySelectorAll('input').length, 4); assert.equal(f.player.querySelectorAll('video').length, 1);
  assert.deepEqual(f.loads, ['mkt.crtMonitor']);
});
test('state : clone normalisé défensif, et API d’instance complète', () => {
  const f = fixture(), state = f.api.state(); state.phase = 45; state.unknown = 1;
  assert.equal(f.api.state().phase, 0); assert.equal(f.api.state().unknown, undefined);
  for (const k of ['state', 'action', 'set', 'sync', 'apply', 'adjusted', 'filter', 'transform', 'visibility', 'click', 'input', 'handleKey', 'focus', 'close', 'isOpen', 'release']) assert.equal(typeof f.api[k], 'function');
});
test('persistance : seule mkt.crtMonitor, huit réglages whitelistés et aucun power/source', () => {
  const f = fixture();
  f.api.set('phase', 35); f.api.set('contrast', 110); f.api.action('underscan'); f.api.action('source-info'); f.api.action('power');
  assert.deepEqual([...new Set(f.writes)], ['mkt.crtMonitor']);
  assert.equal(f.saved['mkt.bvm'], undefined); assert.equal(f.saved['mkt.crtStudio'], undefined); assert.equal(f.saved['mkt.crtPacks'], undefined);
  assert.deepEqual(Object.keys(f.saved['mkt.crtMonitor'].packs.bvm20).sort(), ['phase', 'chroma', 'bright', 'contrast', 'underscan', 'hv', 'blue', 'mono'].sort());
  assert.equal(f.saved['mkt.crtMonitor'].packs.bvm20.phase, 35);
});
test('démarrage : charge les réglages, ignore un power OFF/source démo persisté', () => {
  const f = fixture({saved: {'mkt.crtMonitor': {version: 1, packs: {bvm20: {phase: -15, blue: true, power: false, source: 'info'}}}}});
  assert.equal(f.api.state().phase, -15); assert.equal(f.api.state().blue, true);
  assert.equal(f.api.state().power, true); assert.equal(f.api.state().source, 'live'); assert.equal(f.video.muted, false);
});
test('packs : réglages indépendants, reset power/source même supported → supported', () => {
  const f = fixture(); f.api.set('phase', 12); f.api.action('power'); assert.equal(f.video.muted, true);
  f.set({pack: 'photo-a'}, false);
  assert.equal(f.api.visibility(), 'visible'); assert.equal(f.api.state().phase, 0); assert.equal(f.video.muted, false);
  f.api.set('phase', -30); f.api.action('source-smpte');
  f.set({pack: 'bvm20'}); assert.equal(f.api.state().phase, 12); assert.equal(f.api.state().power, true); assert.equal(f.api.state().source, 'live');
  f.set({pack: 'photo-a'}); assert.equal(f.api.state().phase, -30); assert.equal(f.api.state().source, 'live');
});
test('données storage mal formées et noms de packs dangereux ignorés', () => {
  const f = fixture({saved: {'mkt.crtMonitor': JSON.parse('{"packs":{"__proto__":{"phase":45},"constructor":{"blue":true},"bvm20":{"phase":"NaN"}}}')}});
  assert.equal(f.api.state().phase, 0); f.api.set('phase', 5);
  assert.deepEqual(Object.keys(f.saved['mkt.crtMonitor'].packs), ['bvm20']);
});
test('format et scan réutilisent le host et ne polluent pas l’état/persistance moniteur', () => {
  const f = fixture(); f.api.action('format'); assert.equal(f.mode, 'wide');
  f.api.action('classic'); assert.equal(f.mode, 'classic'); f.api.action('wide'); assert.equal(f.mode, 'wide');
  f.api.action('scan'); assert.equal(f.intensity, 0); f.api.action('scan'); assert.equal(f.intensity, 25);
  assert.equal(f.writes.length, 0); assert.equal(f.api.state().mode, undefined); assert.equal(f.api.state().intensity, undefined);
});
test('power : noir + mute, reprise audio exacte, aucun style vidéo ni déconnexion', () => {
  for (const muted of [false, true]) {
    const f = fixture({muted}), before = {...f.video.style}, stream = f.video.srcObject;
    f.api.action('power'); assert.equal(f.api.state().power, false); assert.equal(f.api.visibility(), 'hidden');
    assert.equal(f.video.muted, true); assert.equal(f.node('crtmonitorfx').hidden, false);
    assert.equal(f.node('crtmonitorfx').lastChild.hidden, false);
    assert.deepEqual(f.video.style, before);
    f.api.action('power'); assert.equal(f.api.visibility(), 'visible'); assert.equal(f.video.muted, muted);
    assert.equal(f.video.src, 'media://keep-connected'); assert.equal(f.video.srcObject, stream);
  }
});
test('sources : mires locales, réveil power, audio restauré seulement au direct', () => {
  const f = fixture(); f.api.action('power'); f.api.action('source-smpte');
  assert.equal(f.api.state().power, true); assert.equal(f.api.state().source, 'smpte'); assert.equal(f.video.muted, true);
  const demo = f.node('crtmonitorfx').firstChild;
  assert.equal(demo.hidden, false); assert.match(demo.className, /demo-smpte/); assert.equal(f.api.visibility(), 'hidden');
  f.api.action('source-info'); assert.equal(demo.firstChild.hidden, false); assert.match(demo.firstChild.textContent, /DÉMONSTRATION/);
  f.api.action('source-live'); assert.equal(f.video.muted, false); assert.equal(f.api.visibility(), 'visible'); assert.equal(f.node('crtmonitorfx').hidden, true);
  assert.equal(f.video.src, 'media://keep-connected');
});
test('reset : tous les réglages, power ON et direct ; format/scan du host intacts', () => {
  const f = fixture(); f.api.set('phase', 30); f.api.set('bright', 120); f.api.action('hv'); f.api.action('blue'); f.api.action('power');
  f.set({mode: 'wide', intensity: 17}); f.api.action('reset');
  assert.deepEqual(plain(f.api.state()), plain(f.exported.normalize(null)));
  assert.equal(f.video.muted, false); assert.equal(f.mode, 'wide'); assert.equal(f.intensity, 17);
});
test('filter/transform/visibility/adjusted : valeurs actives seulement ; apply ne les pose pas', () => {
  const f = fixture(), r = {left: 0, top: 0, width: 1000, height: 500}, before = {...f.video.style};
  f.api.action('hv'); f.api.action('blue'); f.api.action('underscan');
  assert.equal(f.api.transform(), 'translate(3%, 4%) scale(.92)'); assert.match(f.api.filter(), /bvm-blue/);
  assert.equal(f.api.adjusted(r).width, 880); assert.deepEqual(f.video.style, before);
  f.set({pack: 'legacy'}); assert.equal(f.api.filter(), ''); assert.equal(f.api.transform(), ''); assert.equal(f.api.visibility(), 'visible');
  assert.deepEqual(plain(f.api.adjusted(r)), r); assert.deepEqual(f.video.style, before);
});
test('apply et sync sont idempotents, sans refresh récursif ni filtres accumulés', () => {
  const f = fixture(); f.api.action('source-smpte'); f.api.set('phase', 4);
  const count = f.refreshes, style = {...f.video.style}, expected = f.api.filter();
  for (let i = 0; i < 20; i++) { f.api.apply(); f.api.sync(); }
  assert.equal(f.refreshes, count); assert.deepEqual(f.video.style, style);
  assert.equal(f.api.filter(), expected); assert.equal(f.node('crtmonitorfx').firstChild.style.filter, expected);
});
test('géométrie fx : px non transformés ; fallback BCR transform reset puis restauré', () => {
  const f = fixture(); f.api.action('source-info'); f.api.action('hv');
  const fx = f.node('crtmonitorfx');
  assert.deepEqual([fx.style.left, fx.style.top, fx.style.width, fx.style.height], ['100px', '40px', '800px', '600px']);
  f.video.style.left = '10%'; f.video.style.transform = 'translate(30%, 40%)';
  f.player.getBoundingClientRect = () => ({left: 10, top: 20, width: 1280, height: 720});
  f.video.getBoundingClientRect = () => {
    assert.equal(f.video.style.transform, 'none'); return {left: 50, top: 80, width: 300, height: 200};
  };
  f.api.sync(); assert.deepEqual([fx.style.left, fx.style.top, fx.style.width, fx.style.height], ['40px', '60px', '300px', '200px']);
  assert.equal(f.video.style.transform, 'translate(30%, 40%)');
});
test('guide : dock/hotspots cachés, noir/mute conservés dans la vignette', () => {
  const f = fixture(); f.api.focus(); f.api.action('power');
  f.video.style = {...f.video.style, left: '600px', top: '100px', width: '260px', height: '146px'};
  f.set({guide: true});
  assert.equal(f.dock.hidden, true); assert.equal(f.hs.hidden, true); assert.equal(f.api.isOpen(), false);
  assert.equal(f.node('crtmonitorfx').hidden, false); assert.equal(f.node('crtmonitorfx').style.width, '260px'); assert.equal(f.video.muted, true);
  assert.equal(f.api.handleKey(f.event('ArrowDown')), false); assert.equal(f.api.handleKey(f.event('Green')), false);
  f.set({guide: false}); assert.equal(f.api.isOpen(), false);
});
test('CRT menu facultatif : toutes ses touches restent au CRT, commandes non exécutées', () => {
  const f = fixture(); f.api.focus(); f.set({menu: true});
  assert.equal(f.dock.hidden, true); assert.equal(f.hs.hidden, true);
  for (const key of ['B', 'Escape', 'ArrowDown', 'Enter', 'Green']) assert.equal(f.api.handleKey(f.event(key)), false);
  assert.equal(f.api.action('power'), false); assert.equal(f.api.state().power, true);
  assert.equal(fixture({noOptional: true}).api.focus(), true);
});
test('hotspots : pourcentages, toile du host, attributs accessibles et focus préservé au sync', () => {
  const f = fixture(), phase = f.range('phase', f.hs), slot = phase.parentNode;
  assert.deepEqual([f.hs.style.left, f.hs.style.top, f.hs.style.width, f.hs.style.height], ['20px', '10px', '1200px', '680px']);
  assert.deepEqual([slot.style.left, slot.style.top, slot.style.width, slot.style.height], ['25%', '89%', '5%', '7%']);
  phase.focus(); f.api.set('phase', 15); f.api.sync();
  assert.equal(f.doc.activeElement, phase); assert.equal(f.range('phase', f.hs), phase);
  assert.equal(phase.getAttribute('aria-valuenow'), '15'); assert.equal(phase.getAttribute('aria-valuetext'), '15°'); assert.match(slot.lastChild.textContent, /15°/);
  for (const el of f.hs.querySelectorAll('input').concat(f.hs.querySelectorAll('button'))) assert.equal(el.hasAttribute('data-f'), true);
  assert.equal(f.api.click(f.button('settings', f.hs)), true); assert.equal(f.api.isOpen(), true);
});
test('hotspots : définitions invalides rejetées, largeur bornée à la toile, aucun fond interactif', () => {
  const f = fixture(); f.set({hotspots: [null, {action: 'bad', x: 0, y: 0, width: 100, height: 100},
    {key: 'constructor', x: 10, y: 10, width: 4, height: 4}, {action: 'power', x: -1, y: 0, width: 5, height: 5},
    {action: 'settings', x: 98, y: 99, width: 40, height: 30}]});
  assert.equal(f.hs.children.length, 1); assert.equal(f.hs.firstChild.style.width, '2%'); assert.equal(f.hs.firstChild.style.height, '1%');
  assert.equal(f.api.click(f.hs), false); assert.equal(f.api.click(f.video), false);
  f.set({hotspots: []}); assert.equal(f.hs.hidden, true);
});
test('click/input : seulement contrôles du moteur et pas derrière le guide', () => {
  const f = fixture(), input = f.range('chroma'); input.value = '180';
  assert.equal(f.api.input(input), true); assert.equal(f.api.state().chroma, 180);
  const impostor = f.player.appendChild(f.doc.createElement('button')); impostor.setAttribute('data-crt-monitor-action', 'power');
  assert.equal(f.api.click(impostor), false); assert.equal(f.api.input(f.video), false);
  f.set({guide: true}); input.value = '0'; f.api.input(input); f.api.click(f.button('power'));
  assert.equal(f.api.state().chroma, 180); assert.equal(f.api.state().power, true);
});
test('focus/close : group non modal, Escape/Vert ferment seulement le dock et restaurent le focus', () => {
  for (const key of ['Escape', 'Green', 'ColorF1Green']) {
    const f = fixture(); assert.equal(f.api.focus(), true); assert.equal(f.api.isOpen(), true);
    assert.equal(f.dock.contains(f.doc.activeElement), true);
    assert.equal(f.node('crtmonitorbadge').getAttribute('aria-expanded'), 'true');
    const e = f.event(key); assert.equal(f.api.handleKey(e), true); assert.equal(e.prevented, true);
    assert.equal(f.api.isOpen(), false); assert.equal(f.doc.activeElement, f.origin); assert.equal(f.host.playerOpen(), true);
  }
});
test('close : origine supprimée, revient au lecteur plutôt qu’à un nœud mort', () => {
  const f = fixture(); f.api.focus(); f.player.removeChild(f.origin); f.api.close(); assert.equal(f.doc.activeElement, f.player);
});
test('clavier : B ouvre, Tab boucle dans le dock, Shift+Tab revient au dernier', () => {
  const f = fixture(); const e = f.event('B'); assert.equal(f.api.handleKey(e), true); assert.equal(f.api.isOpen(), true);
  const all = f.dock.querySelectorAll('[data-f]'); all[all.length - 1].focus();
  f.api.handleKey(f.event('Tab')); assert.equal(f.doc.activeElement, all[0]);
  f.api.handleKey(f.event('Tab', {shiftKey: true})); assert.equal(f.doc.activeElement, all[all.length - 1]);
});
test('clavier : range ←/→ manuel, Home/End, ↑/↓ navigation et pas de numéro composé', () => {
  const f = fixture(); f.api.focus(); f.range('phase').focus();
  f.api.handleKey(f.event('ArrowRight')); assert.equal(f.api.state().phase, 1);
  f.api.handleKey(f.event('ArrowLeft', {shiftKey: true})); assert.equal(f.api.state().phase, -4);
  f.api.handleKey(f.event('End')); assert.equal(f.api.state().phase, 45);
  f.api.handleKey(f.event('Home')); assert.equal(f.api.state().phase, -45);
  f.api.handleKey(f.event('ArrowDown')); assert.deepEqual(f.moves.map(x => x.dir), ['down']); assert.equal(f.moves[0].root, f.dock);
  const cancellations = f.cancellations;
  for (const key of ['0', '1', '2', '9']) assert.equal(f.api.handleKey(f.event(key)), true);
  assert.ok(f.cancellations > cancellations); assert.equal(f.api.state().phase, -45);
});
test('clavier : Entrée active une seule fois, répétition ignore le toggle', () => {
  const f = fixture(); f.api.focus(); f.button('mono').focus();
  f.api.handleKey(f.event('Enter')); assert.equal(f.api.state().mono, true);
  f.api.handleKey(f.event('Enter', {repeat: true})); assert.equal(f.api.state().mono, true);
  f.api.handleKey(f.event(' ')); assert.equal(f.api.state().mono, false);
});
test('clavier : jaunes/bleus/CH± ne sont jamais mangés, même focus range et dock ouvert', () => {
  const f = fixture(); f.api.focus(); f.range('bright').focus();
  for (const key of ['Yellow', 'Blue', 'ColorF2Yellow', 'ColorF3Blue', 'ChannelUp', 'ChannelDown', 'PageUp', 'PageDown']) {
    const e = f.event(key); assert.equal(f.api.handleKey(e), false); assert.equal(e.prevented, false);
  }
  for (const keyCode of [405, 406, 427, 428]) assert.equal(f.api.handleKey(f.event('', {keyCode})), false);
});
test('clavier : hotspots flèches dans le player ; Tab natif/main sans zap, fond libre intact', () => {
  const f = fixture(); f.button('power', f.hs).focus();
  assert.equal(f.api.handleKey(f.event('ArrowDown')), true); assert.equal(f.moves[0].root, f.player);
  assert.equal(f.api.handleKey(f.event('Tab')), false);
  f.range('phase', f.hs).focus(); f.api.handleKey(f.event('ArrowRight')); assert.equal(f.api.state().phase, 1);
  f.player.focus(); assert.equal(f.api.handleKey(f.event('ArrowDown')), false);
});
test('drag souris : déplacement vertical réel, bornes, fin de geste et guide', () => {
  const f = fixture(), knob = f.dock.querySelector('[data-crt-monitor-knob="phase"]');
  f.api.focus(); f.player.dispatch('mousedown', f.event('', {target: knob, clientY: 100, button: 0}));
  assert.equal(f.doc.activeElement, f.range('phase')); assert.equal(knob.getAttribute('data-dragging'), 'true');
  f.doc.dispatch('mousemove', f.event('', {clientY: 80})); assert.equal(f.api.state().phase, 14);
  f.doc.dispatch('mousemove', f.event('', {clientY: -200})); assert.equal(f.api.state().phase, 45);
  f.doc.dispatch('mouseup'); assert.equal(knob.hasAttribute('data-dragging'), false);
  f.doc.dispatch('mousemove', f.event('', {clientY: 100})); assert.equal(f.api.state().phase, 45);
  f.player.dispatch('mousedown', f.event('', {target: knob, clientY: 100, button: 0}));
  f.set({guide: true}); f.doc.dispatch('mousemove', f.event('', {clientY: 150})); assert.equal(f.api.state().phase, 45);
});
test('drag touch : range transparent réel et touchcancel libère', () => {
  const f = fixture(), el = f.range('chroma', f.hs);
  f.player.dispatch('touchstart', f.event('', {target: el, touches: [{identifier: 7, clientY: 100}]}));
  f.doc.dispatch('touchmove', f.event('', {touches: [{identifier: 7, clientY: 80}]}));
  assert.equal(f.api.state().chroma, 114); assert.match(el.parentNode.lastChild.textContent, /114 %/);
  f.doc.dispatch('touchcancel'); f.doc.dispatch('touchmove', f.event('', {touches: [{identifier: 7, clientY: 20}]}));
  assert.equal(f.api.state().chroma, 114);
});
test('drag : changement de pack compatible sans sync ne doit pas continuer ni planter', () => {
  const f = fixture(), el = f.range('phase', f.hs);
  f.player.dispatch('mousedown', f.event('', {target: el, clientY: 100, button: 0}));
  f.set({pack: 'photo-b'}, false);
  assert.doesNotThrow(() => f.doc.dispatch('mousemove', f.event('', {clientY: 80})));
  assert.equal(f.api.state().phase, 0);
});
test('voyants TV/radio/attente : état réel, power et aria, démo identifiée', () => {
  const f = fixture(), led = name => f.dock.querySelector('[data-signal="' + name + '"]');
  assert.ok(led('tv').classList.contains('is-on')); f.set({kind: 'radio'});
  assert.ok(led('radio').classList.contains('is-on')); assert.ok(!led('tv').classList.contains('is-on'));
  assert.equal(led('radio').getAttribute('aria-label'), 'Radio : actif');
  f.set({playback: 'buffering'}); assert.ok(led('standby').classList.contains('is-on'));
  f.set({playback: 'playing'}); f.api.action('power'); assert.ok(led('standby').classList.contains('is-on'));
  f.api.action('source-info'); assert.match(f.dock.querySelector('.crt-monitor-signal-label').textContent, /SOURCE LOCALE/);
  assert.equal(f.hs.querySelector('.crt-monitor-hotspot-led').getAttribute('data-signal'), 'radio');
});
test('release : mute restauré, couches cachées, styles inchangés, listeners retirés et idempotence', () => {
  const f = fixture(), before = {...f.video.style}; f.api.focus(); f.api.action('source-smpte'); f.api.release(); f.api.release();
  assert.equal(f.video.muted, false); assert.equal(f.api.isOpen(), false);
  for (const id of ['crtmonitorfx', 'crtmonitorcontrols', 'crtmonitorhotspots', 'crtmonitorbadge']) assert.equal(f.node(id).hidden, true);
  assert.deepEqual(f.video.style, before); assert.equal(f.api.filter(), ''); assert.equal(f.api.transform(), ''); assert.equal(f.api.visibility(), 'visible');
  assert.equal(f.api.focus(), false); assert.equal(f.api.action('power'), false); assert.equal(f.api.set('phase', 10), false);
  assert.equal(f.doc.activeElement, f.player); assert.equal(f.timers.size, 0);
  for (const root of [f.player, f.doc, f.window]) for (const list of Object.values(root.listeners)) assert.equal(list.length, 0);
  f.api.sync(); assert.equal(f.node('crtmonitorfx').hidden, true);
});
test('release à chaque switch : même instance réutilisable, pas de DOM/listeners dupliqués ni démo persistée', () => {
  const f = fixture(); f.api.set('phase', 12); f.api.action('source-smpte');
  for (let i = 0; i < 4; i++) {
    f.api.release(); f.set({pack: i % 2 ? 'bvm20' : 'photo-a'});
    assert.equal(f.api.state().power, true); assert.equal(f.api.state().source, 'live');
    assert.equal(f.api.visibility(), 'visible'); assert.equal(f.video.muted, false);
    assert.equal(f.api.focus(), true); f.api.close();
    assert.equal(f.player.querySelectorAll('#crtmonitorcontrols').length, 1);
    assert.equal(f.player.listeners.mousedown.length, 1);
    assert.equal(f.doc.listeners.mousemove.length, 1);
  }
  assert.equal(f.api.state().phase, 12);
});
test('pack non compatible / lecteur fermé : mute restauré et contrôles/effects désactivés', () => {
  for (const change of [{pack: 'legacy'}, {opened: false}]) {
    const f = fixture(); f.api.action('source-smpte'); f.set(change);
    assert.equal(f.video.muted, false); assert.equal(f.node('crtmonitorfx').hidden, true); assert.equal(f.hs.hidden, true);
    assert.equal(f.api.focus(), false); assert.equal(f.api.handleKey(f.event('B')), false);
  }
});
test('présentation : portée stricte, pointer-events none parents, vrais controls auto, max 1100px/70vh', () => {
  assert.match(css, /max-width:1100px/); assert.match(css, /max-height:70vh/);
  assert.match(css, /#crtmonitorhotspots\s*\{[^}]*pointer-events:none/);
  assert.match(css, /#crtmonitorcontrols\s*\{[^}]*pointer-events:none/);
  assert.match(css, /\.crt-monitor-hotspot\s*\{[^}]*pointer-events:auto/);
  assert.match(css, /:focus/); assert.match(css, /crt-monitor-tooltip/);
  assert.ok(!/(?:^|\n)\s*(?:video|#vid|#crtframe|\.bvm-)[^{]*\{/m.test(css));
});
test('runtime ES5 strict : aucune syntaxe let/const/arrow ou dépendance', () => {
  const stripped = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '').replace(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"/g, '');
  assert.match(source, /'use strict'/); assert.doesNotMatch(stripped, /\b(?:let|const|class)\b|=>|`/);
  assert.doesNotMatch(source, /\b(?:fetch|XMLHttpRequest|require)\s*\(/);
});

/* Extension du fixture uniquement pour les nouveaux tests : les 41 tests
   historiques ci-dessus gardent leurs entrées et leurs assertions intactes. */
const syntheticMask = {render: 'css', apertureRadius: 8, aperturePixels: [425, 175, 832, 468]};
const glassClip = 'polygon(20% 10%, 80% 10%, 80% 75%, 20% 75%)';
function broadcastFixture(options = {}) {
  const f = fixture(options);
  f.doc.createElementNS = (ns, tag) => {
    const el = f.doc.createElement(tag); el.namespaceURI = ns; return el;
  };
  f.host.getMaskInfo = () => syntheticMask;
  f.host.getMaskClip = () => glassClip;
  f.host.getMaskRect = () => ({left: 120, top: 80, width: 640, height: 360, border: 0});
  f.host.supported = p => ['bvm20', 'photo-a', 'photo-b', 'broadcast21'].includes(p);
  f.video.volume = options.volume === undefined ? .37 : options.volume;
  f.set({pack: 'broadcast21', hotspots: broadcastHotspots()});
  return f;
}
function broadcastHotspots() {
  return ['aperture', 'bright', 'chroma', 'phase', 'contrast', 'volume'].map((key, i) =>
    ({key, x: 12 + i * 9, y: 89, width: 5, height: 7})).concat([
    {action: 'power', x: 85, y: 89, width: 5, height: 7},
    {action: 'settings', x: 91, y: 89, width: 5, height: 7}
  ]);
}
test('RGB salon : Aperture persisté et commandes des deux bandeaux dans le pupitre', () => {
  const f = fixture(), calls = [];
  f.doc.createElementNS = (ns, tag) => f.doc.createElement(tag);
  f.host.supported = p => ['sonyrackrgbsalon', 'sonyrackrgbcolor', 'photo-a'].includes(p);
  f.host.setRgb = (kind, value) => { calls.push([kind, value]); };
  f.set({pack: 'sonyrackrgbsalon', hotspots: [{key: 'aperture', x: 50, y: 90, width: 5, height: 5}]});
  assert.equal(f.api.state().aperture, 0);
  assert.equal(f.range('volume'), null);
  assert.equal(f.hs.querySelectorAll('input').length, 1);
  assert.equal(f.api.set('aperture', 42), true);
  assert.match(f.api.filter(), /url\("#crtmonitor-aperture-/);
  assert.equal(f.saved['mkt.crtMonitor'].packs.sonyrackrgbsalon.aperture, 42);
  assert.equal(f.saved['mkt.crtMonitor'].packs.sonyrackrgbsalon.volume, undefined);
  f.api.focus();
  const rgb = f.dock.querySelector('[data-crt-rgb-mode="slide"]');
  const blue = f.dock.querySelector('[data-crt-rgb-color="blue"]');
  assert.equal(f.api.click(rgb), true); assert.equal(f.api.click(blue), true);
  assert.deepEqual(calls, [['mode', 'slide'], ['color', 'blue']]);
  blue.focus(); f.api.handleKey(f.event('Enter'));
  assert.deepEqual(calls[2], ['color', 'blue']);
  f.set({pack: 'sonyrackrgbcolor'});
  assert.equal(f.range('aperture'), null);
  assert.equal(f.dock.querySelector('.crt-monitor-rgb').hidden, true);
  assert.equal(f.api.set('aperture', 20), false);
  f.set({pack: 'sonyrackrgbsalon'});
  assert.equal(f.api.state().aperture, 42);
  f.api.action('reset'); assert.equal(f.api.state().aperture, 0);
});
test('broadcast21 normalize optionnel : treize clés, extras bornés, défaut public original inchangé', () => {
  const api = library(), extended = api.normalize({aperture: 999, volume: -20}, true);
  assert.equal(extended.aperture, 100); assert.equal(extended.volume, 0);
  assert.equal(Object.keys(extended).length, 13);
  assert.equal(api.normalize(null, true).aperture, 0);
  assert.equal(api.normalize(null, true).volume, 100);
  for (const option of [undefined, false, 'broadcast21', 1]) {
    const original = api.normalize({aperture: 80, volume: 50}, option);
    assert.equal(Object.keys(original).length, 10);
    assert.equal(original.aperture, undefined); assert.equal(original.volume, undefined);
  }
  for (const value of [NaN, Infinity, null, true, {}, '', ' ']) {
    assert.equal(api.normalize({aperture: value, volume: value}, true).aperture, 0);
    assert.equal(api.normalize({aperture: value, volume: value}, true).volume, 100);
  }
});
test('broadcast21 pupitre : six potars ordonnés, six hotspots réels et quatre sur les anciens packs', () => {
  const f = broadcastFixture();
  assert.deepEqual(f.dock.querySelectorAll('input').map(el => el.getAttribute('data-crt-monitor-range')),
    ['aperture', 'bright', 'chroma', 'phase', 'contrast', 'volume']);
  assert.equal(f.hs.querySelectorAll('input').length, 6);
  assert.equal(f.dock.getAttribute('data-crt-monitor-extended'), 'true');
  assert.equal(f.player.querySelectorAll('video').length, 1);
  f.api.focus(); const oldExtra = f.range('volume'); oldExtra.focus();
  f.set({pack: 'photo-a'}); f.api.focus();
  assert.equal(f.dock.querySelectorAll('input').length, 4);
  assert.equal(f.hs.querySelectorAll('input').length, 4);
  assert.equal(f.range('volume'), null); assert.equal(f.range('aperture'), null);
  assert.equal(f.dock.getAttribute('data-crt-monitor-extended'), 'false');
  assert.equal(f.api.input(oldExtra), false);
  assert.equal(f.api.set('volume', 80), false); assert.equal(f.api.set('aperture', 90), false);
  assert.equal(f.api.state().volume, undefined); assert.equal(f.api.state().aperture, undefined);
  const all = f.dock.querySelectorAll('[data-f]'); all[all.length - 1].focus();
  f.api.handleKey(f.event('Tab')); assert.equal(f.doc.activeElement, all[0]);
  oldExtra.focus(); assert.equal(f.api.handleKey(f.event('ArrowRight')), true);
  assert.equal(f.api.state().volume, undefined);
  f.set({pack: 'broadcast21'}); assert.equal(f.dock.querySelectorAll('input').length, 6);
});
test('broadcast21 volume : capture réelle sans preset, préférence par pack et restauration exacte', () => {
  const f = broadcastFixture();
  assert.equal(f.api.state().volume, 37); assert.equal(f.video.volume, .37);
  assert.equal(f.writes.length, 0);
  f.api.set('volume', 63); assert.equal(f.video.volume, .63);
  f.set({pack: 'photo-a'}, false);
  f.api.filter(); assert.equal(f.video.volume, .37);
  f.api.sync(); assert.equal(f.api.state().volume, undefined);
  f.set({pack: 'broadcast21'});
  assert.equal(f.api.state().volume, 63); assert.equal(f.video.volume, .63);
  f.api.focus(); f.api.close(); assert.equal(f.video.volume, .63);
  for (let i = 0; i < 5; i++) f.api.sync();
  assert.equal(f.video.volume, .63); assert.equal(f.api.state().volume, 63);
  f.api.focus(); assert.equal(f.video.volume, .63);
  f.api.close(); f.api.set('volume', 63); assert.equal(f.video.volume, .63);
  f.api.release(); assert.equal(f.video.volume, .37);
});
test('broadcast21 volume : mire/POWER restent muets, mute initial préservé indépendamment du niveau', () => {
  for (const muted of [false, true]) {
    const f = broadcastFixture({muted, volume: .23});
    f.api.set('volume', 60); assert.equal(f.video.muted, muted);
    f.api.action('source-smpte'); assert.equal(f.video.muted, true);
    f.api.set('volume', 11); assert.equal(f.video.volume, .11); assert.equal(f.video.muted, true);
    f.api.action('source-info'); f.api.action('power');
    f.api.set('volume', 92); assert.equal(f.video.volume, .92); assert.equal(f.video.muted, true);
    f.api.close(); assert.equal(f.video.volume, .92); assert.equal(f.video.muted, true);
    f.api.action('source-live'); assert.equal(f.video.muted, muted); assert.equal(f.video.volume, .92);
    f.api.focus(); assert.equal(f.video.volume, .92); assert.equal(f.video.muted, muted);
    f.api.action('power'); f.set({pack: 'photo-b'});
    assert.equal(f.video.volume, .23); assert.equal(f.video.muted, muted);
    f.set({pack: 'broadcast21'}); f.api.action('source-info'); f.api.release();
    assert.equal(f.video.volume, .23); assert.equal(f.video.muted, muted);
  }
});
test('broadcast21 volume : fermeture lecteur, pack non supporté, zéro et bornes sans son forcé', () => {
  for (const change of [{opened: false}, {pack: 'legacy'}]) {
    const f = broadcastFixture({volume: 0, muted: true});
    assert.equal(f.api.state().volume, 0); assert.equal(f.video.volume, 0);
    f.api.set('volume', 999); assert.equal(f.video.volume, 1);
    f.api.set('volume', -100); assert.equal(f.video.volume, 0);
    f.api.set('volume', 50); f.api.action('source-info'); f.set(change);
    assert.equal(f.video.volume, 0); assert.equal(f.video.muted, true);
    assert.equal(f.hs.hidden, true); assert.equal(f.api.focus(), false);
  }
});
test('broadcast21 persistance : onze réglages exclusivement, source et POWER jamais enregistrés', () => {
  const f = broadcastFixture();
  f.api.set('aperture', 72); f.api.set('volume', 63); f.api.set('phase', 12);
  f.api.action('source-info'); f.api.action('power');
  const pack = f.saved['mkt.crtMonitor'].packs.broadcast21;
  assert.equal(Object.keys(pack).length, 11);
  assert.equal(pack.aperture, 72); assert.equal(pack.volume, 63);
  assert.equal(pack.power, undefined); assert.equal(pack.source, undefined);
  f.set({pack: 'photo-a'}); f.api.set('bright', 120);
  assert.equal(Object.keys(f.saved['mkt.crtMonitor'].packs['photo-a']).length, 8);
  assert.equal(f.saved['mkt.crtMonitor'].packs['photo-a'].aperture, undefined);
  const reload = broadcastFixture({saved: f.saved, volume: .28});
  assert.equal(reload.api.state().aperture, 72); assert.equal(reload.api.state().volume, 63);
  assert.equal(reload.video.volume, .63); assert.equal(reload.video.muted, false);
  assert.equal(reload.api.state().source, 'live'); assert.equal(reload.api.state().power, true);
  reload.api.release(); assert.equal(reload.video.volume, .28);
});
test('broadcast21 anciens presets : volume absent/invalide capturé, extras legacy filtrés', () => {
  for (const missing of [{}, {volume: 'NaN'}, {volume: null}, {volume: Infinity}]) {
    const f = broadcastFixture({volume: .42, saved: {'mkt.crtMonitor': {version: 1, packs: {
      broadcast21: {...missing, aperture: 45, power: false, source: 'smpte'},
      'photo-a': {volume: 90, aperture: 80, phase: 6}
    }}}});
    assert.equal(f.video.volume, .42); assert.equal(f.api.state().volume, 42);
    assert.equal(f.api.state().aperture, 45); assert.equal(f.api.state().power, true);
    f.api.set('bright', 110);
    assert.equal(f.saved['mkt.crtMonitor'].packs.broadcast21.volume, 42);
    assert.equal(f.saved['mkt.crtMonitor'].packs['photo-a'].volume, undefined);
    assert.equal(f.saved['mkt.crtMonitor'].packs['photo-a'].aperture, undefined);
  }
  const f = broadcastFixture({saved: {'mkt.crtMonitor': {packs: {broadcast21: {volume: -80}}}}});
  assert.equal(f.api.state().volume, 0); assert.equal(f.video.volume, 0);
});
test('broadcast21 aperture : vraie convolution SVG locale, neutre à zéro, somme un et alpha préservé', () => {
  const f = broadcastFixture(), before = {...f.video.style};
  const matrix = f.player.querySelector('feConvolveMatrix');
  assert.equal(matrix.namespaceURI, 'http://www.w3.org/2000/svg');
  assert.equal(matrix.getAttribute('order'), '3'); assert.equal(matrix.getAttribute('edgeMode'), 'duplicate');
  assert.equal(matrix.getAttribute('preserveAlpha'), 'true');
  assert.equal(matrix.getAttribute('divisor'), '1'); assert.equal(matrix.getAttribute('bias'), '0');
  assert.equal(f.api.filter(), f.exported.filter(f.api.state()));
  f.api.set('aperture', 100);
  const filter = f.api.filter(), kernel = matrix.getAttribute('kernelMatrix').split(' ').map(Number);
  assert.match(filter, /url\("#crtmonitor-aperture-/); assert.doesNotMatch(filter, /blur/);
  assert.deepEqual(kernel, [0, -.2, 0, -.2, 1.8, -.2, 0, -.2, 0]);
  assert.ok(Math.abs(kernel.reduce((sum, n) => sum + n, 0) - 1) < 1e-12);
  f.api.action('source-smpte'); assert.equal(f.node('crtmonitorfx').firstChild.style.filter, filter);
  f.api.set('aperture', 50); assert.equal(matrix.getAttribute('kernelMatrix').split(' ').map(Number)[4], 1.4);
  f.api.action('mono'); f.api.action('blue');
  assert.match(f.api.filter(), /grayscale\(1\) url\("#bvm-blue"\) url\("#crtmonitor-aperture-/);
  assert.deepEqual(f.video.style, before);
  f.api.set('aperture', 0); assert.doesNotMatch(f.api.filter(), /aperture/);
  f.set({pack: 'photo-a'}); assert.doesNotMatch(f.api.filter(), /aperture/);
  f.set({pack: 'broadcast21'}); assert.equal(f.player.querySelectorAll('feConvolveMatrix').length, 1);
});
test('broadcast21 clavier/ranges : six potars efficaces, Home/End et pas de zap mangé', () => {
  const f = broadcastFixture(); f.api.focus();
  for (const name of ['aperture', 'bright', 'chroma', 'phase', 'contrast', 'volume']) {
    const el = f.range(name); el.focus();
    f.api.handleKey(f.event('Home')); assert.equal(f.api.state()[name], Number(el.min));
    f.api.handleKey(f.event('ArrowRight', {shiftKey: true})); assert.equal(f.api.state()[name], Number(el.min) + 5);
    f.api.handleKey(f.event('End')); assert.equal(f.api.state()[name], Number(el.max));
    f.api.handleKey(f.event('ArrowRight')); assert.equal(f.api.state()[name], Number(el.max));
    el.value = String(Number(el.max) - 10); assert.equal(f.api.input(el), true);
    assert.equal(f.api.state()[name], Number(el.max) - 10);
    assert.equal(el.getAttribute('aria-valuenow'), String(Number(el.max) - 10));
  }
  assert.equal(f.video.volume, .9);
  for (const key of ['Yellow', 'Blue', 'ChannelUp', 'ChannelDown']) {
    const e = f.event(key); assert.equal(f.api.handleKey(e), false); assert.equal(e.prevented, false);
  }
  f.range('aperture', f.hs).focus(); f.api.handleKey(f.event('Home')); f.api.handleKey(f.event('ArrowRight'));
  assert.equal(f.api.state().aperture, 1);
});
test('broadcast21 drag : extras souris/touch effectifs, limites et interruption au switch', () => {
  const f = broadcastFixture(); f.api.focus();
  const knob = f.dock.querySelector('[data-crt-monitor-knob="aperture"]');
  f.player.dispatch('mousedown', f.event('', {target: knob, clientY: 100, button: 0}));
  f.doc.dispatch('mousemove', f.event('', {clientY: 80})); assert.equal(f.api.state().aperture, 14);
  f.doc.dispatch('mousemove', f.event('', {clientY: -1000})); assert.equal(f.api.state().aperture, 100);
  f.doc.dispatch('mouseup');
  const el = f.range('volume', f.hs);
  f.player.dispatch('touchstart', f.event('', {target: el, touches: [{identifier: 3, clientY: 100}]}));
  f.doc.dispatch('touchmove', f.event('', {touches: [{identifier: 3, clientY: 80}]}));
  assert.equal(f.api.state().volume, 51); assert.equal(f.video.volume, .51);
  f.set({pack: 'photo-a'}, false);
  f.doc.dispatch('touchmove', f.event('', {touches: [{identifier: 3, clientY: 10}]}));
  assert.equal(f.api.state().volume, undefined); assert.equal(f.video.volume, .37);
  f.api.focus();
  const fake = f.dock.appendChild(f.doc.createElement('span'));
  fake.setAttribute('data-crt-monitor-knob', 'volume');
  f.player.dispatch('mousedown', f.event('', {target: fake, clientY: 100, button: 0}));
  assert.equal(fake.getAttribute('data-dragging'), null);
});
test('broadcast21 RESET : aperture neutre, volume capturé sans saut à 100, POWER/source transitoires', () => {
  const f = broadcastFixture({volume: .37, muted: true});
  f.api.set('volume', 85); f.api.set('aperture', 80); f.api.set('phase', 20);
  f.api.action('source-info'); f.api.action('power');
  f.api.action('reset');
  assert.deepEqual(plain(f.api.state()), {...plain(f.exported.normalize(null, true)), volume: 37});
  assert.equal(f.video.volume, .37); assert.equal(f.video.muted, true);
  assert.doesNotMatch(f.api.filter(), /aperture/);
  assert.equal(f.saved['mkt.crtMonitor'].packs.broadcast21.volume, 37);
  assert.equal(f.saved['mkt.crtMonitor'].packs.broadcast21.source, undefined);
});
test('broadcast21 clipPath : miroir standard et WebKit sur fx, géométrie vidéo jamais écrite', () => {
  const f = broadcastFixture();
  f.video.style.clipPath = 'inset(2% 3% round 4%)';
  f.video.style.WebkitClipPath = 'inset(4% 5% round 6%)';
  f.video.style.webkitClipPath = 'inset(6% 7% round 8%)';
  const before = {...f.video.style};
  f.api.action('source-info'); f.api.action('hv'); f.api.action('underscan');
  const fx = f.node('crtmonitorfx');
  for (const key of ['clipPath', 'WebkitClipPath', 'webkitClipPath']) assert.equal(fx.style[key], before[key]);
  f.set({guide: true}); assert.equal(fx.style.clipPath, before.clipPath); assert.equal(f.video.muted, true);
  assert.deepEqual(f.video.style, before);
  delete f.video.style.clipPath; delete f.video.style.WebkitClipPath; delete f.video.style.webkitClipPath;
  f.api.sync();
  for (const key of ['clipPath', 'WebkitClipPath', 'webkitClipPath']) assert.equal(fx.style[key], '');
});
test('broadcast21 sync/release : aucun refresh récursif, filtre stable et réactivation sans duplication', () => {
  const f = broadcastFixture(); f.api.set('volume', 64); f.api.set('aperture', 40);
  f.api.action('source-info'); const refreshes = f.refreshes, filter = f.api.filter();
  for (let i = 0; i < 20; i++) { f.api.sync(); f.api.apply(); assert.equal(f.api.filter(), filter); }
  assert.equal(f.refreshes, refreshes); assert.equal(f.video.volume, .64); assert.equal(f.video.muted, true);
  f.api.release(); f.api.release(); f.api.sync();
  assert.equal(f.video.volume, .37); assert.equal(f.video.muted, false); assert.equal(f.api.filter(), '');
  assert.equal(f.timers.size, 0);
  for (const root of [f.player, f.doc, f.window]) for (const list of Object.values(root.listeners)) assert.equal(list.length, 0);
  f.set({pack: 'photo-a'}); f.api.release(); f.set({pack: 'broadcast21'});
  assert.equal(f.api.state().source, 'live'); assert.equal(f.api.state().power, true);
  assert.equal(f.video.volume, .64); assert.equal(f.api.state().aperture, 40);
  assert.equal(f.player.querySelectorAll('feConvolveMatrix').length, 1);
  assert.equal(f.player.querySelectorAll('#crtmonitorcontrols').length, 1);
  assert.equal(f.player.listeners.mousedown.length, 1); assert.equal(f.doc.listeners.mousemove.length, 1);
});
test('broadcast21 CSS : layout six potars proprement scoped et SVG définitions non display:none', () => {
  assert.match(css, /#crtmonitorcontrols\[data-crt-monitor-extended="true"\] \.crt-monitor-knobs \{ grid-template-columns:repeat\(3/);
  assert.match(css, /#crtmonitorcontrols\[data-crt-monitor-extended="true"\] \.crt-monitor-knobs \{ grid-template-columns:repeat\(2/);
  assert.match(css, /\.crt-monitor-filter-defs\s*\{[^}]*pointer-events:none/);
  assert.doesNotMatch(css, /\.crt-monitor-filter-defs\s*\{[^}]*display:none/);
});

/* Masque de châssis broadcast21 : contrat public et DOM, sans piloter la vidéo. */
test('broadcast21 masque normalize : booléen strict, défaut false, whitelist historique inchangée', () => {
  const api = library(), input = Object.freeze({bezelMask: true, aperture: 35, volume: 64});
  const normalized = api.normalize(input, true);
  assert.equal(normalized.bezelMask, true); assert.equal(Object.keys(normalized).length, 13);
  normalized.bezelMask = false;
  assert.equal(input.bezelMask, true);
  for (const value of [undefined, null, false, 0, 1, 'true', 'false', {}, []]) {
    assert.equal(api.normalize({bezelMask: value}, true).bezelMask, false);
  }
  assert.equal(api.normalize(null, true).bezelMask, false);
  for (const option of [undefined, false, 1, 'broadcast21']) {
    const historical = api.normalize(input, option);
    assert.equal(Object.keys(historical).length, 10); assert.equal(historical.bezelMask, undefined);
  }
});
test('broadcast21 masque persistance : onze réglages, rechargement et isolation des huit anciens', () => {
  const f = broadcastFixture();
  f.api.set('aperture', 46); f.api.set('volume', 62); f.api.action('mask');
  f.api.action('source-info'); f.api.action('power');
  const pack = f.saved['mkt.crtMonitor'].packs.broadcast21;
  assert.deepEqual(Object.keys(pack).sort(), ['phase', 'chroma', 'bright', 'contrast', 'underscan', 'hv', 'blue', 'mono', 'aperture', 'volume', 'bezelMask'].sort());
  assert.equal(pack.bezelMask, true); assert.equal(pack.aperture, 46); assert.equal(pack.volume, 62);
  assert.equal(pack.power, undefined); assert.equal(pack.source, undefined);
  f.set({pack: 'photo-a'}); f.api.set('phase', 9);
  const oldPack = f.saved['mkt.crtMonitor'].packs['photo-a'];
  assert.equal(Object.keys(oldPack).length, 8); assert.equal(oldPack.bezelMask, undefined);
  assert.deepEqual([...new Set(f.writes)], ['mkt.crtMonitor']);
  const reload = broadcastFixture({saved: f.saved});
  assert.equal(reload.api.state().bezelMask, true); assert.equal(reload.api.maskEnabled(), true);
  assert.equal(reload.api.state().power, true); assert.equal(reload.api.state().source, 'live');
  assert.equal(reload.api.state().aperture, 46); assert.equal(reload.video.volume, .62);
});
test('broadcast21 masque UI : bouton TV INFO réutilisé, label ON/OFF et source-info API compatible', () => {
  const f = broadcastFixture(), maskButton = f.button('mask');
  assert.ok(maskButton); assert.equal(f.button('source-info'), null);
  assert.equal(maskButton.textContent, 'MASQUE · OFF'); assert.equal(maskButton.getAttribute('aria-pressed'), 'false');
  assert.equal(f.api.click(maskButton), true);
  assert.equal(maskButton.textContent, 'MASQUE · ON'); assert.equal(maskButton.getAttribute('aria-pressed'), 'true');
  assert.equal(f.api.state().bezelMask, true); assert.equal(f.api.state().source, 'live');
  assert.equal(f.api.action('source-info'), true); assert.equal(f.api.state().source, 'info');
  assert.equal(f.button('source-info'), null); assert.equal(f.button('mask'), maskButton);
  for (const pack of ['bvm20', 'photo-a', 'photo-b']) {
    f.set({pack});
    assert.equal(f.button('mask'), null); assert.equal(f.button('source-info'), maskButton);
    assert.match(f.button('source-info').textContent, /TV INFO/);
  }
  f.set({pack: 'broadcast21'});
  assert.equal(f.button('mask'), maskButton); assert.equal(maskButton.textContent, 'MASQUE · ON');
});
test('broadcast21 masque action : toggle sans changer source, POWER, mute, volume ou flux', () => {
  for (const muted of [false, true]) for (const sourceName of ['live', 'smpte', 'info']) for (const power of [false, true]) {
    const f = broadcastFixture({muted}); f.api.set('volume', 61);
    f.api.action('source-' + sourceName); if (!power) f.api.action('power');
    const state = plain(f.api.state()), style = {...f.video.style}, audio = [f.video.muted, f.video.volume];
    const stream = f.video.srcObject, src = f.video.src;
    for (const enabled of [true, false]) {
      assert.equal(f.api.action('mask'), true);
      assert.deepEqual(plain(f.api.state()), {...state, bezelMask: enabled});
      assert.deepEqual([f.video.muted, f.video.volume], audio); assert.deepEqual(f.video.style, style);
      assert.equal(f.video.srcObject, stream); assert.equal(f.video.src, src);
    }
  }
});
test('broadcast21 masque set : réservé au pack, valeur stricte et ancien état sans extra', () => {
  const f = broadcastFixture();
  assert.equal(f.api.set('bezelMask', true), true); assert.equal(f.api.state().bezelMask, true);
  assert.equal(f.api.set('bezelMask', true), true); assert.equal(f.api.state().bezelMask, true);
  assert.equal(f.api.set('bezelMask', 'true'), true); assert.equal(f.api.state().bezelMask, false);
  for (const pack of ['bvm20', 'photo-a', 'photo-b', 'legacy']) {
    f.set({pack}); const before = plain(f.api.state()), writes = f.writes.length;
    assert.equal(f.api.set('bezelMask', true), false); assert.equal(f.api.action('mask'), false);
    assert.deepEqual(plain(f.api.state()), before); assert.equal(f.api.state().bezelMask, undefined);
    assert.equal(f.writes.length, writes);
  }
  const historical = fixture();
  assert.equal(historical.host.getMaskInfo, undefined); assert.equal(historical.host.getMaskRect, undefined);
  assert.equal(historical.api.set('bezelMask', true), false);
});
test('broadcast21 masque RESET : false sauvegardé, visuel caché et volume initial conservé', () => {
  const f = broadcastFixture({volume: .29, muted: true});
  f.api.action('mask'); f.api.set('volume', 83); f.api.set('aperture', 65);
  f.api.action('source-info'); f.api.action('power');
  assert.equal(f.api.action('reset'), true);
  assert.equal(f.api.state().bezelMask, false); assert.equal(f.api.maskEnabled(), false);
  assert.equal(f.node('crtmonitormask').hidden, true);
  assert.equal(f.saved['mkt.crtMonitor'].packs.broadcast21.bezelMask, false);
  assert.equal(f.api.state().aperture, 0); assert.equal(f.api.state().power, true);
  assert.equal(f.api.state().source, 'live'); assert.equal(f.video.volume, .29); assert.equal(f.video.muted, true);
});
test('broadcast21 masque maskEnabled : dépend de active/pack/flag, pas de POWER, source, guide ou menu', () => {
  const f = broadcastFixture();
  assert.equal(typeof f.api.maskEnabled, 'function'); assert.equal(f.api.maskEnabled(), false);
  f.api.action('mask'); assert.equal(f.api.maskEnabled(), true);
  f.api.action('source-smpte'); f.api.action('power'); assert.equal(f.api.maskEnabled(), true);
  f.set({guide: true, menu: true}); assert.equal(f.api.maskEnabled(), true);
  f.set({guide: false, menu: false}); assert.equal(f.api.maskEnabled(), true);
  f.api.set('bezelMask', false); assert.equal(f.api.maskEnabled(), false);
  f.api.set('bezelMask', true); f.set({pack: 'photo-a'}); assert.equal(f.api.maskEnabled(), false);
  f.set({pack: 'broadcast21'}); assert.equal(f.api.maskEnabled(), true);
  f.set({opened: false}); assert.equal(f.api.maskEnabled(), false);
  f.set({opened: true}); assert.equal(f.api.maskEnabled(), true);
  f.api.release(); assert.equal(f.api.maskEnabled(), false);
});
test('broadcast21 masque adjusted : rectangle host avant underscan, sans mutation ni cumul', () => {
  const f = broadcastFixture(), rect = Object.freeze({left: 10, top: 20, width: 1000, height: 500, border: 7});
  const maskRect = Object.freeze({left: 120, top: 80, width: 640, height: 360, border: 0});
  f.host.getMaskRect = () => maskRect;
  f.api.action('mask');
  assert.deepEqual(plain(f.api.adjusted(rect)), maskRect);
  f.api.action('underscan');
  const expected = plain(f.exported.adjustRect(maskRect, {underscan: true}));
  for (let i = 0; i < 5; i++) {
    const adjusted = f.api.adjusted(rect);
    assert.deepEqual(plain(adjusted), expected); assert.notEqual(adjusted, maskRect); assert.notEqual(adjusted, rect);
  }
  assert.deepEqual(maskRect, {left: 120, top: 80, width: 640, height: 360, border: 0});
  assert.deepEqual(rect, {left: 10, top: 20, width: 1000, height: 500, border: 7});
  f.api.action('mask');
  assert.deepEqual(plain(f.api.adjusted(rect)), plain(f.exported.adjustRect(rect, {underscan: true})));
});
test('broadcast21 masque adjusted : callback facultatif, rect original conservé et non consulté si désactivé', () => {
  const rect = {left: 30, top: 40, width: 900, height: 450, border: 4};
  for (const callback of [undefined, () => null]) {
    const f = broadcastFixture();
    if (callback) f.host.getMaskRect = callback; else delete f.host.getMaskRect;
    f.api.action('mask'); assert.deepEqual(plain(f.api.adjusted(rect)), rect);
    f.api.action('underscan');
    assert.deepEqual(plain(f.api.adjusted(rect)), plain(f.exported.adjustRect(rect, {underscan: true})));
  }
  const f = broadcastFixture(); let calls = 0;
  f.host.getMaskRect = () => { calls++; throw new Error('Un masque inactif ne demande aucune géométrie'); };
  assert.deepEqual(plain(f.api.adjusted(rect)), rect);
  f.set({pack: 'photo-a'}); assert.deepEqual(plain(f.api.adjusted(rect)), rect);
  f.set({opened: false}); assert.deepEqual(plain(f.api.adjusted(rect)), rect);
  assert.equal(calls, 0);
});
test('broadcast21 masque DOM/CSS : biseau CSS sans charger le PNG, découpé au verre et sans capture pointeur', () => {
  const f = broadcastFixture(), mask = f.node('crtmonitormask');
  assert.ok(mask); assert.equal(mask.tagName, 'DIV'); assert.equal(mask.parentNode, f.player);
  assert.equal(f.frame.contains(mask), false); assert.equal(f.node('crtmonitorfx').contains(mask), false);
  assert.equal(mask.hidden, true); assert.equal(mask.querySelectorAll('img').length, 1);
  const image = mask.querySelector('img'), before = {...f.video.style};
  assert.equal(Boolean(image.src || image.getAttribute('src')), false);
  f.api.sync(); f.api.apply(); f.api.state(); f.api.maskEnabled();
  assert.equal(Boolean(image.src || image.getAttribute('src')), false);
  f.api.action('mask'); assert.equal(mask.hidden, false);
  assert.equal(image.getAttribute('src'), null); assert.equal(image.hidden, true);
  assert.equal(mask.querySelector('.crt-monitor-mask-aperture').hidden, false);
  assert.equal(mask.style.clipPath, glassClip);
  f.api.action('mask'); assert.equal(mask.hidden, true);
  assert.deepEqual(f.video.style, before); assert.equal(f.player.querySelectorAll('video').length, 1);
  assert.match(css, /#crtmonitormask\s*\{[^}]*pointer-events:\s*none/);
  assert.match(css, /#crtmonitormask\[hidden\][^{]*\{[^}]*display:\s*none/);
});
test('broadcast21 masque géométrie DOM : toile host entière, pas le rectangle vidéo ou sa découpe', () => {
  const f = broadcastFixture(), before = {...f.video.style}; f.api.action('mask');
  const mask = f.node('crtmonitormask'), geometry = () => ['left', 'top', 'width', 'height'].map(k => mask.style[k]);
  assert.deepEqual(geometry(), ['20px', '10px', '1200px', '680px']);
  const hole = mask.querySelector('.crt-monitor-mask-aperture');
  const holeRect = () => ['left', 'top', 'width', 'height'].map(key => hole.style[key]);
  assert.deepEqual(holeRect(), ['100px', '70px', '640px', '360px']);
  assert.equal(parseFloat(hole.style.borderRadius), 8 * 640 / 832);
  f.api.action('underscan'); f.api.action('hv');
  assert.deepEqual(geometry(), ['20px', '10px', '1200px', '680px']);
  f.set({canvas: {left: 35, top: 25, width: 1000, height: 560}, menu: true});
  assert.deepEqual(geometry(), ['35px', '25px', '1000px', '560px']); assert.equal(mask.hidden, false);
  assert.deepEqual(holeRect(), ['85px', '55px', '640px', '360px']);
  assert.deepEqual(f.video.style, before);
});
test('broadcast21 masque guide/menu : guide cache seulement le visuel, menu ne le cache jamais', () => {
  const f = broadcastFixture(); f.api.action('mask');
  const mask = f.node('crtmonitormask'), saved = plain(f.saved), writes = f.writes.length;
  f.set({menu: true}); assert.equal(mask.hidden, false); assert.equal(f.dock.hidden, true);
  f.set({guide: true}); assert.equal(mask.hidden, true);
  assert.equal(f.api.state().bezelMask, true); assert.equal(f.api.maskEnabled(), true);
  assert.deepEqual(plain(f.api.adjusted({left: 0, top: 0, width: 1, height: 1})), f.host.getMaskRect());
  f.set({guide: false}); assert.equal(mask.hidden, false);
  f.set({menu: false}); f.api.focus(); assert.equal(mask.hidden, false);
  f.api.close(); assert.equal(mask.hidden, false);
  assert.equal(f.writes.length, writes); assert.deepEqual(plain(f.saved), saved);
});
test('broadcast21 masque lifecycle : release, pack incompatible et lecteur fermé cachent la couche', () => {
  for (const reason of ['release', 'unsupported', 'closed']) {
    const f = broadcastFixture(), before = {...f.video.style}; f.api.action('mask');
    const mask = f.node('crtmonitormask'); assert.equal(mask.hidden, false);
    if (reason === 'release') f.api.release();
    else f.set(reason === 'unsupported' ? {pack: 'legacy'} : {opened: false});
    assert.equal(mask.hidden, true); assert.equal(f.api.maskEnabled(), false);
    f.api.sync(); f.api.apply(); assert.equal(mask.hidden, true);
    const rect = {left: 4, top: 5, width: 100, height: 50};
    assert.deepEqual(plain(f.api.adjusted(rect)), rect); assert.deepEqual(f.video.style, before);
    if (reason === 'release') f.set({pack: 'photo-a'});
    f.set({pack: 'broadcast21', opened: true});
    assert.equal(f.api.state().bezelMask, true); assert.equal(f.api.maskEnabled(), true); assert.equal(mask.hidden, false);
    assert.equal(f.player.querySelectorAll('#crtmonitormask').length, 1); assert.equal(mask.querySelectorAll('img').length, 1);
  }
});
test('broadcast21 masque getters : idempotents, aucun save/refresh ou style vidéo, DOM unique après sync/apply', () => {
  const f = broadcastFixture(); f.api.action('mask'); f.api.set('volume', 58); f.api.set('aperture', 32);
  f.api.action('source-info'); f.api.action('underscan');
  const mask = f.node('crtmonitormask'), image = mask.querySelector('img'), rect = {left: 1, top: 2, width: 800, height: 600};
  const state = plain(f.api.state()), adjusted = plain(f.api.adjusted(rect)), filter = f.api.filter();
  const refreshes = f.refreshes, writes = f.writes.length, timers = f.timers.size;
  const style = {...f.video.style}, maskStyle = {...mask.style}, imageSrc = image.src || image.getAttribute('src');
  for (let i = 0; i < 20; i++) {
    assert.deepEqual(plain(f.api.state()), state); assert.equal(f.api.maskEnabled(), true);
    assert.deepEqual(plain(f.api.adjusted(rect)), adjusted); assert.equal(f.api.filter(), filter);
    assert.equal(f.api.transform(), ''); assert.equal(f.api.visibility(), 'hidden'); assert.equal(f.api.isOpen(), false);
    f.api.sync(); f.api.apply();
  }
  assert.equal(f.refreshes, refreshes); assert.equal(f.writes.length, writes); assert.equal(f.timers.size, timers);
  assert.deepEqual(f.video.style, style); assert.deepEqual(mask.style, maskStyle);
  assert.equal(image.src || image.getAttribute('src'), imageSrc); assert.equal(mask.hidden, false);
  assert.equal(f.video.volume, .58); assert.equal(f.video.muted, true);
  assert.equal(f.player.querySelectorAll('#crtmonitormask').length, 1); assert.equal(mask.querySelector('img'), image);
});

/* pvmwood partage seulement le masque avec broadcast21 : quatre potars,
   neuf préférences, et aucun contrôle aperture/volume ni nouveau média. */
function pvmwoodFixture(options = {}) {
  const f = fixture(options);
  f.doc.createElementNS = (ns, tag) => {
    const el = f.doc.createElement(tag); el.namespaceURI = ns; return el;
  };
  f.host.supported = p => ['bvm20', 'photo-a', 'photo-b', 'broadcast21', 'pvmwood'].includes(p);
  f.host.getMaskInfo = () => f.host.getPack() === 'pvmwood'
    ? {src: 'assets/crt-overlays/sony-user-20261204/pvmwood-mask-16x9.png'}
    : syntheticMask;
  f.host.getMaskClip = () => glassClip;
  f.host.getMaskRect = () => f.host.getPack() === 'pvmwood'
    ? {left: 160, top: 120, width: 640, height: 360, border: 0}
    : {left: 120, top: 80, width: 640, height: 360, border: 0};
  f.video.volume = options.volume === undefined ? .41 : options.volume;
  f.set({pack: 'pvmwood', hotspots: pvmwoodHotspots()});
  return f;
}
function pvmwoodHotspots() {
  return ['phase', 'chroma', 'bright', 'contrast'].map((key, i) =>
    ({key, x: 25 + i * 10, y: 89, width: 5, height: 7})).concat([
    {action: 'power', x: 85, y: 89, width: 5, height: 7},
    {action: 'settings', x: 91, y: 89, width: 5, height: 7}
  ]);
}
test('pvmwood normalize masqué : onze clés, quatre nombres, booléen strict et contrats historiques préservés', () => {
  const api = library(), input = Object.freeze({bezelMask: true, phase: 90, aperture: 80, volume: 12,
    power: false, source: 'info', unknown: 1});
  const normalized = api.normalize(input, false, true);
  assert.deepEqual(Object.keys(normalized).sort(), ['phase', 'chroma', 'bright', 'contrast',
    'underscan', 'hv', 'blue', 'mono', 'bezelMask', 'power', 'source'].sort());
  assert.equal(normalized.phase, 45); assert.equal(normalized.bezelMask, true);
  assert.equal(normalized.aperture, undefined); assert.equal(normalized.volume, undefined);
  assert.equal(normalized.power, false); assert.equal(normalized.source, 'info');
  normalized.bezelMask = false; assert.equal(input.bezelMask, true);
  assert.equal(api.normalize(null, false, true).bezelMask, false);
  for (const value of [undefined, null, false, 0, 1, 'true', 'false', {}, []]) {
    assert.equal(api.normalize({bezelMask: value}, false, true).bezelMask, false);
  }
  for (const option of [undefined, false, 1, 'pvmwood']) {
    const original = api.normalize(input, false, option);
    assert.equal(Object.keys(original).length, 10); assert.equal(original.bezelMask, undefined);
  }
  assert.equal(Object.keys(api.normalize(input)).length, 10);
  for (const masked of [undefined, false, true]) {
    const broadcast = api.normalize(input, true, masked);
    assert.equal(Object.keys(broadcast).length, 13); assert.equal(broadcast.bezelMask, true);
    assert.equal(broadcast.aperture, 80); assert.equal(broadcast.volume, 12);
  }
});
test('pvmwood pupitre : quatre potars efficaces, extras rejetés sans SVG ni modification du volume', () => {
  const f = pvmwoodFixture(), names = ['phase', 'chroma', 'bright', 'contrast'];
  assert.deepEqual(f.dock.querySelectorAll('input').map(el => el.getAttribute('data-crt-monitor-range')), names);
  assert.equal(f.hs.querySelectorAll('input').length, 4);
  assert.equal(f.dock.getAttribute('data-crt-monitor-extended'), 'false');
  assert.equal(f.range('aperture'), null); assert.equal(f.range('volume'), null);
  f.set({hotspots: pvmwoodHotspots().concat([
    {key: 'aperture', x: 5, y: 89, width: 5, height: 7},
    {key: 'volume', x: 15, y: 89, width: 5, height: 7}
  ])});
  assert.equal(f.hs.querySelectorAll('input').length, 4);
  assert.equal(f.api.set('aperture', 50), false); assert.equal(f.api.set('volume', 75), false);
  f.api.focus();
  for (const name of names) {
    const el = f.range(name); el.focus();
    f.api.handleKey(f.event('Home')); assert.equal(f.api.state()[name], Number(el.min));
    f.api.handleKey(f.event('ArrowRight')); assert.equal(f.api.state()[name], Number(el.min) + 1);
    el.value = el.max; assert.equal(f.api.input(el), true);
    assert.equal(f.api.state()[name], Number(el.max));
  }
  f.api.action('mask'); f.api.action('source-smpte'); f.api.action('source-live');
  assert.equal(f.video.volume, .41);
  f.video.volume = .52; f.api.sync(); f.api.close(); f.api.focus();
  assert.equal(f.video.volume, .52);
  assert.equal(f.api.filter(), f.exported.filter(f.api.state()));
  assert.equal(f.player.querySelectorAll('feConvolveMatrix').length, 0);
  assert.equal(f.player.querySelectorAll('svg').length, 0);
  assert.equal(f.api.state().aperture, undefined); assert.equal(f.api.state().volume, undefined);
  assert.equal(f.player.querySelectorAll('video').length, 1);
  f.api.release(); assert.equal(f.video.volume, .52);
});
test('pvmwood persistance : neuf clés, préférence masque rechargée, POWER/source jamais sauvegardés', () => {
  const f = pvmwoodFixture();
  assert.equal(f.api.state().bezelMask, false); assert.equal(f.writes.length, 0);
  f.api.set('phase', 17); f.api.action('blue'); f.api.action('mask');
  f.api.action('source-info'); f.api.action('power'); f.api.set('contrast', 125);
  const saved = f.saved['mkt.crtMonitor'].packs.pvmwood;
  assert.deepEqual(Object.keys(saved).sort(), ['phase', 'chroma', 'bright', 'contrast',
    'underscan', 'hv', 'blue', 'mono', 'bezelMask'].sort());
  assert.equal(saved.bezelMask, true); assert.equal(saved.phase, 17); assert.equal(saved.contrast, 125);
  for (const key of ['power', 'source', 'volume', 'aperture']) assert.equal(saved[key], undefined);
  assert.deepEqual([...new Set(f.writes)], ['mkt.crtMonitor']);
  const reload = pvmwoodFixture({saved: f.saved, volume: .28});
  assert.equal(reload.api.state().bezelMask, true); assert.equal(reload.api.maskEnabled(), true);
  assert.equal(reload.api.state().phase, 17); assert.equal(reload.api.state().blue, true);
  assert.equal(reload.api.state().power, true); assert.equal(reload.api.state().source, 'live');
  assert.equal(reload.video.muted, false); assert.equal(reload.video.volume, .28);
  assert.equal(reload.node('crtmonitormask').hidden, false); assert.equal(reload.writes.length, 0);
  const clone = reload.api.state(); clone.bezelMask = false;
  assert.equal(reload.api.state().bezelMask, true);
});
test('pvmwood anciens presets : masque absent ou invalide false, bank nettoyée selon chaque pack', () => {
  for (const preset of [{}, {bezelMask: 'true'}, {bezelMask: 1}, {bezelMask: null}]) {
    const f = pvmwoodFixture({saved: {'mkt.crtMonitor': {version: 1, packs: {
      pvmwood: {...preset, aperture: 80, volume: 95, power: false, source: 'info'},
      broadcast21: {bezelMask: true, aperture: 32, volume: 61},
      'photo-a': {bezelMask: true, aperture: 99, volume: 99, phase: 8}
    }}}});
    assert.equal(f.api.state().bezelMask, false); assert.equal(f.api.maskEnabled(), false);
    assert.equal(f.api.state().power, true); assert.equal(f.api.state().source, 'live');
    assert.equal(f.video.volume, .41); assert.equal(f.node('crtmonitormask').hidden, true);
    f.api.set('bright', 112);
    const bank = f.saved['mkt.crtMonitor'].packs;
    assert.equal(Object.keys(bank.pvmwood).length, 9); assert.equal(bank.pvmwood.bezelMask, false);
    assert.equal(bank.pvmwood.volume, undefined); assert.equal(bank.pvmwood.aperture, undefined);
    assert.equal(Object.keys(bank.broadcast21).length, 11);
    assert.equal(bank.broadcast21.bezelMask, true); assert.equal(bank.broadcast21.volume, 61);
    assert.equal(bank.broadcast21.aperture, 32);
    assert.equal(Object.keys(bank['photo-a']).length, 8); assert.equal(bank['photo-a'].phase, 8);
    assert.equal(bank['photo-a'].bezelMask, undefined);
  }
});
test('pvmwood masque UI : bouton réutilisé ON/OFF, clavier et TV INFO conservé sur les autres anciens packs', () => {
  const f = pvmwoodFixture(), maskButton = f.button('mask');
  assert.ok(maskButton); assert.equal(f.button('source-info'), null);
  assert.equal(maskButton.textContent, 'MASQUE · OFF'); assert.equal(maskButton.getAttribute('aria-pressed'), 'false');
  f.api.focus(); maskButton.focus(); f.api.handleKey(f.event('Enter'));
  assert.equal(maskButton.textContent, 'MASQUE · ON'); assert.equal(maskButton.getAttribute('aria-pressed'), 'true');
  f.api.handleKey(f.event('Enter', {repeat: true})); assert.equal(f.api.state().bezelMask, true);
  assert.equal(f.api.click(maskButton), true); assert.equal(f.api.state().bezelMask, false);
  assert.equal(maskButton.textContent, 'MASQUE · OFF'); assert.equal(maskButton.getAttribute('aria-pressed'), 'false');
  assert.equal(f.api.action('source-info'), true); assert.equal(f.api.state().source, 'info');
  for (const pack of ['bvm20', 'photo-a', 'photo-b']) {
    f.set({pack});
    assert.equal(f.button('mask'), null); assert.equal(f.button('source-info'), maskButton);
    assert.match(maskButton.textContent, /TV INFO/);
    const before = plain(f.api.state()), writes = f.writes.length;
    assert.equal(f.api.action('mask'), false); assert.equal(f.api.set('bezelMask', true), false);
    assert.deepEqual(plain(f.api.state()), before); assert.equal(f.writes.length, writes);
  }
  f.set({pack: 'pvmwood'}); assert.equal(f.button('mask'), maskButton);
  assert.equal(maskButton.textContent, 'MASQUE · OFF');
  assert.equal(f.api.state().power, true); assert.equal(f.api.state().source, 'live');
});
test('pvmwood masque toggle/set : source, POWER, mute, volume, styles et flux invariants', () => {
  for (const muted of [false, true]) for (const sourceName of ['live', 'smpte', 'info']) for (const power of [false, true]) {
    const f = pvmwoodFixture({muted, volume: .23});
    f.api.action('source-' + sourceName); if (!power) f.api.action('power');
    const state = plain(f.api.state()), style = {...f.video.style}, audio = [f.video.muted, f.video.volume];
    const stream = f.video.srcObject, src = f.video.src;
    for (const enabled of [true, false]) {
      assert.equal(f.api.action('mask'), true);
      assert.deepEqual(plain(f.api.state()), {...state, bezelMask: enabled});
      assert.deepEqual([f.video.muted, f.video.volume], audio); assert.deepEqual(f.video.style, style);
      assert.equal(f.video.srcObject, stream); assert.equal(f.video.src, src);
    }
    assert.equal(f.api.set('bezelMask', true), true); assert.equal(f.api.maskEnabled(), true);
    const writes = f.writes.length;
    assert.equal(f.api.set('bezelMask', true), true); assert.equal(f.writes.length, writes);
    assert.equal(f.api.set('bezelMask', 'true'), true); assert.equal(f.api.state().bezelMask, false);
    assert.deepEqual([f.video.muted, f.video.volume], audio);
  }
});
test('pvmwood masque adjusted : rectangle local dans opening, underscan sans cumul et callbacks facultatifs', () => {
  const f = pvmwoodFixture(), opening = Object.freeze({left: 100, top: 40, width: 800, height: 600, border: 5});
  const maskRect = Object.freeze(f.host.getMaskRect());
  assert.ok(maskRect.left >= opening.left && maskRect.top >= opening.top);
  assert.ok(maskRect.left + maskRect.width <= opening.left + opening.width);
  assert.ok(maskRect.top + maskRect.height <= opening.top + opening.height);
  let calls = 0; f.host.getMaskRect = () => { calls++; return maskRect; };
  assert.deepEqual(plain(f.api.adjusted(opening)), opening); assert.equal(calls, 0);
  f.api.action('mask'); assert.deepEqual(plain(f.api.adjusted(opening)), maskRect);
  f.api.action('underscan');
  const expected = plain(f.exported.adjustRect(maskRect, {underscan: true}));
  for (let i = 0; i < 5; i++) {
    const adjusted = f.api.adjusted(opening);
    assert.deepEqual(plain(adjusted), expected); assert.notEqual(adjusted, maskRect);
  }
  assert.deepEqual(maskRect, {left: 160, top: 120, width: 640, height: 360, border: 0});
  assert.deepEqual(opening, {left: 100, top: 40, width: 800, height: 600, border: 5});
  for (const callback of [undefined, () => null]) {
    if (callback) f.host.getMaskRect = callback; else delete f.host.getMaskRect;
    assert.deepEqual(plain(f.api.adjusted(opening)), plain(f.exported.adjustRect(opening, {underscan: true})));
  }
  f.host.getMaskRect = () => { throw new Error('Pas de géométrie pour un masque inactif'); };
  f.api.action('mask'); f.api.adjusted(opening);
  f.set({pack: 'photo-a'}); assert.deepEqual(plain(f.api.adjusted(opening)), opening);
  f.set({opened: false}); assert.deepEqual(plain(f.api.adjusted(opening)), opening);
});
test('pvmwood masque guide/menu : seule la couche guide disparaît, préférence et géométrie conservées', () => {
  const f = pvmwoodFixture(), mask = f.node('crtmonitormask'), image = mask.querySelector('img');
  assert.equal(mask.hidden, true); assert.equal(image.getAttribute('src'), null);
  f.api.action('mask');
  assert.equal(mask.hidden, false); assert.equal(image.getAttribute('src'), f.host.getMaskInfo().src);
  assert.deepEqual(['left', 'top', 'width', 'height'].map(k => mask.style[k]), ['20px', '10px', '1200px', '680px']);
  const saved = plain(f.saved), writes = f.writes.length, style = {...f.video.style};
  f.set({menu: true, canvas: {left: 35, top: 25, width: 1000, height: 560}});
  assert.equal(mask.hidden, false); assert.equal(f.dock.hidden, true);
  assert.deepEqual(['left', 'top', 'width', 'height'].map(k => mask.style[k]), ['35px', '25px', '1000px', '560px']);
  f.set({guide: true}); assert.equal(mask.hidden, true); assert.equal(f.api.maskEnabled(), true);
  assert.equal(f.api.state().bezelMask, true);
  assert.deepEqual(plain(f.api.adjusted({left: 0, top: 0, width: 1, height: 1})), f.host.getMaskRect());
  assert.equal(f.api.action('mask'), false);
  f.set({guide: false}); assert.equal(mask.hidden, false);
  f.set({menu: false}); f.api.focus(); f.api.close(); assert.equal(mask.hidden, false);
  assert.equal(f.writes.length, writes); assert.deepEqual(plain(f.saved), saved);
  assert.deepEqual(f.video.style, style); assert.equal(f.video.volume, .41);
});
test('pvmwood masque RESET : false persisté, neuf clés, quatre potars et aucun changement du volume', () => {
  const f = pvmwoodFixture({volume: .29, muted: true});
  f.api.action('mask'); f.api.set('phase', 32); f.api.set('bright', 135);
  f.api.action('hv'); f.api.action('blue'); f.api.action('source-info'); f.api.action('power');
  f.set({mode: 'wide', intensity: 17});
  assert.equal(f.api.action('reset'), true);
  assert.deepEqual(plain(f.api.state()), plain(f.exported.normalize(null, false, true)));
  assert.equal(f.api.maskEnabled(), false); assert.equal(f.node('crtmonitormask').hidden, true);
  const saved = f.saved['mkt.crtMonitor'].packs.pvmwood;
  assert.equal(Object.keys(saved).length, 9); assert.equal(saved.bezelMask, false);
  for (const key of ['power', 'source', 'volume', 'aperture']) assert.equal(saved[key], undefined);
  assert.equal(f.video.volume, .29); assert.equal(f.video.muted, true);
  assert.equal(f.mode, 'wide'); assert.equal(f.intensity, 17);
  assert.equal(f.dock.querySelectorAll('input').length, 4);
  const reload = pvmwoodFixture({saved: f.saved});
  assert.equal(reload.api.state().bezelMask, false); assert.equal(reload.node('crtmonitormask').hidden, true);
});
test('pvmwood masque isolation/lifecycle : broadcast indépendant, anciens sans masque et DOM/listeners uniques', () => {
  const f = pvmwoodFixture(), mask = f.node('crtmonitormask'), image = mask.querySelector('img'), maskButton = f.button('mask');
  f.api.action('mask'); f.api.set('phase', 19);
  const pvmSrc = image.getAttribute('src');
  f.set({pack: 'broadcast21', hotspots: broadcastHotspots()});
  assert.equal(f.api.state().bezelMask, false); assert.equal(mask.hidden, true);
  assert.equal(f.button('mask'), maskButton); assert.equal(f.dock.querySelectorAll('input').length, 6);
  f.api.action('mask'); f.api.set('aperture', 32); f.api.set('volume', 62); f.api.set('phase', -7);
  assert.equal(image.getAttribute('src'), pvmSrc); assert.equal(image.hidden, true);
  assert.equal(mask.style.clipPath, glassClip); assert.equal(f.video.volume, .62);
  f.set({pack: 'pvmwood', hotspots: pvmwoodHotspots()}, false);
  assert.equal(f.api.maskEnabled(), true); assert.equal(f.video.volume, .41);
  assert.equal(f.api.state().phase, 19); f.api.sync();
  assert.equal(image.getAttribute('src'), pvmSrc); assert.equal(image.hidden, false);
  assert.equal(mask.style.clipPath, ''); assert.equal(f.dock.querySelectorAll('input').length, 4);
  assert.doesNotMatch(f.api.filter(), /aperture/);
  f.api.action('mask'); assert.equal(f.api.state().bezelMask, false);
  f.set({pack: 'broadcast21', hotspots: broadcastHotspots()});
  assert.equal(f.api.state().bezelMask, true); assert.equal(f.api.state().phase, -7);
  assert.equal(f.api.state().aperture, 32); assert.equal(f.api.state().volume, 62);
  f.set({pack: 'photo-a'}); f.api.set('bright', 120);
  assert.equal(f.api.state().bezelMask, undefined); assert.equal(mask.hidden, true);
  let bank = f.saved['mkt.crtMonitor'].packs;
  assert.equal(Object.keys(bank.pvmwood).length, 9); assert.equal(bank.pvmwood.bezelMask, false);
  assert.equal(Object.keys(bank.broadcast21).length, 11); assert.equal(bank.broadcast21.bezelMask, true);
  assert.equal(Object.keys(bank['photo-a']).length, 8); assert.equal(bank['photo-a'].bezelMask, undefined);
  f.set({pack: 'pvmwood', hotspots: pvmwoodHotspots()}); f.api.action('mask');
  for (const reason of ['closed', 'unsupported', 'release']) {
    if (reason === 'release') f.api.release();
    else f.set(reason === 'closed' ? {opened: false} : {pack: 'legacy'});
    assert.equal(f.api.maskEnabled(), false); assert.equal(mask.hidden, true);
    f.api.sync(); f.api.apply(); assert.equal(mask.hidden, true);
    if (reason === 'release') f.set({pack: 'photo-a'});
    f.set({pack: 'pvmwood', opened: true, hotspots: pvmwoodHotspots()});
    assert.equal(f.api.maskEnabled(), true); assert.equal(mask.hidden, false);
    assert.equal(f.api.state().power, true); assert.equal(f.api.state().source, 'live');
  }
  const refreshes = f.refreshes, writes = f.writes.length, style = {...f.video.style};
  for (let i = 0; i < 20; i++) { f.api.state(); f.api.maskEnabled(); f.api.filter(); f.api.sync(); f.api.apply(); }
  assert.equal(f.refreshes, refreshes); assert.equal(f.writes.length, writes);
  assert.deepEqual(f.video.style, style); assert.equal(f.video.volume, .41);
  assert.equal(f.player.querySelectorAll('#crtmonitormask').length, 1); assert.equal(mask.querySelector('img'), image);
  assert.equal(f.player.querySelectorAll('#crtmonitorcontrols').length, 1);
  assert.equal(f.player.querySelectorAll('feConvolveMatrix').length, 1);
  assert.equal(f.player.listeners.mousedown.length, 1); assert.equal(f.doc.listeners.mousemove.length, 1);
  const reload = pvmwoodFixture({saved: f.saved});
  assert.equal(reload.api.state().bezelMask, true);
  reload.set({pack: 'broadcast21', hotspots: broadcastHotspots()});
  assert.equal(reload.api.state().bezelMask, true); assert.equal(reload.api.state().aperture, 32);
  assert.equal(reload.api.state().volume, 62);
  bank = f.saved['mkt.crtMonitor'].packs;
  assert.equal(Object.keys(bank.pvmwood).length, 9);
});

/* Sony rack : fixture opt-in seulement ; les 79 scénarios antérieurs restent inchangés. */
test('sonyrack : contrôleur photo générique, quatre potars, TV INFO et huit préférences sans aperture/volume/masque', () => {
  const f = fixture(), names = ['phase', 'chroma', 'bright', 'contrast'];
  f.host.supported = p => ['bvm20', 'photo-a', 'photo-b', 'sonyrack'].includes(p);
  f.video.volume = .37;
  const before = {...f.video.style}, src = f.video.src, stream = f.video.srcObject;
  f.set({pack: 'sonyrack', hotspots: names.map((key, i) =>
    ({key, label: key, x: 25 + i * 10, y: 89, width: 5, height: 7})).concat([
    {action: 'settings', label: 'Image', x: 80, y: 89, width: 5, height: 7},
    {action: 'source-info', label: 'TV INFO locale', x: 86, y: 89, width: 5, height: 7},
    {action: 'power', label: 'Power', x: 92, y: 89, width: 5, height: 7}
  ])});
  assert.equal(f.host.getPack(), 'sonyrack'); assert.equal(f.api.focus(), true);
  assert.deepEqual(f.dock.querySelectorAll('input').map(el => el.getAttribute('data-crt-monitor-range')), names);
  assert.deepEqual(f.hs.querySelectorAll('input').map(el => el.getAttribute('data-crt-monitor-range')), names);
  assert.equal(f.dock.getAttribute('data-crt-monitor-extended'), 'false');
  assert.match(f.button('source-info').textContent, /TV INFO/); assert.equal(f.button('mask'), null);
  for (const key of ['volume', 'aperture']) {
    assert.equal(f.range(key), null); assert.equal(f.range(key, f.hs), null);
    assert.equal(f.api.set(key, 90), false); assert.equal(f.api.state()[key], undefined);
  }
  assert.equal(f.api.action('mask'), false); assert.equal(f.api.state().bezelMask, undefined);
  assert.equal(Object.keys(f.api.state()).length, 10, 'contrat moniteur historique');
  for (const [i, key] of names.entries()) {
    const range = f.range(key, f.hs); range.value = String(key === 'phase' ? 12 : 110 + i);
    assert.equal(f.api.input(range), true); assert.equal(f.api.state()[key], Number(range.value));
  }
  f.api.action('underscan'); f.api.action('hv'); f.api.action('blue'); f.api.action('mono');
  assert.equal(f.api.click(f.button('source-info', f.hs)), true);
  assert.equal(f.api.state().source, 'info'); assert.equal(f.video.muted, true);
  f.api.action('source-live'); assert.equal(f.video.muted, false);
  f.api.action('power'); assert.equal(f.api.state().power, false); assert.equal(f.video.muted, true);
  f.api.action('power'); assert.equal(f.video.muted, false);
  const saved = f.saved['mkt.crtMonitor'].packs.sonyrack;
  assert.deepEqual(Object.keys(saved).sort(), ['phase', 'chroma', 'bright', 'contrast', 'underscan', 'hv', 'blue', 'mono'].sort());
  for (const key of ['volume', 'aperture', 'bezelMask', 'source', 'power']) assert.equal(saved[key], undefined);
  assert.deepEqual([...new Set(f.writes)], ['mkt.crtMonitor']);
  assert.equal(f.player.querySelectorAll('video').length, 1); assert.equal(f.player.querySelectorAll('feConvolveMatrix').length, 0);
  assert.equal(f.video.volume, .37); assert.equal(f.video.src, src); assert.equal(f.video.srcObject, stream);
  assert.deepEqual(f.video.style, before, 'le contrôleur ne recadre pas ni ne reconnecte la vidéo');
  f.set({pack: 'photo-a'}); f.set({pack: 'sonyrack'});
  assert.equal(f.api.state().phase, 12); assert.equal(f.api.state().source, 'live'); assert.equal(f.api.state().power, true);
  assert.equal(f.api.maskEnabled(), false); assert.match(f.button('source-info').textContent, /TV INFO/);
});
