'use strict';

// Tests du vrai script applicatif, instrumenté en mémoire uniquement.
// Le DOM, les bibliothèques média et les timers sont simulés : aucun flux réseau.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scriptStart = html.lastIndexOf('<script>') + '<script>'.length;
const script = html.slice(scriptStart, html.indexOf('</script>', scriptStart));
const bootMarker = '/* ---------- démarrage ---------- */';
assert.ok(script.includes(bootMarker));
const instrumented = script.slice(0, script.indexOf(bootMarker)) + '\n' +
  'globalThis.__test={S:S,play:play,zap:zap,closePlayer:closePlayer,attach:attach,' +
  'hideChannel:hideChannel,captureZapQueue:captureZapQueue,withDash:withDash,' +
  'toggleFav:toggleFav,renderHome:renderHome,loadPlaylist:loadPlaylist,parseM3u:parseM3u,' +
  'openPlayerGuide:openPlayerGuide,closePlayerGuide:closePlayerGuide,renderPlayerGuide:renderPlayerGuide,' +
  'guideChannels:guideChannels,orderedChannels:orderedChannels,orderKey:orderKey,' +
  'moveGuideChannel:moveGuideChannel,resetGuideOrder:resetGuideOrder,playerGuideAction:playerGuideAction,' +
  'orderScope:orderScope,updatePlayerGuide:updatePlayerGuide};\n})();';

function fixture({ urls = ['a.mp4', 'b.mp4', 'c.mp4'], order = ['c', 'b', 'c', 'a', 'b'], stored = {} } = {}) {
  const listeners = {}, timers = new Map(), nodes = {}, media = [], scripts = [], storage = new Map(Object.entries(stored));
  let time = 0, serial = 0, scrolls = 0, exits = 0;
  let app;
  const doc = { activeElement: null, fullscreenElement: null, menus: [], nav: [], rendered: [], guideControls: [] };
  function matches(el, selector) {
    return selector.split(',').some(part => {
      let s = part.trim();
      const not = [...s.matchAll(/:not\(([^)]+)\)/g)].map(m => m[1]);
      s = s.replace(/:not\([^)]+\)/g, '');
      if (not.some(n => matches(el, n))) return false;
      const ids = [...s.matchAll(/#([\w-]+)/g)];
      if (ids.some(m => el.id !== m[1])) return false;
      const classes = [...s.matchAll(/\.([\w-]+)/g)];
      if (classes.some(m => !el.classList.contains(m[1]))) return false;
      const attrs = [...s.matchAll(/\[([\w-]+)(?:=["']?([^\]"']*)["']?)?\]/g)];
      if (attrs.some(m => !el.hasAttribute(m[1]) || (m[2] !== undefined && String(el.getAttribute(m[1])) !== m[2]))) return false;
      const tag = /^[a-z][\w-]*/i.exec(s);
      return !tag || el.tagName === tag[0].toUpperCase();
    });
  }
  function descendants(el) {
    return el.children.flatMap(child => [child, ...descendants(child)]);
  }
  function visible(el) {
    for (let n = el; n; n = n.parentNode) if (n.hidden) return false;
    return true;
  }
  function element(id, tag = 'DIV', attrs = {}, y = 100) {
    const el = {
      id, tagName: tag, attrs, hidden: false, disabled: false, tabIndex: tag === 'BUTTON' ? 0 : -1,
      textContent: '', className: attrs.class || '', style: {}, children: [], parentNode: null, focusCount: 0,
      scrollTop: 0, scrollLeft: 0, clientHeight: 400, value: '',
      getAttribute(k) { return Object.hasOwn(this.attrs, k) ? this.attrs[k] : null; },
      setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'class') this.className = String(v); if (k === 'tabindex') this.tabIndex = +v; },
      hasAttribute(k) { return Object.hasOwn(this.attrs, k); },
      removeAttribute(k) { delete this.attrs[k]; if (k === 'src') this.src = ''; },
      focus() { this.focusCount++; doc.activeElement = this; },
      scrollIntoView() { scrolls++; },
      getBoundingClientRect() { return { top: y, bottom: y + 40, left: 0, right: 100, width: 100, height: 40 }; },
      querySelector(s) { return this.querySelectorAll(s)[0] || null; },
      querySelectorAll(s) { return descendants(this).filter(child => matches(child, s)); },
      closest(s) { for (let n = this; n; n = n.parentNode) if (matches(n, s)) return n; return null; },
      contains(other) { return this === other || descendants(this).includes(other); },
      appendChild(child) { child.parentNode = this; this.children.push(child); return child; },
      click() { click(this); },
      classList: { contains(name) { return el.className.split(' ').includes(name); } }
    };
    let markup = '';
    Object.defineProperties(el, {
      offsetWidth: { get() { return visible(this) ? 100 : 0; } },
      offsetHeight: { get() { return visible(this) ? 40 : 0; } },
      innerHTML: {
        get() { return markup; },
        set(value) {
          markup = String(value);
          // Aucun parseur HTML : les contrôles connus sont des doubles explicites.
          if (app && id === 'plguidebody') {
            if (markup) syncGuideDOM();
            else {
              for (const child of this.children) child.parentNode = null;
              this.children = [];
              for (const dynamicId of ['pglist', 'pgfilters', 'pgsort', 'pgcount', 'pgcategory']) delete nodes[dynamicId];
              doc.guideControls = staticGuideControls;
            }
          }
        }
      }
    });
    return el;
  }
  for (const id of ['pl', 'vid', 'plinfo', 'plnum', 'plname', 'plfav', 'plpos', 'plstatus', 'plloading', 'plerr', 'plerrmsg', 'plnow', 'plnext', 'plbar', 'toast', 'app', 'shell', 'plguide', 'plguidebody']) {
    nodes[id] = element(id);
  }
  nodes.pl.hidden = true;
  nodes.plerr.hidden = true;
  nodes.plloading.hidden = true;
  nodes.plguide.hidden = true;
  nodes.plguide.setAttribute('role', 'dialog');
  nodes.plguide.setAttribute('data-player-menu', '');
  nodes.plguide.setAttribute('aria-hidden', 'true');
  nodes.pl.appendChild(nodes.plguide);
  nodes.plguide.appendChild(nodes.plguidebody);
  function guideButton(action, id, attrs = {}, y = 100) {
    return element('pg-' + action + '-' + (id || ''), 'BUTTON', { 'data-f': '', 'data-pg': action, ...(id ? { 'data-id': id } : {}), ...attrs }, y);
  }
  const staticGuideControls = ['close', 'pageup', 'pagedown'].map(action => guideButton(action));
  for (const control of staticGuideControls) nodes.plguide.appendChild(control);
  doc.guideControls = staticGuideControls;
  function syncGuideDOM() {
    const controls = [guideButton('filter', '', { 'data-filter': 'all' }),
      guideButton('filter', '', { 'data-filter': 'fav' })];
    for (const id of ['pglist', 'pgcount', 'pgfilters']) nodes[id] = element(id);
    nodes.pgcategory = element('pgcategory', 'SELECT', { 'data-f': '', class: 'pg-category' });
    nodes.pgcategory.tabIndex = 0;
    nodes.pgcategory.value = app.S.guideFilter === 'group' ? app.S.guideGroup : '';
    nodes.pgsort = guideButton('sort'); nodes.pgsort.id = 'pgsort';
    controls.push(nodes.pgsort, guideButton('reset'));
    nodes.pgfilters.children = controls.filter(c => c.getAttribute('data-pg') === 'filter').concat(nodes.pgcategory, nodes.pgcount);
    const list = Array.from(app.guideChannels());
    const rows = [];
    for (const [i, c] of list.entries()) {
      const row = element('pg-row-' + c.id, 'DIV', { class: 'pg-row', 'data-guide-row': c.id }, 200 + i * 60);
      const buttons = ['play', 'fav'].concat(app.S.guideSort ? ['up', 'down'] : []).map(action => guideButton(action, c.id, {}, 200 + i * 60));
      for (const button of buttons) {
        if ((button.getAttribute('data-pg') === 'up' && i === 0) || (button.getAttribute('data-pg') === 'down' && i === list.length - 1)) button.disabled = true;
        row.appendChild(button);
      }
      buttons[0].appendChild(element('now-' + c.id, 'SPAN', { class: 'pg-now' }));
      buttons[0].appendChild(element('next-' + c.id, 'SPAN', { class: 'pg-next' }));
      rows.push(row); controls.push(...buttons);
    }
    nodes.pglist.children = rows;
    for (const row of rows) row.parentNode = nodes.pglist;
    for (const child of nodes.plguidebody.children) child.parentNode = null;
    nodes.plguidebody.children = [nodes.pgfilters, nodes.pgsort, controls.find(c => c.getAttribute('data-pg') === 'reset'), nodes.pglist];
    for (const child of nodes.plguidebody.children) child.parentNode = nodes.plguidebody;
    for (const child of nodes.pgfilters.children) child.parentNode = nodes.pgfilters;
    doc.guideControls = staticGuideControls.concat(controls);
  }
  const starMarkup = html.match(/<span([^>]*\bid="plfav"[^>]*)>([^<]*)<\/span>/);
  assert.ok(starMarkup, 'étoile présente dans le vrai HTML');
  nodes.plfav.textContent = starMarkup[2];
  for (const [, key, value] of starMarkup[1].matchAll(/([\w-]+)="([^"]*)"/g)) nodes.plfav.setAttribute(key, value);
  nodes.plfav.className = nodes.plfav.getAttribute('class');
  doc.documentElement = element('root');
  doc.body = { contains(el) { return !!el; } };
  doc.exitFullscreen = () => { exits++; doc.fullscreenElement = null; };
  doc.documentElement.requestFullscreen = () => { doc.fullscreenElement = doc.documentElement; };
  doc.addEventListener = (kind, fn, capture) => { (listeners[kind] ||= []).push({ fn, capture }); };
  doc.removeEventListener = () => {};
  doc.createElement = tag => element('', tag.toUpperCase());
  doc.head = {
    appendChild(el) { el.parentNode = this; scripts.push(el); },
    removeChild(el) { el.parentNode = null; }
  };
  doc.querySelector = s => {
    if (s === '#app .hero .pri') return doc.rendered[0] || null;
    if (s === '#shell [data-f]') return doc.nav[0] || null;
    if (/^#[\w-]+$/.test(s)) return nodes[s.slice(1)] || null;
    const scoped = /^(#[\w-]+)\s+(.+)$/.exec(s);
    if (scoped && nodes[scoped[1].slice(1)]) return nodes[scoped[1].slice(1)].querySelector(scoped[2]);
    if (s.includes('data-pg')) return doc.guideControls.find(el => matches(el, s)) || null;
    return null;
  };
  doc.querySelectorAll = s => {
    if (s === '#app [data-play]') return doc.rendered;
    if (s === '#shell [data-f]') return doc.nav;
    if (s === '[data-player-menu],[role="dialog"],[role="menu"]') return [...doc.menus, nodes.plguide];
    const scoped = /^(#[\w-]+)\s+(.+)$/.exec(s);
    if (scoped && nodes[scoped[1].slice(1)]) return nodes[scoped[1].slice(1)].querySelectorAll(scoped[2]);
    if (s.includes('data-pg')) return doc.guideControls.filter(el => matches(el, s));
    return [];
  };
  doc.getElementById = id => nodes[id] || null;
  const video = nodes.vid;
  video.playCount = 0; video.pauseCount = 0; video.loadCount = 0; video.playRejections = [];
  video.play = () => { video.playCount++; return { catch(fn) { video.playRejections.push(fn); } }; };
  video.pause = () => { video.pauseCount++; };
  video.load = () => { video.loadCount++; };
  video.canPlayType = () => 'maybe';
  class Hls {
    static Events = { MANIFEST_PARSED: 'manifest', ERROR: 'error' };
    static isSupported() { return true; }
    constructor() { this.handlers = {}; this.destroyed = false; media.push(this); }
    on(name, cb) { this.handlers[name] = cb; }
    loadSource(url) { this.url = url; }
    attachMedia(v) { this.video = v; }
    destroy() { this.destroyed = true; }
    emit(name, data) { this.handlers[name]?.(null, data); }
  }
  const context = {
    document: doc, console, Hls, Promise, Date, DOMParser: function () {},
    localStorage: { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) },
    getComputedStyle: () => ({ fontSize: '16px' }),
    setTimeout(fn, delay) { const id = ++serial; timers.set(id, { fn, at: time + delay }); return id; },
    clearTimeout(id) { timers.delete(id); },
    fetch: () => Promise.reject(new Error('Network disabled in tests')),
    innerHeight: 800,
    scrollTo() { scrolls++; }
  };
  context.window = context;
  vm.runInNewContext(instrumented, context, { filename: 'mini-kodi-tv-script.js' });
  app = context.__test;
  app.S.channels = urls.map((url, i) => ({ id: String.fromCharCode(97 + i), num: i + 101, name: 'Chaîne ' + String.fromCharCode(65 + i), group: 'TV', tvg: 'test' + i, url }));
  doc.rendered = order.map((id, i) => element('tile-' + i, 'BUTTON', { 'data-play': id }, 100 + i * 60));
  doc.nav = [element('menu-a', 'BUTTON', { 'data-f': '' }, 100), element('menu-b', 'BUTTON', { 'data-f': '' }, 200)];
  doc.activeElement = doc.rendered[0] || doc.nav[0];
  function key(key, keyCode = 0, options = {}) {
    const event = { key, keyCode, code: options.code || '', repeat: !!options.repeat,
      ctrlKey: !!options.ctrlKey, altKey: !!options.altKey, metaKey: !!options.metaKey,
      shiftKey: !!options.shiftKey,
      prevented: false, stopped: false,
      preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; } };
    for (const { fn } of listeners.keydown || []) fn(event);
    return event;
  }
  function click(el) { for (const { fn } of listeners.click || []) fn({ target: el }); }
  function change(el, value) { el.value = value; for (const { fn } of listeners.change || []) fn({ target: el }); }
  function advance(ms) {
    const end = time + ms;
    while (true) {
      const next = [...timers].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
      if (!next) break;
      time = next[1].at; timers.delete(next[0]); next[1].fn();
    }
    time = end;
  }
  function installDash() {
    context.dashjs = { MediaPlayer: () => ({ create() {
      const dash = { handlers: {}, resetCount: 0,
        on(name, fn) { this.handlers[name] = fn; },
        initialize(v, url, autoplay) { this.video = v; this.url = url; this.autoplay = autoplay; },
        reset() { this.resetCount++; } };
      media.push(dash); return dash;
    } }) };
  }
  return { app, context, doc, nodes, video, media, scripts, timers, storage, key, click, advance, element, installDash,
    guideButton, syncGuideDOM, change,
    scrolls: () => scrolls, exits: () => exits, queue: () => Array.from(app.S.zapQueue) };
}

test('Le JavaScript applicatif complet est syntaxiquement valide', () => {
  assert.doesNotThrow(() => new vm.Script(script));
  for (const id of ['plpos', 'plstatus', 'plloading']) assert.equal((html.match(new RegExp('id="' + id + '"', 'g')) || []).length, 1);
});

test('Les playlists intégrées restent identiques à la version Git de départ', () => {
  const before = execFileSync('git', ['show', 'b105469:index.html'], { cwd: root, encoding: 'utf8', maxBuffer: 2 * 1024 * 1024 });
  const playlists = value => value.match(/<script type="text\/plain"[^>]*>[\s\S]*?<\/script>/g);
  assert.deepEqual(playlists(html), playlists(before));
});

test('Un clic Accueil mémorise l’ordre rendu, déduplique et sélectionne le bon index', () => {
  const f = fixture(); f.click(f.doc.rendered[1]);
  assert.deepEqual(f.queue(), ['c', 'b', 'a']);
  assert.equal(f.app.S.zapIndex, 1); assert.equal(f.app.S.zapSource, 'home');
  assert.equal(f.app.S.cur.id, 'b'); assert.equal(f.doc.activeElement, f.nodes.pl);
});

test('Bas va à la suivante, Haut à la précédente et les deux bornes bouclent', () => {
  const f = fixture(); f.app.play('b', true);
  f.key('ArrowDown'); assert.equal(f.app.S.cur.id, 'a');
  f.key('ArrowDown'); assert.equal(f.app.S.cur.id, 'c');
  f.key('ArrowUp'); assert.equal(f.app.S.cur.id, 'a');
  f.key('ArrowUp'); assert.equal(f.app.S.cur.id, 'b');
});

test('Les seuls keyCode 38/40 et les noms de touches des TV fonctionnent', () => {
  const f = fixture(); f.app.play('b', true);
  f.key('Unidentified', 40); assert.equal(f.app.S.cur.id, 'a');
  f.key('', 38); assert.equal(f.app.S.cur.id, 'b');
  f.key('Up'); assert.equal(f.app.S.cur.id, 'c');
  f.key('Down'); assert.equal(f.app.S.cur.id, 'b');
});

test('Jaune/précédente et bleu/suivante reconnaissent les alias Tizen et empêchent la propagation', () => {
  for (const [name, code, expected] of [
    ['ColorF2Yellow', 0, 'c'], ['Yellow', 0, 'c'], ['', 405, 'c'], ['Unidentified', 405, 'c'],
    ['ColorF3Blue', 0, 'a'], ['Blue', 0, 'a'], ['', 406, 'a'], ['Unidentified', 406, 'a']
  ]) {
    const f = fixture(); f.app.play('b', true);
    const event = f.key(name, code);
    assert.equal(f.app.S.cur.id, expected, `${name || 'touche vide'}/${code}`);
    assert.ok(event.prevented && event.stopped, `${name || 'touche vide'}/${code}`);
    assert.deepEqual(f.queue(), ['c', 'b', 'a']);
  }
});

test('Les touches jaune/bleu conservent la file active et le plein écran, avec bornes sans boucle', () => {
  const f = fixture(); f.app.S.zapLoop = false; f.doc.fullscreenElement = f.doc.documentElement;
  f.app.play('b', true); f.key('Yellow'); assert.equal(f.app.S.cur.id, 'c');
  const playsAtEnd = f.video.playCount;
  f.key('ColorF2Yellow'); assert.equal(f.app.S.cur.id, 'c'); assert.equal(f.video.playCount, playsAtEnd);
  f.key('Blue'); assert.equal(f.app.S.cur.id, 'b');
  f.key('Blue'); assert.equal(f.app.S.cur.id, 'a');
  const playsAtStart = f.video.playCount;
  f.key('', 406); assert.equal(f.app.S.cur.id, 'a'); assert.equal(f.video.playCount, playsAtStart);
  assert.deepEqual(f.queue(), ['c', 'b', 'a']);
  assert.equal(f.doc.fullscreenElement, f.doc.documentElement); assert.equal(f.exits(), 0);
});

test('Jaune/bleu ne démarrent rien hors lecture et ne zappent pas un menu interactif visible', () => {
  const idle = fixture();
  for (const [name, code] of [['Yellow', 0], ['Blue', 0], ['', 405], ['', 406]]) idle.key(name, code);
  assert.equal(idle.app.S.cur, null); assert.equal(idle.video.playCount, 0); assert.equal(idle.video.loadCount, 0);

  const f = fixture(); f.app.play('b', true);
  const menu = f.element('overlay', 'DIV', { role: 'dialog' }); menu.children = f.doc.nav; f.doc.menus = [menu];
  f.doc.activeElement = menu.children[0]; const plays = f.video.playCount;
  f.key('Yellow'); assert.equal(f.app.S.cur.id, 'b'); assert.equal(f.doc.activeElement, menu.children[0]);
  f.key('ColorF3Blue'); assert.equal(f.app.S.cur.id, 'b'); assert.equal(f.doc.activeElement, menu.children[0]);
  assert.equal(f.video.playCount, plays); assert.deepEqual(f.queue(), ['c', 'b', 'a']);
});

test('Le zapping garde sa file malgré un changement de favoris et du rendu en arrière-plan', () => {
  const f = fixture(); f.app.play('b', true); f.app.toggleFav(); f.doc.rendered.reverse();
  f.key('ArrowDown'); assert.equal(f.app.S.cur.id, 'a');
  assert.deepEqual(f.queue(), ['c', 'b', 'a']);
});

test('La lecture ne déclenche ni navigation ni défilement de l’Accueil', () => {
  const f = fixture(); f.app.play('b', true); const focus = f.doc.activeElement;
  for (const name of ['ArrowDown', 'ArrowUp']) { const e = f.key(name); assert.ok(e.prevented && e.stopped); }
  assert.equal(f.scrolls(), 0); assert.equal(f.doc.activeElement, focus);
});

test('Une file d’une seule chaîne ne redémarre pas le flux', () => {
  const f = fixture({ urls: ['a.mp4'], order: ['a'] }); f.app.play('a', true);
  const plays = f.video.playCount, loads = f.video.loadCount;
  f.key('ArrowDown'); f.key('ArrowUp');
  assert.equal(f.video.playCount, plays); assert.equal(f.video.loadCount, loads);
});

test('Sans boucle, une borne conserve proprement la chaîne courante', () => {
  const f = fixture(); f.app.S.zapLoop = false; f.app.play('a', true); const plays = f.video.playCount;
  f.key('ArrowDown'); assert.equal(f.app.S.cur.id, 'a'); assert.equal(f.video.playCount, plays);
  f.app.play('c'); f.key('ArrowUp'); assert.equal(f.app.S.cur.id, 'c');
});

test('L’OSD affiche nom, numéro, position et chargement, puis disparaît après 4,5 s', () => {
  const f = fixture(); f.app.play('b', true);
  assert.equal(f.nodes.plname.textContent, 'Chaîne B'); assert.equal(f.nodes.plnum.textContent, 102);
  assert.equal(f.nodes.plpos.textContent, 'Position 2 / 3'); assert.equal(f.nodes.plstatus.textContent, 'Chargement…');
  assert.equal(f.nodes.plloading.hidden, false);
  f.video.onplaying(); assert.equal(f.app.S.playbackState, 'playing'); assert.equal(f.nodes.plloading.hidden, true);
  f.advance(4499); assert.equal(f.nodes.plinfo.className, 'pl-info');
  f.advance(1); assert.equal(f.nodes.plinfo.className, 'pl-info hide');
});

test('Un chargement long garde un petit indicateur et finit par une erreur récupérable', () => {
  const f = fixture(); f.app.play('b', true); f.advance(4500);
  assert.equal(f.nodes.plinfo.className, 'pl-info hide'); assert.equal(f.nodes.plloading.hidden, false);
  f.advance(15500); assert.equal(f.app.S.playbackState, 'error'); assert.equal(f.nodes.plerr.hidden, false);
  f.key('Enter'); assert.equal(f.app.S.playbackState, 'loading'); assert.equal(f.nodes.plerr.hidden, true);
});

test('Les différentes touches vertes ferment, nettoient et restaurent le focus sans quitter le plein écran', () => {
  for (const [name, code] of [['ColorF1Green', 0], ['Green', 0], ['', 404]]) {
    const f = fixture(); const before = f.doc.activeElement; f.doc.fullscreenElement = f.doc.documentElement;
    f.app.play('b', true); const oldToken = f.app.S.tok; f.key(name, code);
    assert.equal(f.nodes.pl.hidden, true); assert.equal(f.app.S.cur, null); assert.deepEqual(f.queue(), []);
    assert.ok(f.app.S.tok > oldToken); assert.equal(f.doc.activeElement, before);
    assert.equal(f.doc.fullscreenElement, f.doc.documentElement); assert.equal(f.exits(), 0);
    assert.equal(f.video.onplaying, null); assert.equal(f.video.onerror, null); assert.equal(f.timers.has(f.app.S.streamTimer), false);
  }
});

test('Hors lecture, les flèches déplacent le focus dans les menus normalement', () => {
  const f = fixture(); f.doc.activeElement = f.doc.nav[0];
  f.key('ArrowDown'); assert.equal(f.doc.activeElement, f.doc.nav[1]);
  f.key('ArrowUp'); assert.equal(f.doc.activeElement, f.doc.nav[0]); assert.equal(f.app.S.cur, null);
});

test('Un menu interactif visible reçoit les flèches au lieu de zapper', () => {
  const f = fixture(); f.app.play('b', true);
  const menu = f.element('overlay', 'DIV', { role: 'dialog' }); menu.children = f.doc.nav; f.doc.menus = [menu];
  f.doc.activeElement = menu.children[0]; f.key('ArrowDown');
  assert.equal(f.app.S.cur.id, 'b'); assert.equal(f.doc.activeElement, menu.children[1]);
  menu.hidden = true; f.key('ArrowDown'); assert.equal(f.app.S.cur.id, 'a');
});

test('Les erreurs et manifests obsolètes HLS ne pilotent pas la nouvelle chaîne', () => {
  const f = fixture({ urls: ['a.m3u8', 'b.m3u8', 'c.m3u8'] });
  f.app.play('b', true); const old = f.media[0], oldPlaying = f.video.onplaying;
  f.key('ArrowDown'); const current = f.media[1]; assert.equal(old.destroyed, true);
  const plays = f.video.playCount; old.emit('manifest'); old.emit('error', { fatal: true }); oldPlaying();
  assert.equal(f.video.playCount, plays); assert.equal(f.app.S.cur.id, 'a'); assert.equal(f.nodes.plerr.hidden, true);
  assert.equal(f.app.S.playbackState, 'loading'); current.emit('manifest'); assert.equal(f.video.playCount, plays + 1);
});

test('Des zaps rapides isolent toutes les anciennes callbacks', () => {
  const f = fixture({ urls: ['a.m3u8', 'b.m3u8', 'c.m3u8'] }); f.app.play('b', true);
  for (let i = 0; i < 10; i++) f.key('ArrowDown');
  const latest = f.media.at(-1), plays = f.video.playCount;
  for (const old of f.media.slice(0, -1)) { old.emit('manifest'); old.emit('error', { fatal: true }); }
  assert.equal(f.video.playCount, plays); assert.equal(f.nodes.plerr.hidden, true); latest.emit('manifest');
  assert.equal(f.video.playCount, plays + 1); assert.equal(f.app.S.cur.id, 'a');
});

test('Le téléchargement DASH est partagé et un retour interdit tout démarrage tardif', () => {
  const f = fixture({ urls: ['a.mpd', 'b.mpd', 'c.mpd'] }); f.app.play('b', true); f.key('ArrowDown');
  assert.equal(f.scripts.length, 1); f.key('', 404); f.installDash(); f.scripts[0].onload();
  assert.equal(f.media.length, 0); assert.equal(f.video.playCount, 0); assert.equal(f.nodes.pl.hidden, true);
});

test('Après chargement DASH partagé, seule la dernière chaîne initialise un lecteur', () => {
  const f = fixture({ urls: ['a.mpd', 'b.mpd', 'c.mpd'] }); f.app.play('b', true); f.key('ArrowDown');
  f.installDash(); f.scripts[0].onload(); assert.equal(f.media.length, 1); assert.equal(f.media[0].url, 'a.mpd');
  const old = f.media[0]; f.key('ArrowDown'); old.handlers.error();
  assert.equal(old.resetCount, 1); assert.equal(f.nodes.plerr.hidden, true); assert.equal(f.app.S.cur.id, 'c');
});

test('Le chargement DASH essaie le CDN de repli puis termine proprement en erreur', () => {
  const f = fixture({ urls: ['a.mpd'], order: ['a'] }); f.app.play('a', true);
  f.scripts[0].onerror(); assert.equal(f.scripts.length, 2); f.scripts[1].onerror();
  assert.equal(f.app.S.playbackState, 'error'); assert.equal(f.nodes.plerr.hidden, false);
});

test('Une rejection tardive de play() ne modifie pas la session courante', () => {
  const f = fixture(); f.app.play('b', true); const reject = f.video.playRejections[0]; f.key('ArrowDown');
  reject({ name: 'NotAllowedError' }); assert.equal(f.nodes.plerr.hidden, true); assert.equal(f.app.S.cur.id, 'a');
  f.video.playRejections.at(-1)({ name: 'NotAllowedError' }); assert.equal(f.nodes.plerr.hidden, false);
});

test('Une panne après démarrage affiche l’erreur et la reprise réarme la disparition de l’OSD', () => {
  const f = fixture(); f.app.play('b', true); f.video.onplaying(); f.video.onerror();
  assert.equal(f.app.S.playbackState, 'error'); f.video.onplaying();
  assert.equal(f.nodes.plerr.hidden, true); f.advance(4500); assert.equal(f.nodes.plinfo.className, 'pl-info hide');
});

test('Masquer la chaîne suit la file active, puis ferme quand la file est vide', () => {
  const f = fixture(); f.app.play('b', true); f.app.hideChannel(f.app.S.cur);
  assert.equal(f.app.S.cur.id, 'a'); assert.deepEqual(f.queue(), ['c', 'a']);
  f.app.hideChannel(f.app.S.cur); assert.equal(f.app.S.cur.id, 'c');
  f.app.hideChannel(f.app.S.cur); assert.equal(f.nodes.pl.hidden, true); assert.deepEqual(f.queue(), []);
});

test('Les boutons CH+ et CH− conservent la convention suivante/précédente', () => {
  const f = fixture(); f.app.play('b', true); f.key('ChannelUp', 427); assert.equal(f.app.S.cur.id, 'a');
  f.key('ChannelDown', 428); assert.equal(f.app.S.cur.id, 'b');
});

test('Les réglages de boucle sont persistés par le vrai gestionnaire de clic', () => {
  const f = fixture(); const button = f.element('loop', 'BUTTON', { 'data-act': 'zaploop' });
  f.click(button); assert.equal(f.app.S.zapLoop, false); assert.equal(f.storage.get('mkt.zapLoop'), 'false');
});

test('0, les codes clavier et les codes physiques basculent et persistent le favori courant', () => {
  for (const [key, code, options] of [
    ['0', 0, {}], ['', 48, {}], ['', 96, {}], ['', 0, { code: 'Digit0' }], ['', 0, { code: 'Numpad0' }]
  ]) {
    const f = fixture(); f.app.S.fav = []; f.app.play('b', true);
    const event = f.key(key, code, options);
    assert.deepEqual(f.app.S.fav, ['b'], `${key}/${code}/${options.code || ''}`);
    assert.equal(f.storage.get('mkt.fav'), '["b"]');
    assert.match(f.nodes.toast.textContent, /Ajouté aux favoris/);
    assert.ok(event.prevented && event.stopped, 'la touche est consommée');
  }
});

test('Une répétition de 0 est consommée sans retirer le favori ; un nouvel appui le retire', () => {
  const f = fixture(); f.app.S.fav = []; f.app.play('b', true);
  f.key('0');
  const repeated = f.key('0', 0, { repeat: true });
  assert.ok(repeated.prevented && repeated.stopped);
  assert.deepEqual(f.app.S.fav, ['b']); assert.equal(f.storage.get('mkt.fav'), '["b"]');
  assert.match(f.nodes.toast.textContent, /Ajouté aux favoris/);
  f.key('0');
  assert.deepEqual(f.app.S.fav, []); assert.equal(f.storage.get('mkt.fav'), '[]');
  assert.match(f.nodes.toast.textContent, /Retiré des favoris/);
});

test('Le toggle 0 laisse chaîne, file, vidéo, plein écran et focus inchangés', () => {
  const f = fixture(); f.app.S.fav = []; f.doc.fullscreenElement = f.doc.documentElement;
  f.app.play('b', true); const cur = f.app.S.cur, queue = f.queue(), focus = f.doc.activeElement;
  const plays = f.video.playCount, loads = f.video.loadCount;
  f.key('0');
  assert.equal(f.app.S.cur, cur); assert.deepEqual(f.queue(), queue);
  assert.equal(f.video.playCount, plays); assert.equal(f.video.loadCount, loads);
  assert.equal(f.doc.fullscreenElement, f.doc.documentElement); assert.equal(f.exits(), 0);
  assert.equal(f.doc.activeElement, focus);
});

test('0 ne touche pas aux favoris et reste disponible hors lecture, dans un menu, un champ ou avec modificateur', () => {
  const idle = fixture(); idle.app.S.fav = [];
  const idleEvent = idle.key('0');
  assert.deepEqual(idle.app.S.fav, []); assert.equal(idleEvent.prevented, false); assert.equal(idleEvent.stopped, false);

  const menuCase = fixture(); menuCase.app.S.fav = []; menuCase.app.play('b', true);
  const menu = menuCase.element('overlay', 'DIV', { role: 'dialog' }); menu.children = menuCase.doc.nav; menuCase.doc.menus = [menu];
  menuCase.doc.activeElement = menu.children[0];
  const menuEvent = menuCase.key('0');
  assert.deepEqual(menuCase.app.S.fav, []); assert.equal(menuCase.doc.activeElement, menu.children[0]);
  assert.equal(menuEvent.prevented, false); assert.equal(menuEvent.stopped, false);

  for (const tag of ['INPUT', 'TEXTAREA', 'SELECT']) {
    const f = fixture(); f.app.S.fav = []; f.app.play('b', true); f.doc.activeElement = f.element('field', tag);
    const event = f.key('0');
    assert.deepEqual(f.app.S.fav, [], tag); assert.equal(event.prevented, false, tag); assert.equal(event.stopped, false, tag);
  }
  for (const mod of ['ctrlKey', 'altKey', 'metaKey']) {
    const f = fixture(); f.app.S.fav = []; f.app.play('b', true);
    const event = f.key('0', 0, { [mod]: true });
    assert.deepEqual(f.app.S.fav, [], mod); assert.equal(event.prevented, false, mod); assert.equal(event.stopped, false, mod);
  }
});

test('2 rappelle la chaîne précédente avec tous les alias et permet le va-et-vient A↔B', () => {
  for (const [key, code, options] of [
    ['2', 0, {}], ['', 50, {}], ['', 98, {}], ['', 0, { code: 'Digit2' }], ['', 0, { code: 'Numpad2' }]
  ]) {
    const f = fixture(); f.app.play('a', true); f.app.play('b');
    const event = f.key(key, code, options);
    assert.equal(f.app.S.cur.id, 'a', `${key}/${code}/${options.code || ''}`);
    assert.ok(event.prevented && event.stopped);
    f.key('2'); assert.equal(f.app.S.cur.id, 'b');
  }
});

test('Rejouer la même chaîne ne change pas l’historique ; sans précédente et en répétition, rien ne redémarre', () => {
  const same = fixture(); same.app.play('a', true); same.app.play('a');
  assert.equal(same.app.S.previousChannel, null); assert.equal(same.app.S.lastChannel.id, 'a');

  const none = fixture(); none.app.play('a', true); const plays = none.video.playCount;
  const event = none.key('2');
  assert.equal(none.app.S.cur.id, 'a'); assert.equal(none.video.playCount, plays);
  assert.equal(none.nodes.toast.textContent, 'Aucune chaîne précédente'); assert.ok(event.prevented && event.stopped);

  const f = fixture(); f.app.play('a', true); f.app.play('b'); const before = f.video.playCount;
  const repeated = f.key('2', 0, { repeat: true });
  assert.ok(repeated.prevented && repeated.stopped); assert.equal(f.app.S.cur.id, 'b');
  assert.equal(f.video.playCount, before);
});

test('Le rappel conserve la file et ajoute en fin une précédente absente de la file', () => {
  const f = fixture(); f.app.play('b', true); f.app.play('a');
  const queue = f.queue(), focus = f.doc.activeElement, plays = f.video.playCount;
  f.doc.fullscreenElement = f.doc.documentElement; f.key('2');
  assert.equal(f.app.S.cur.id, 'b'); assert.deepEqual(f.queue(), queue);
  assert.equal(f.video.playCount, plays + 1); assert.equal(f.doc.activeElement, focus);
  assert.equal(f.doc.fullscreenElement, f.doc.documentElement); assert.equal(f.exits(), 0);

  const outside = fixture({ urls: ['a.mp4', 'b.mp4', 'c.mp4'], order: ['a', 'b'] });
  outside.app.play('c', true); outside.app.play('a', true); outside.key('2');
  assert.equal(outside.app.S.cur.id, 'c'); assert.deepEqual(outside.queue(), ['a', 'b', 'c']);
});

test('2 est inactif hors lecture, dans un menu ou champ, et avec modificateur', () => {
  const idle = fixture(); const idleEvent = idle.key('2');
  assert.equal(idle.app.S.cur, null); assert.equal(idleEvent.prevented, false); assert.equal(idleEvent.stopped, false);

  const menuCase = fixture(); menuCase.app.play('a', true); menuCase.app.play('b');
  const menu = menuCase.element('overlay', 'DIV', { role: 'dialog' }); menu.children = menuCase.doc.nav; menuCase.doc.menus = [menu];
  menuCase.doc.activeElement = menu.children[0]; const menuEvent = menuCase.key('2');
  assert.equal(menuCase.app.S.cur.id, 'b'); assert.equal(menuEvent.prevented, false);
  for (const tag of ['INPUT', 'TEXTAREA', 'SELECT']) {
    const f = fixture(); f.app.play('a', true); f.app.play('b'); f.doc.activeElement = f.element('field', tag);
    const event = f.key('2'); assert.equal(f.app.S.cur.id, 'b', tag); assert.equal(event.prevented, false, tag);
  }
  for (const mod of ['ctrlKey', 'altKey', 'metaKey']) {
    const f = fixture(); f.app.play('a', true); f.app.play('b');
    const event = f.key('2', 0, { [mod]: true }); assert.equal(f.app.S.cur.id, 'b', mod); assert.equal(event.prevented, false, mod);
  }
});

test('Une référence masquée ou remplacée n’est pas réinterprétée comme une autre chaîne', () => {
  const hidden = fixture(); hidden.app.play('a', true); hidden.app.play('b');
  hidden.app.hideChannel(hidden.app.S.previousChannel);
  const plays = hidden.video.playCount; hidden.key('2');
  assert.equal(hidden.app.S.cur.id, 'b'); assert.equal(hidden.video.playCount, plays);
  assert.equal(hidden.nodes.toast.textContent, 'Aucune chaîne précédente');

  const replaced = fixture(); replaced.app.play('a', true); replaced.app.play('b');
  replaced.app.S.channels = replaced.app.S.channels.map(c => c.id === 'a' ? { ...c, name: 'Nouvelle A', url: 'new.mp4' } : c);
  const replacedPlays = replaced.video.playCount; replaced.key('2');
  assert.equal(replaced.app.S.cur.id, 'b'); assert.equal(replaced.video.playCount, replacedPlays);
});

test('L’étoile dédiée expose le bon état initial, au play, au zap, au toggle 0 et dans l’OSD', () => {
  const f = fixture();
  assert.equal(f.nodes.plfav.textContent, '☆'); assert.equal(f.nodes.plfav.className, 'pl-fav');
  assert.equal(f.nodes.plfav.getAttribute('aria-label'), 'Pas dans les favoris');
  f.app.play('b', true);
  assert.equal(f.nodes.plname.textContent, 'Chaîne B'); assert.equal(f.nodes.plfav.textContent, '☆');
  f.key('0');
  assert.equal(f.nodes.plfav.textContent, '★'); assert.equal(f.nodes.plfav.className, 'pl-fav on');
  assert.equal(f.nodes.plfav.getAttribute('aria-label'), 'Dans les favoris');
  assert.equal(f.nodes.plname.textContent, 'Chaîne B');
  f.key('ArrowDown'); assert.equal(f.app.S.cur.id, 'a'); assert.equal(f.nodes.plfav.textContent, '☆');
  assert.equal(f.nodes.plfav.className, 'pl-fav'); assert.equal(f.nodes.plfav.getAttribute('aria-label'), 'Pas dans les favoris');
  assert.equal(f.nodes.plname.textContent, 'Chaîne A');
  f.key('0'); assert.equal(f.nodes.plfav.textContent, '★'); assert.equal(f.nodes.plfav.className, 'pl-fav on');
  f.advance(4500); assert.equal(f.nodes.plinfo.className, 'pl-info hide');
  f.key('0'); assert.equal(f.nodes.plfav.textContent, '☆'); assert.equal(f.nodes.plinfo.className, 'pl-info');
});

test('Le retour simple garde les deux dernières chaînes, mais une nouvelle playlist remet l’historique à zéro', async () => {
  const f = fixture(); f.app.play('a', true); f.app.play('b'); f.app.closePlayer();
  f.app.play('a', true); f.key('2'); assert.equal(f.app.S.cur.id, 'b');
  f.app.S.cfg = { m3u: 'https://test.local/new.m3u', xml: '', proxy: '' };
  f.context.fetch = () => Promise.resolve({ ok: true, text: () => Promise.resolve('#EXTM3U\n#EXTINF:-1 tvg-name="Nouvelle A",Nouvelle A\nhttps://test.local/a.mp4\n#EXTINF:-1 tvg-name="Nouvelle B",Nouvelle B\nhttps://test.local/b.mp4\n') });
  await f.app.loadPlaylist();
  assert.equal(f.app.S.cur, null); assert.equal(f.app.S.lastChannel, null); assert.equal(f.app.S.previousChannel, null);
  f.app.play('c1', true); const plays = f.video.playCount; f.key('2');
  assert.equal(f.app.S.cur.name, 'Nouvelle A'); assert.equal(f.video.playCount, plays);
  assert.equal(f.nodes.toast.textContent, 'Aucune chaîne précédente');
});

test('Tizen enregistre les touches 0, 1 et 2 sans perdre les couleurs et tolère une API absente ou refusée', () => {
  const registration = script.match(/if\(window\.tizen&&window\.tizen\.tvinputdevice\)\{\n[\s\S]*?\n\}/);
  assert.ok(registration);
  const keys = [];
  vm.runInNewContext(registration[0], { window: { tizen: { tvinputdevice: { registerKey: key => keys.push(key) } } } });
  assert.deepEqual(keys, ['ColorF0Red', 'ColorF1Green', 'ColorF2Yellow', 'ColorF3Blue', 'ChannelUp', 'ChannelDown', '0', '1', '2']);
  assert.doesNotThrow(() => vm.runInNewContext(registration[0], { window: {} }));
  assert.doesNotThrow(() => vm.runInNewContext(registration[0], { window: { tizen: { tvinputdevice: { registerKey: () => { throw new Error('Privilege unavailable'); } } } } }));
});

// Guide du lecteur : le rendu reste celui du vrai script. Les enfants DOM sont
// des doubles explicites du contrat data-pg, jamais un parseur du innerHTML.
const idsOf = list => Array.from(list, c => c.id);
function playbackSnapshot(f) {
  const s = f.app.S;
  return { cur: s.cur, last: s.lastChannel, previous: s.previousChannel,
    queue: f.queue(), index: s.zapIndex, source: s.zapSource, tok: s.tok,
    state: s.playbackState, streamTimer: s.streamTimer, src: f.video.src,
    plays: f.video.playCount, pauses: f.video.pauseCount, loads: f.video.loadCount,
    hls: s.hls, dash: s.dash, mediaCount: f.media.length,
    destroyed: f.media.map(m => m.destroyed), dashResets: f.media.map(m => m.resetCount),
    fullscreen: f.doc.fullscreenElement, exits: f.exits(), playerHidden: f.nodes.pl.hidden };
}
function assertSamePlayback(f, before, message) {
  assert.deepEqual(playbackSnapshot(f), before, message);
}
function guideMarkup(f) {
  return ['plguide', 'plguidebody', 'pglist', 'pgfilters', 'pgcount'].map(id =>
    f.nodes[id] ? f.nodes[id].innerHTML + ' ' + f.nodes[id].textContent : '').join('\n');
}
function configureGroups(f) {
  f.app.S.channels[0].group = 'Actualités';
  f.app.S.channels[1].group = 'Sport';
  f.app.S.channels[2].group = 'Actualités';
}
function filterGuide(f, filter, group = '') {
  f.click(f.guideButton('filter', '', { 'data-filter': filter, 'data-group': group }));
}

test('Le guide lecteur est un dialogue unique masqué, avec un corps dynamique et un état initial neutre', () => {
  for (const id of ['plguide', 'plguidebody']) {
    assert.equal((html.match(new RegExp('id="' + id + '"', 'g')) || []).length, 1, id);
  }
  const opening = html.match(/<[^>]+\bid="plguide"[^>]*>/);
  assert.ok(opening, 'overlay présent dans le vrai HTML');
  assert.match(opening[0], /\brole="dialog"/);
  assert.match(opening[0], /\bdata-player-menu(?:[\s=>])/);
  assert.match(opening[0], /\baria-hidden="true"/);
  assert.match(opening[0], /\bhidden(?:[\s=>])/);
  const f = fixture();
  assert.equal(f.app.S.guideOpen, false); assert.equal(f.app.S.guideFilter, 'all');
  assert.equal(f.app.S.guideGroup, ''); assert.equal(f.app.S.guideSort, false);
  assert.deepEqual(JSON.parse(JSON.stringify(f.app.S.channelOrder)), {});
});

test('1, Digit1, Numpad1 et les codes 49/97 ouvrent puis ferment le guide en consommant la touche', () => {
  for (const [key, code, options] of [
    ['1', 0, {}], ['', 49, {}], ['Unidentified', 49, {}], ['', 97, {}], ['Unidentified', 97, {}],
    ['', 0, { code: 'Digit1' }], ['', 0, { code: 'Numpad1' }]
  ]) {
    const f = fixture(); f.app.play('b', true); const before = playbackSnapshot(f);
    const opened = f.key(key, code, options);
    assert.equal(f.app.S.guideOpen, true, `${key}/${code}/${options.code || ''}`);
    assert.equal(f.nodes.plguide.hidden, false); assert.equal(f.nodes.plguide.getAttribute('aria-hidden'), 'false');
    assert.ok(opened.prevented && opened.stopped); assertSamePlayback(f, before);
    const closed = f.key(key, code, options);
    assert.equal(f.app.S.guideOpen, false); assert.equal(f.nodes.plguide.hidden, true);
    assert.equal(f.nodes.plguide.getAttribute('aria-hidden'), 'true');
    assert.ok(closed.prevented && closed.stopped); assertSamePlayback(f, before);
    assert.equal(f.doc.activeElement, f.nodes.pl);
  }
});

test('Les répétitions de 1 sont consommées sans ouvrir ni refermer le guide', () => {
  const f = fixture(); f.app.play('b', true); const before = playbackSnapshot(f);
  const closedRepeat = f.key('1', 0, { repeat: true });
  assert.equal(f.app.S.guideOpen, false); assert.ok(closedRepeat.prevented && closedRepeat.stopped);
  f.key('1'); const focus = f.doc.activeElement;
  for (const options of [{ repeat: true }, { repeat: true, code: 'Digit1' }, { repeat: true, code: 'Numpad1' }]) {
    const event = f.key('1', 0, options);
    assert.equal(f.app.S.guideOpen, true); assert.equal(f.doc.activeElement, focus);
    assert.ok(event.prevented && event.stopped);
  }
  assertSamePlayback(f, before); f.key('1'); assert.equal(f.app.S.guideOpen, false);
});

test('1 reste inactif hors lecture, dans les champs, avec modificateur et dans un menu tiers', () => {
  const idle = fixture(); const event = idle.key('1');
  assert.equal(idle.app.S.guideOpen, false); assert.equal(idle.app.S.cur, null);
  assert.equal(event.prevented, false); assert.equal(event.stopped, false);
  for (const tag of ['INPUT', 'TEXTAREA', 'SELECT']) {
    const f = fixture(); f.app.play('b', true); f.doc.activeElement = f.element('field', tag);
    const before = playbackSnapshot(f), e = f.key('1');
    assert.equal(f.app.S.guideOpen, false, tag); assert.equal(e.prevented, false, tag); assert.equal(e.stopped, false, tag);
    assertSamePlayback(f, before);
  }
  for (const mod of ['ctrlKey', 'altKey', 'metaKey']) {
    const f = fixture(); f.app.play('b', true); const before = playbackSnapshot(f);
    const e = f.key('1', 0, { [mod]: true });
    assert.equal(f.app.S.guideOpen, false, mod); assert.equal(e.prevented, false, mod); assert.equal(e.stopped, false, mod);
    assertSamePlayback(f, before);
  }
  for (const attrs of [{ role: 'dialog' }, { role: 'menu' }, { 'data-player-menu': '' }]) {
    const f = fixture(); f.app.play('b', true);
    const menu = f.element('third-party-menu', 'DIV', attrs); menu.appendChild(f.doc.nav[0]); f.doc.menus = [menu];
    f.doc.activeElement = menu.children[0]; const before = playbackSnapshot(f), e = f.key('1');
    assert.equal(f.app.S.guideOpen, false); assert.equal(f.doc.activeElement, menu.children[0]);
    assert.equal(e.prevented, false); assert.equal(e.stopped, false); assertSamePlayback(f, before);
    menu.hidden = true; f.doc.activeElement = f.nodes.pl; f.key('1'); assert.equal(f.app.S.guideOpen, true);
  }
});

test('Le guide se ferme avant le lecteur pour Vert, Retour et 1, sans arrêter ni recharger le flux', () => {
  for (const [key, code] of [
    ['ColorF1Green', 0], ['Green', 0], ['', 404], ['Escape', 0], ['GoBack', 0], ['BrowserBack', 0],
    ['', 27], ['', 461], ['', 10009], ['', 8], ['1', 0]
  ]) {
    const f = fixture({ urls: ['a.m3u8', 'b.m3u8', 'c.m3u8'] });
    f.doc.fullscreenElement = f.doc.documentElement; f.app.play('b', true);
    f.media[0].emit('manifest'); f.video.onplaying(); f.app.openPlayerGuide();
    const before = playbackSnapshot(f), e = f.key(key, code);
    assert.ok(e.prevented && e.stopped, `${key}/${code}`);
    assert.equal(f.app.S.guideOpen, false, `${key}/${code}`); assertSamePlayback(f, before, `${key}/${code}`);
    assert.equal(f.doc.activeElement, f.nodes.pl);
    f.key('Green'); assert.equal(f.nodes.pl.hidden, true); assert.equal(f.app.S.cur, null);
    assert.equal(f.media[0].destroyed, true); assert.equal(f.exits(), 0);
    assert.equal(f.doc.fullscreenElement, f.doc.documentElement);
  }
});

test('closePlayerGuide(false) et la fermeture du lecteur ne restaurent pas un focus intermédiaire', () => {
  const f = fixture(); const homeFocus = f.doc.activeElement;
  f.app.play('b', true); f.app.openPlayerGuide();
  const guideFocus = f.doc.activeElement, focusCount = f.nodes.pl.focusCount, before = playbackSnapshot(f);
  f.app.closePlayerGuide(false);
  assert.equal(f.app.S.guideOpen, false); assert.equal(f.nodes.plguide.hidden, true);
  assert.equal(f.nodes.pl.focusCount, focusCount); assert.equal(f.doc.activeElement, guideFocus);
  assertSamePlayback(f, before);
  f.doc.activeElement = f.nodes.pl; f.app.openPlayerGuide(); const count = f.nodes.pl.focusCount;
  f.app.closePlayer();
  assert.equal(f.app.S.guideOpen, false); assert.equal(f.nodes.plguide.hidden, true);
  assert.equal(f.nodes.pl.focusCount, count); assert.equal(f.doc.activeElement, homeFocus);
});

test('Le guide visible bloque 0, 2, jaune et bleu sans modifier favoris, historique, file ou stream', () => {
  const f = fixture(); f.app.S.fav = []; f.app.play('a', true); f.app.play('b'); f.app.openPlayerGuide();
  const before = playbackSnapshot(f), focus = f.doc.activeElement;
  for (const [key, code, options] of [
    ['0', 0, {}], ['', 48, {}], ['', 96, {}], ['', 0, { code: 'Digit0' }], ['', 0, { code: 'Numpad0' }],
    ['2', 0, {}], ['', 50, {}], ['', 98, {}], ['', 0, { code: 'Digit2' }], ['', 0, { code: 'Numpad2' }],
    ['Yellow', 0, {}], ['ColorF2Yellow', 0, {}], ['', 405, {}], ['Blue', 0, {}], ['ColorF3Blue', 0, {}], ['', 406, {}]
  ]) {
    f.key(key, code, options); assertSamePlayback(f, before, `${key}/${code}/${options.code || ''}`);
    assert.deepEqual(f.app.S.fav, []); assert.equal(f.doc.activeElement, focus); assert.equal(f.app.S.guideOpen, true);
  }
  assert.equal(f.storage.has('mkt.fav'), false);
});

test('Le focus entre dans le guide sur la chaîne active, se déplace dans le dialogue et revient au lecteur', () => {
  const f = fixture(); f.app.play('b', true); f.app.openPlayerGuide();
  assert.ok(f.nodes.plguide.contains(f.doc.activeElement));
  assert.equal(f.doc.activeElement.getAttribute('data-pg'), 'play');
  assert.equal(f.doc.activeElement.getAttribute('data-id'), 'b');
  const before = playbackSnapshot(f), focused = f.doc.activeElement;
  const event = f.key('ArrowDown');
  assert.ok(event.prevented && event.stopped); assert.notEqual(f.doc.activeElement, focused);
  assert.ok(f.nodes.plguide.contains(f.doc.activeElement)); assertSamePlayback(f, before);
  f.app.closePlayerGuide(); assert.equal(f.doc.activeElement, f.nodes.pl);
});

test('Un rerendu restaure le couple action/chaîne et non un ancien nœud détaché', () => {
  const f = fixture(); f.app.play('b', true); f.app.openPlayerGuide();
  const before = playbackSnapshot(f);
  f.app.renderPlayerGuide('fav', 'a');
  assert.equal(f.doc.activeElement.getAttribute('data-pg'), 'fav'); assert.equal(f.doc.activeElement.getAttribute('data-id'), 'a');
  const oldFocus = f.doc.activeElement;
  f.app.renderPlayerGuide('fav', 'a');
  assert.notEqual(f.doc.activeElement, oldFocus); assert.ok(f.nodes.plguide.contains(f.doc.activeElement));
  assert.equal(f.doc.activeElement.getAttribute('data-pg'), 'fav'); assert.equal(f.doc.activeElement.getAttribute('data-id'), 'a');
  assertSamePlayback(f, before);
});

test('Les clics délégués Fermer, Favoris et Groupe gardent le stream et rendent les bons filtres', () => {
  const f = fixture(); configureGroups(f); f.app.S.fav = ['c', 'a']; f.app.play('b', true); f.app.openPlayerGuide();
  const before = playbackSnapshot(f);
  filterGuide(f, 'fav'); assert.equal(f.app.S.guideFilter, 'fav'); assert.deepEqual(idsOf(f.app.guideChannels()), ['a', 'c']);
  filterGuide(f, 'group', 'Sport'); assert.equal(f.app.S.guideFilter, 'group'); assert.equal(f.app.S.guideGroup, 'Sport');
  assert.deepEqual(idsOf(f.app.guideChannels()), ['b']);
  filterGuide(f, 'all'); assert.equal(f.app.S.guideFilter, 'all'); assert.deepEqual(idsOf(f.app.guideChannels()), ['a', 'b', 'c']);
  assertSamePlayback(f, before);
  const button = f.guideButton('close'); const icon = f.element('close-icon', 'SPAN'); button.appendChild(icon);
  f.click(icon); assert.equal(f.app.S.guideOpen, false); assert.equal(f.doc.activeElement, f.nodes.pl); assertSamePlayback(f, before);
});

test('guideChannels renvoie toute la source ou tous les favoris/groupes, sans limite de 60 chaînes', () => {
  const f = fixture();
  f.app.S.channels = Array.from({ length: 131 }, (_, i) => ({ id: 'long-' + i, num: i + 1, name: 'Chaîne longue ' + i,
    group: i % 2 ? 'Sport' : 'Actualités', tvg: 'long-tvg-' + i, url: 'https://test.local/' + i + '.mp4' }));
  f.app.S.fav = f.app.S.channels.map(c => c.id);
  const original = f.app.S.channels.slice();
  f.app.S.guideFilter = 'all'; assert.equal(f.app.guideChannels().length, 131);
  f.app.S.guideFilter = 'fav'; assert.equal(f.app.guideChannels().length, 131);
  f.app.S.guideFilter = 'group'; f.app.S.guideGroup = 'Actualités'; assert.equal(f.app.guideChannels().length, 66);
  assert.deepEqual(idsOf(f.app.guideChannels()), original.filter(c => c.group === 'Actualités').map(c => c.id));
  assert.deepEqual(f.app.S.channels, original, 'la source ne doit pas être mutée');
  f.app.S.guideGroup = 'Absent'; assert.deepEqual(idsOf(f.app.guideChannels()), []);
  f.app.S.guideFilter = 'fav'; f.app.S.fav = ['absent']; assert.deepEqual(idsOf(f.app.guideChannels()), []);
});

test('Cliquer Regarder reconstruit la file depuis le filtre, ferme le guide et sélectionne son index', () => {
  for (const [filter, group, expected, target] of [
    ['all', '', ['a', 'b', 'c'], 'c'], ['fav', '', ['a', 'c'], 'c'], ['group', 'Actualités', ['a', 'c'], 'a']
  ]) {
    const f = fixture(); configureGroups(f); f.app.S.fav = ['c', 'a'];
    f.doc.fullscreenElement = f.doc.documentElement; f.app.play('b', true); f.app.openPlayerGuide(); filterGuide(f, filter, group);
    const plays = f.video.playCount, loads = f.video.loadCount;
    const button = f.guideButton('play', target); const title = f.element('title', 'SPAN'); button.appendChild(title); f.click(title);
    assert.equal(f.app.S.cur.id, target, filter); assert.deepEqual(f.queue(), expected, filter);
    assert.equal(f.app.S.zapIndex, expected.indexOf(target)); assert.equal(f.app.S.guideOpen, false);
    assert.equal(f.nodes.plguide.hidden, true); assert.equal(f.doc.activeElement, f.nodes.pl);
    assert.equal(f.video.playCount, plays + 1); assert.equal(f.video.loadCount, loads + 1);
    assert.equal(f.doc.fullscreenElement, f.doc.documentElement); assert.equal(f.exits(), 0);
    f.key('ArrowDown'); assert.equal(f.app.S.cur.id, expected[(expected.indexOf(target) + 1) % expected.length]);
  }
});

test('Regarder la chaîne déjà active change la file filtrée mais ne reconnecte pas le flux', () => {
  const f = fixture({ urls: ['a.m3u8', 'b.m3u8', 'c.m3u8'] }); configureGroups(f);
  f.app.S.fav = ['a', 'b']; f.app.play('b', true); f.media[0].emit('manifest'); f.video.onplaying();
  f.app.openPlayerGuide(); filterGuide(f, 'fav');
  const before = playbackSnapshot(f); f.click(f.guideButton('play', 'b'));
  assert.deepEqual(f.queue(), ['a', 'b']); assert.equal(f.app.S.zapIndex, 1); assert.equal(f.app.S.guideOpen, false);
  const after = playbackSnapshot(f);
  for (const key of Object.keys(before).filter(k => !['queue', 'index', 'source'].includes(k))) assert.deepEqual(after[key], before[key], key);
  assert.equal(f.doc.activeElement, f.nodes.pl); assert.equal(f.media[0].destroyed, false);
});

test('Favori dans le guide cible une autre chaîne et persiste sans toucher à la lecture ni à la file', () => {
  const f = fixture(); f.app.S.fav = []; f.app.play('b', true); f.app.openPlayerGuide();
  const before = playbackSnapshot(f);
  f.click(f.guideButton('fav', 'a'));
  assert.deepEqual(f.app.S.fav, ['a']); assert.equal(f.storage.get('mkt.fav'), '["a"]');
  assert.equal(f.nodes.plfav.textContent, '☆'); assert.equal(f.app.S.guideOpen, true); assertSamePlayback(f, before);
  filterGuide(f, 'fav'); assert.deepEqual(idsOf(f.app.guideChannels()), ['a']);
  f.click(f.guideButton('fav', 'a'));
  assert.deepEqual(f.app.S.fav, []); assert.equal(f.storage.get('mkt.fav'), '[]'); assert.deepEqual(idsOf(f.app.guideChannels()), []);
  assertSamePlayback(f, before);
});

test('Tri, déplacement et réinitialisation sont disponibles par clic sans effet sur le stream', () => {
  const f = fixture(); f.app.play('b', true); f.app.openPlayerGuide(); const before = playbackSnapshot(f);
  f.click(f.guideButton('sort')); assert.equal(f.app.S.guideSort, true);
  f.click(f.guideButton('up', 'b')); assert.deepEqual(idsOf(f.app.guideChannels()), ['b', 'a', 'c']);
  f.click(f.guideButton('down', 'b')); assert.deepEqual(idsOf(f.app.guideChannels()), ['a', 'b', 'c']);
  f.click(f.guideButton('up', 'c')); assert.deepEqual(idsOf(f.app.guideChannels()), ['a', 'c', 'b']);
  assert.ok(f.storage.has('mkt.order')); assertSamePlayback(f, before);
  f.click(f.guideButton('reset')); assert.deepEqual(idsOf(f.app.guideChannels()), ['a', 'b', 'c']);
  assertSamePlayback(f, before);
  f.click(f.guideButton('sort')); assert.equal(f.app.S.guideSort, false);
});

test('Les bornes de tri ne bouclent pas, et un ID absent ne déplace rien', () => {
  const f = fixture(); f.app.play('b', true); f.app.openPlayerGuide(); f.app.S.guideSort = true;
  const before = playbackSnapshot(f), original = idsOf(f.app.guideChannels());
  for (const [id, direction] of [['a', -1], ['c', 1], ['inconnu', -1], ['inconnu', 1]]) {
    f.app.moveGuideChannel(id, direction); assert.deepEqual(idsOf(f.app.guideChannels()), original, `${id}/${direction}`);
    assertSamePlayback(f, before);
  }
  f.app.S.guideFilter = 'group'; f.app.S.guideGroup = 'Absent';
  assert.doesNotThrow(() => f.app.moveGuideChannel('a', 1)); assert.deepEqual(idsOf(f.app.guideChannels()), []);
});

test('Le déplacement échange les voisins du filtre en conservant les positions des autres chaînes globales', () => {
  const f = fixture({ urls: ['a.mp4', 'b.mp4', 'c.mp4', 'd.mp4', 'e.mp4'], order: ['a', 'b', 'c', 'd', 'e'] });
  f.app.S.channels.forEach((c, i) => { c.group = i % 2 ? 'Sport' : 'Actualités'; });
  f.app.play('b', true); f.app.openPlayerGuide(); f.app.S.guideSort = true;
  const before = playbackSnapshot(f), source = f.app.S.channels.slice();
  filterGuide(f, 'group', 'Actualités'); f.app.moveGuideChannel('a', 1);
  assert.deepEqual(idsOf(f.app.guideChannels()), ['c', 'a', 'e']);
  filterGuide(f, 'all'); assert.deepEqual(idsOf(f.app.guideChannels()), ['c', 'b', 'a', 'd', 'e']);
  f.app.S.fav = ['a', 'e']; filterGuide(f, 'fav'); f.app.moveGuideChannel('e', -1);
  assert.deepEqual(idsOf(f.app.guideChannels()), ['e', 'a']);
  filterGuide(f, 'all'); assert.deepEqual(idsOf(f.app.guideChannels()), ['c', 'b', 'e', 'd', 'a']);
  assert.deepEqual(f.app.S.channels, source, 'les objets et l’ordre source restent intacts');
  assertSamePlayback(f, before);
});

test('Cliquer Regarder suit aussi l’ordre personnalisé du filtre', () => {
  const f = fixture(); configureGroups(f); f.app.S.fav = ['a', 'c'];
  f.app.play('b', true); f.app.openPlayerGuide(); f.app.S.guideSort = true; filterGuide(f, 'fav');
  f.app.moveGuideChannel('c', -1); assert.deepEqual(idsOf(f.app.guideChannels()), ['c', 'a']);
  f.click(f.guideButton('play', 'a')); assert.deepEqual(f.queue(), ['c', 'a']); assert.equal(f.app.S.zapIndex, 1);
});

test('orderedChannels renvoie une copie stable et l’ordre persiste lors d’une nouvelle instance', () => {
  const f = fixture(); const source = f.app.S.channels, original = source.slice();
  const initial = f.app.orderedChannels(source);
  assert.notEqual(initial, source); assert.deepEqual(idsOf(initial), ['a', 'b', 'c']); assert.deepEqual(source, original);
  f.app.play('b', true); f.app.openPlayerGuide(); f.app.S.guideSort = true; f.app.moveGuideChannel('c', -1);
  const serialized = f.storage.get('mkt.order'); assert.ok(serialized); assert.doesNotThrow(() => JSON.parse(serialized));
  const fresh = fixture({ stored: { 'mkt.order': serialized } });
  assert.deepEqual(JSON.parse(JSON.stringify(fresh.app.S.channelOrder)), JSON.parse(serialized));
  assert.deepEqual(idsOf(fresh.app.orderedChannels(fresh.app.S.channels)), ['a', 'c', 'b']);
  assert.deepEqual(idsOf(fresh.app.S.channels), ['a', 'b', 'c']);
  fresh.app.S.channels.push({ id: 'd', num: 104, name: 'Chaîne D', group: 'TV', tvg: 'test3', url: 'd.mp4' });
  assert.deepEqual(idsOf(fresh.app.orderedChannels(fresh.app.S.channels)), ['a', 'c', 'b', 'd']);
});

test('L’ordre et sa réinitialisation sont cloisonnés par source de playlist', () => {
  const f = fixture(); f.app.S.demo = false; const cfg = { ...f.app.S.cfg }; f.app.S.cfg = { ...cfg, m3u: 'https://test.local/source-A.m3u' };
  f.app.play('b', true); f.app.openPlayerGuide(); f.app.S.guideSort = true; f.app.moveGuideChannel('c', -1);
  assert.deepEqual(idsOf(f.app.orderedChannels(f.app.S.channels)), ['a', 'c', 'b']);
  const keyA = f.app.orderKey(f.app.S.channels[0]);
  f.app.S.cfg = { ...cfg, m3u: 'https://test.local/source-B.m3u' };
  assert.notEqual(f.app.orderKey(f.app.S.channels[0]), keyA);
  assert.deepEqual(idsOf(f.app.orderedChannels(f.app.S.channels)), ['a', 'b', 'c']);
  f.app.moveGuideChannel('b', -1); assert.deepEqual(idsOf(f.app.orderedChannels(f.app.S.channels)), ['b', 'a', 'c']);
  f.app.resetGuideOrder(); assert.deepEqual(idsOf(f.app.orderedChannels(f.app.S.channels)), ['a', 'b', 'c']);
  f.app.S.cfg = { ...cfg, m3u: 'https://test.local/source-A.m3u' };
  assert.deepEqual(idsOf(f.app.orderedChannels(f.app.S.channels)), ['a', 'c', 'b'], 'reset B préserve A');
  const fresh = fixture({ stored: { 'mkt.order': f.storage.get('mkt.order') } });
  fresh.app.S.demo = false;
  fresh.app.S.cfg = { ...cfg, m3u: 'https://test.local/source-A.m3u' };
  assert.deepEqual(idsOf(fresh.app.orderedChannels(fresh.app.S.channels)), ['a', 'c', 'b']);
});

test('Une identité tvg explicite survit au remplacement des IDs auto et conserve l’ordre', () => {
  const f = fixture(); f.app.S.demo = false; f.app.S.cfg.m3u = 'https://test.local/explicit.m3u';
  const m3u = entries => '#EXTM3U\n' + entries.map(([tvg, name, url]) =>
    '#EXTINF:-1 tvg-id="' + tvg + '",' + name + '\n' + url + '\n').join('');
  f.app.S.channels = f.app.parseM3u(m3u([['stable-A', 'Alpha', 'https://test.local/a.mp4'], ['stable-B', 'Bêta', 'https://test.local/b.mp4'], ['stable-C', 'Gamma', 'https://test.local/c.mp4']]));
  const keys = f.app.S.channels.map(c => f.app.orderKey(c));
  f.app.play('c2', true); f.app.openPlayerGuide(); f.app.S.guideSort = true; f.app.moveGuideChannel('c3', -1);
  f.app.S.channels = f.app.S.channels.map((c, i) => ({ ...c, id: 'replacement-' + (20 + i) }));
  assert.deepEqual(f.app.S.channels.map(c => f.app.orderKey(c)), keys);
  assert.deepEqual(idsOf(f.app.orderedChannels(f.app.S.channels)), ['replacement-20', 'replacement-22', 'replacement-21']);
  const a = f.app.S.channels[0];
  assert.equal(f.app.orderKey({ ...a, name: 'Alpha renommée' }), keys[0], 'tvg explicite est prioritaire sur le nom');
  assert.notEqual(f.app.orderKey({ ...a, url: 'https://test.local/new-a.mp4' }), keys[0], 'URL fait partie de la clé confirmée');
  const otherTvg = f.app.parseM3u(m3u([['autre-tvg', 'Alpha', a.url]]))[0];
  assert.notEqual(f.app.orderKey(otherTvg), keys[0]);
});

test('Sans tvg explicite, l’identité est nom+URL, jamais le tvg/ID automatique du parseur', () => {
  const f = fixture(); f.app.S.demo = false; f.app.S.cfg.m3u = 'https://test.local/no-tvg.m3u';
  const entry = (name, url) => '#EXTINF:-1,' + name + '\n' + url + '\n';
  const first = f.app.parseM3u('#EXTM3U\n' + entry('Alpha', 'https://test.local/a.mp4') + entry('Bêta', 'https://test.local/b.mp4'));
  const replaced = f.app.parseM3u('#EXTM3U\n' + entry('Nouvelle', 'https://test.local/new.mp4') + entry('Alpha', 'https://test.local/a.mp4') + entry('Bêta', 'https://test.local/b.mp4'));
  assert.notEqual(first[0].id, replaced[1].id); assert.notEqual(first[0].tvg, replaced[1].tvg);
  assert.equal(f.app.orderKey(first[0]), f.app.orderKey(replaced[1]));
  assert.equal(f.app.orderKey(first[1]), f.app.orderKey(replaced[2]));
  const renamed = f.app.parseM3u('#EXTM3U\n' + entry('Autre nom', 'https://test.local/a.mp4'))[0];
  assert.notEqual(f.app.orderKey(first[0]), f.app.orderKey(renamed));
  assert.notEqual(f.app.orderKey(first[0]), f.app.orderKey({ ...first[0], url: 'https://test.local/autre.mp4' }));
  f.app.S.channels = first; f.app.play(first[0].id, true); f.app.openPlayerGuide(); f.app.S.guideSort = true;
  f.app.moveGuideChannel(first[1].id, -1);
  f.app.S.channels = replaced.slice(1);
  assert.deepEqual(Array.from(f.app.orderedChannels(f.app.S.channels), c => c.name), ['Bêta', 'Alpha']);
});

test('Le rendu du guide affiche les programmes XMLTV présents, et garde les chaînes jouables sans XMLTV', () => {
  const f = fixture(); f.app.S.demo = false; f.app.S.cfg.xml = 'https://test.local/guide.xml';
  const now = Date.now();
  f.app.S.epg = { test0: [{ s: now - 600000, e: now + 600000, t: 'Journal XMLTV & local', d: 'Édition du jour' },
    { s: now + 600000, e: now + 1800000, t: 'Ensuite XMLTV', d: '' }] };
  f.app.play('b', true); f.app.openPlayerGuide(); const before = playbackSnapshot(f);
  const available = guideMarkup(f);
  assert.match(available, /Journal XMLTV &amp; local/); assert.match(available, /Ensuite XMLTV/);
  assert.match(available, /Programme (?:non disponible|indisponible)/i, 'une chaîne sans programme a un texte de repli');
  assert.match(available, /data-pg="play"[^>]*data-id="a"|data-id="a"[^>]*data-pg="play"/);
  f.app.S.epg = {}; f.app.S.cfg.xml = ''; f.app.renderPlayerGuide('play', 'b');
  const absent = guideMarkup(f);
  assert.doesNotMatch(absent, /Journal XMLTV|Ensuite XMLTV/);
  assert.match(absent, /Programme (?:non disponible|indisponible)/i);
  for (const id of ['a', 'b', 'c']) assert.match(absent, new RegExp('data-id="' + id + '"'));
  assertSamePlayback(f, before);
  f.click(f.guideButton('play', 'a')); assert.equal(f.app.S.cur.id, 'a'); assert.deepEqual(f.queue(), ['a', 'b', 'c']);
});


test('Le SELECT de catégorie natif filtre par change et conserve son focus au rerendu', () => {
  const f = fixture(); configureGroups(f); f.app.play('b', true); f.app.openPlayerGuide();
  const before = playbackSnapshot(f), firstSelect = f.nodes.pgcategory; firstSelect.focus();
  f.change(firstSelect, 'Actualités');
  assert.equal(f.app.S.guideFilter, 'group'); assert.equal(f.app.S.guideGroup, 'Actualités');
  assert.deepEqual(idsOf(f.app.guideChannels()), ['a', 'c']);
  assert.notEqual(f.nodes.pgcategory, firstSelect); assert.equal(f.doc.activeElement, f.nodes.pgcategory);
  assert.equal(f.nodes.pgcategory.value, 'Actualités'); assert.match(guideMarkup(f), /2 \/ 3 chaînes/);
  f.change(f.nodes.pgcategory, '');
  assert.equal(f.app.S.guideFilter, 'all'); assert.equal(f.app.S.guideGroup, '');
  assert.deepEqual(idsOf(f.app.guideChannels()), ['a', 'b', 'c']); assert.equal(f.doc.activeElement, f.nodes.pgcategory);
  assertSamePlayback(f, before);
});

test('Dans le SELECT ouvert, chiffres, flèches et OK restent natifs, mais Vert et Retour ferment le guide', () => {
  for (const [closeKey, closeCode] of [['Green', 0], ['', 404], ['Escape', 0], ['', 10009]]) {
    const f = fixture(); f.app.play('b', true); f.app.openPlayerGuide(); f.nodes.pgcategory.focus();
    const before = playbackSnapshot(f), focus = f.doc.activeElement;
    for (const [key, options] of [['1', {}], ['0', {}], ['2', {}], ['', { code: 'Digit1' }], ['ArrowUp', {}],
      ['ArrowDown', {}], ['ArrowLeft', {}], ['ArrowRight', {}], ['Enter', {}]]) {
      const event = f.key(key, 0, options);
      assert.equal(event.prevented, false, key); assert.equal(event.stopped, false, key);
      assert.equal(f.doc.activeElement, focus); assert.equal(f.app.S.guideOpen, true); assertSamePlayback(f, before);
    }
    const event = f.key(closeKey, closeCode);
    assert.ok(event.prevented && event.stopped); assert.equal(f.app.S.guideOpen, false); assertSamePlayback(f, before);
    assert.equal(f.doc.activeElement, f.nodes.pl);
  }
});

test('Les répétitions Vert/Retour ne ferment ni le guide ni le lecteur après la première fermeture', () => {
  for (const [key, code] of [['Green', 0], ['ColorF1Green', 0], ['', 404], ['Escape', 0], ['', 10009]]) {
    const f = fixture(); f.app.play('b', true); f.app.openPlayerGuide(); const before = playbackSnapshot(f);
    const repeatedOpen = f.key(key, code, { repeat: true });
    assert.ok(repeatedOpen.prevented && repeatedOpen.stopped); assert.equal(f.app.S.guideOpen, true); assertSamePlayback(f, before);
    f.key(key, code); assert.equal(f.app.S.guideOpen, false); assertSamePlayback(f, before);
    const repeatedClosed = f.key(key, code, { repeat: true });
    assert.ok(repeatedClosed.prevented && repeatedClosed.stopped); assertSamePlayback(f, before);
    f.key(key, code); assert.equal(f.nodes.pl.hidden, true); assert.equal(f.app.S.cur, null);
  }
});

test('OK sur un bouton du guide déclenche exactement un clic et ses répétitions ne rejouent pas l’action', () => {
  const f = fixture(); f.app.S.fav = []; f.app.play('b', true); f.app.openPlayerGuide();
  f.app.renderPlayerGuide('fav', 'a'); const before = playbackSnapshot(f);
  const event = f.key('Enter');
  assert.ok(event.prevented && event.stopped); assert.deepEqual(f.app.S.fav, ['a']);
  assert.equal(f.storage.get('mkt.fav'), '["a"]'); assertSamePlayback(f, before);
  const repeated = f.key('Enter', 0, { repeat: true });
  assert.ok(repeated.prevented && repeated.stopped); assert.deepEqual(f.app.S.fav, ['a']); assertSamePlayback(f, before);
  f.key('OK'); assert.deepEqual(f.app.S.fav, []); assertSamePlayback(f, before);
  f.app.renderPlayerGuide('play', 'c'); const plays = f.video.playCount;
  f.key('Enter'); assert.equal(f.app.S.cur.id, 'c'); assert.equal(f.video.playCount, plays + 1);
  assert.equal(f.app.S.guideOpen, false); assert.deepEqual(f.queue(), ['a', 'b', 'c']);
});

test('Les clics de pagination ne font défiler que pglist, selon sa hauteur et sans effet lecture/focus', () => {
  const f = fixture(); f.app.play('b', true); f.app.openPlayerGuide();
  const before = playbackSnapshot(f), focus = f.doc.activeElement, scrolls = f.scrolls();
  f.nodes.pglist.clientHeight = 500; f.nodes.pglist.scrollTop = 1000;
  f.click(f.guideButton('pagedown')); assert.equal(f.nodes.pglist.scrollTop, 1460);
  f.click(f.guideButton('pageup')); assert.equal(f.nodes.pglist.scrollTop, 1000);
  f.nodes.pglist.clientHeight = 90; f.click(f.guideButton('pagedown')); assert.equal(f.nodes.pglist.scrollTop, 1100);
  assert.equal(f.doc.activeElement, focus); assert.equal(f.scrolls(), scrolls); assertSamePlayback(f, before);
});

test('Tab et Maj+Tab restent dans le dialogue et excluent les boutons désactivés', () => {
  const f = fixture(); f.app.play('b', true); f.app.openPlayerGuide(); f.app.S.guideSort = true; f.app.renderPlayerGuide('play', 'b');
  const before = playbackSnapshot(f), controls = f.nodes.plguide.querySelectorAll('[data-f]').filter(c => !c.disabled && c.tabIndex !== -1);
  controls.at(-1).focus(); const next = f.key('Tab');
  assert.ok(next.prevented && next.stopped); assert.equal(f.doc.activeElement, controls[0]);
  const previous = f.key('Tab', 0, { shiftKey: true });
  assert.ok(previous.prevented && previous.stopped); assert.equal(f.doc.activeElement, controls.at(-1));
  for (let i = 0; i < controls.length + 2; i++) {
    f.key('Tab'); assert.ok(f.nodes.plguide.contains(f.doc.activeElement)); assert.equal(f.doc.activeElement.disabled, false);
  }
  assertSamePlayback(f, before);
});

test('À une borne après déplacement, le focus retombe sur Regarder de la même chaîne', () => {
  const f = fixture(); f.app.play('b', true); f.app.openPlayerGuide(); f.click(f.guideButton('sort'));
  const before = playbackSnapshot(f);
  f.click(f.guideButton('up', 'b'));
  assert.deepEqual(idsOf(f.app.guideChannels()), ['b', 'a', 'c']);
  assert.equal(f.doc.activeElement.getAttribute('data-pg'), 'play'); assert.equal(f.doc.activeElement.getAttribute('data-id'), 'b');
  f.click(f.guideButton('down', 'a'));
  assert.deepEqual(idsOf(f.app.guideChannels()), ['b', 'c', 'a']);
  assert.equal(f.doc.activeElement.getAttribute('data-pg'), 'play'); assert.equal(f.doc.activeElement.getAttribute('data-id'), 'a');
  assertSamePlayback(f, before);
});

test('Fermer retire les enfants dynamiques et désactive le tri, mais conserve le filtre choisi', () => {
  const f = fixture(); configureGroups(f); f.app.play('b', true); f.app.openPlayerGuide();
  filterGuide(f, 'group', 'Actualités'); f.click(f.guideButton('sort'));
  f.app.closePlayerGuide();
  assert.equal(f.app.S.guideSort, false); assert.equal(f.app.S.guideFilter, 'group'); assert.equal(f.app.S.guideGroup, 'Actualités');
  assert.equal(f.nodes.plguidebody.innerHTML, ''); assert.deepEqual(f.nodes.plguidebody.children, []);
  assert.equal(f.doc.querySelector('#pglist'), null); assert.equal(f.doc.querySelector('#pgcategory'), null);
  f.app.openPlayerGuide(); assert.deepEqual(idsOf(f.app.guideChannels()), ['a', 'c']); assert.equal(f.app.S.guideSort, false);
  assert.ok(f.nodes.pglist); assert.ok(f.nodes.plguide.contains(f.doc.activeElement));
});

test('Les clics Accueil derrière le guide ne changent pas chaîne, vue ou ordre de zapping', () => {
  const f = fixture(); f.app.play('b', true); f.app.openPlayerGuide();
  const before = playbackSnapshot(f), view = f.app.S.view;
  f.click(f.doc.rendered[0]); f.click(f.element('guide-tab', 'BUTTON', { 'data-go': 'guide' }));
  assertSamePlayback(f, before); assert.equal(f.app.S.view, view); assert.equal(f.app.S.guideOpen, true);
});

test('Le rafraîchissement XMLTV ne change que les textes, sans réinitialiser focus ni scroll', () => {
  const f = fixture(); f.app.play('b', true); f.app.openPlayerGuide();
  const focus = f.doc.activeElement, list = f.nodes.pglist; list.scrollTop = 123;
  const before = playbackSnapshot(f), now = Date.now();
  f.app.S.epg = { test1: [{ s: now - 300000, e: now + 300000, t: 'Nouveau direct', d: '' },
    { s: now + 300000, e: now + 600000, t: 'Suite actualisée', d: '' }] };
  f.app.updatePlayerGuide();
  const row = f.nodes.plguide.querySelector('[data-guide-row="b"]');
  assert.match(row.querySelector('.pg-now').textContent, /Nouveau direct/);
  assert.match(row.querySelector('.pg-next').textContent, /Suite actualisée/);
  assert.equal(f.nodes.pglist, list); assert.equal(list.scrollTop, 123); assert.equal(f.doc.activeElement, focus); assertSamePlayback(f, before);
  f.app.S.epg = {}; f.app.updatePlayerGuide();
  assert.equal(row.querySelector('.pg-now').textContent, 'Programme non disponible');
  assert.equal(row.querySelector('.pg-next').textContent, 'Ensuite : non disponible');
});

test('L’ordre ignore clés inconnues et doublons, et garde l’ordre source stable des chaînes nouvelles', () => {
  const f = fixture(); const [a, b, c] = f.app.S.channels;
  f.app.S.channelOrder[f.app.orderScope()] = [f.app.orderKey(c), 'identité obsolète', f.app.orderKey(c), f.app.orderKey(a)];
  assert.deepEqual(idsOf(f.app.orderedChannels([a, b, c])), ['c', 'a', 'b']);
  const d = { ...b, id: 'd', tvg: 'test3', url: 'd.mp4' }, e = { ...b, id: 'e', tvg: 'test4', url: 'e.mp4' };
  const input = [a, e, b, c, d], original = input.slice();
  assert.deepEqual(idsOf(f.app.orderedChannels(input)), ['c', 'a', 'e', 'b', 'd']); assert.deepEqual(input, original);
  f.app.S.channelOrder[f.app.orderScope()] = 'invalide'; assert.deepEqual(idsOf(f.app.orderedChannels(input)), idsOf(input));
  const invalid = fixture({ stored: { 'mkt.order': '{json invalide' } });
  assert.deepEqual(JSON.parse(JSON.stringify(invalid.app.S.channelOrder)), {});
});

test('Deux appuis Vert après classement actualisent le Guide principal sans perdre son scroll ni son focus', () => {
  const f = fixture();
  f.click(f.element('guide-tab', 'BUTTON', { 'data-go': 'guide' }));
  const mainIds = () => Array.from(f.nodes.app.innerHTML.matchAll(/\bdata-play="([^"]+)"/g), m => m[1]);
  assert.equal(f.app.S.view, 'guide'); assert.deepEqual(mainIds(), ['a', 'b', 'c']);
  const oldMarkup = f.nodes.app.innerHTML;
  // Le Guide principal n'a besoin ici que d'un conteneur, de son en-tête et de cellules explicites.
  const gd = f.nodes.gd = f.element('gd'); f.nodes.app.appendChild(gd);
  gd.appendChild(f.element('guide-head', 'DIV', { class: 'g-head' }));
  const cells = f.app.S.channels.map(c => {
    const cell = f.element('guide-cell-' + c.id, 'BUTTON', { class: 'cell on', 'data-f': '',
      'data-play': c.id, 'data-t': 'Programme non disponible' });
    gd.appendChild(cell); return cell;
  });
  cells[1].focus(); f.click(cells[1]);
  gd.scrollLeft = 345; gd.scrollTop = 234;
  f.key('1'); f.click(f.guideButton('sort')); f.click(f.guideButton('up', 'b'));
  assert.deepEqual(idsOf(f.app.guideChannels()), ['b', 'a', 'c']);
  assert.equal(f.app.S.dirty, true); assert.equal(f.nodes.app.innerHTML, oldMarkup);

  f.key('Green');
  assert.equal(f.app.S.guideOpen, false); assert.equal(f.nodes.pl.hidden, false);
  assert.equal(f.app.S.cur.id, 'b'); assert.equal(f.nodes.app.innerHTML, oldMarkup);
  f.key('Green');
  assert.equal(f.nodes.pl.hidden, true); assert.equal(f.app.S.cur, null);
  assert.equal(f.app.S.view, 'guide'); assert.equal(f.app.S.dirty, false);
  assert.deepEqual(mainIds(), ['b', 'a', 'c'], 'le HTML du Guide principal reflète le nouvel ordre');
  assert.equal(gd.scrollLeft, 345); assert.equal(gd.scrollTop, 234);
  assert.equal(f.doc.activeElement, cells[1], 'la cellule chaîne/programme reste focalisée');
});

test('Retirer un favori défilé remet le focus de repli en vue même quand la chaîne courante est hors favoris', () => {
  const f = fixture({ urls: ['a.mp4', 'b.mp4', 'c.mp4', 'd.mp4', 'e.mp4'] });
  const querySelector = f.doc.querySelector, configured = new WeakSet();
  // Géométrie locale dépendant du scroll : aucun changement du faux DOM des autres tests.
  f.doc.querySelector = selector => {
    const list = querySelector(selector);
    if (selector === '#pglist' && list && !configured.has(list)) {
      configured.add(list); list.clientHeight = 120;
      let scrollTop = 0;
      Object.defineProperty(list, 'scrollTop', {
        get() { return scrollTop; },
        set(value) { scrollTop = Math.max(0, Math.min(value, Math.max(0, list.children.length * 60 - list.clientHeight))); }
      });
      list.getBoundingClientRect = () => ({ top: 100, bottom: 220, left: 0, right: 100, width: 100, height: 120 });
      list.children.forEach((row, i) => {
        const rect = () => ({ top: 100 + i * 60 - list.scrollTop, bottom: 140 + i * 60 - list.scrollTop,
          left: 0, right: 100, width: 100, height: 40 });
        row.getBoundingClientRect = rect;
        row.querySelectorAll('[data-pg]').forEach(button => { button.getBoundingClientRect = rect; });
      });
    }
    return list;
  };
  f.app.S.fav = ['a', 'b', 'c', 'd']; f.app.play('e', true); f.app.openPlayerGuide(); filterGuide(f, 'fav');
  const oldList = f.nodes.pglist; oldList.scrollTop = 60;
  const removed = oldList.querySelector('[data-pg="fav"][data-id="c"]'); removed.focus();
  const before = playbackSnapshot(f), oldScroll = oldList.scrollTop;
  assert.ok(removed.getBoundingClientRect().top >= oldList.getBoundingClientRect().top);
  assert.ok(removed.getBoundingClientRect().bottom <= oldList.getBoundingClientRect().bottom);
  assert.equal(oldList.querySelector('[data-pg="play"][data-id="e"]'), null);
  f.key('Enter');

  assert.deepEqual(f.app.S.fav, ['a', 'b', 'd']); assert.equal(f.app.S.guideFilter, 'fav');
  assert.deepEqual(idsOf(f.app.guideChannels()), ['a', 'b', 'd']);
  const list = f.nodes.pglist, focus = f.doc.activeElement;
  assert.notEqual(list, oldList); assert.notEqual(focus, removed); assert.ok(list.contains(focus));
  assert.equal(list.querySelector('[data-pg="fav"][data-id="c"]'), null);
  assert.equal(focus.getAttribute('data-pg'), 'play'); assert.equal(focus.getAttribute('data-id'), 'a');
  assert.ok(list.scrollTop < oldScroll, 'le scroll précédent ne doit pas laisser le repli hors écran');
  assert.equal(list.scrollTop, 0);
  const rect = focus.getBoundingClientRect(), bounds = list.getBoundingClientRect();
  assert.ok(rect.top >= bounds.top && rect.bottom <= bounds.bottom, 'le bouton de repli est entièrement visible');
  assertSamePlayback(f, before);
});
