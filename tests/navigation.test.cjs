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
  'toggleFav:toggleFav,renderHome:renderHome,loadPlaylist:loadPlaylist};\n})();';

function fixture({ urls = ['a.mp4', 'b.mp4', 'c.mp4'], order = ['c', 'b', 'c', 'a', 'b'] } = {}) {
  const listeners = {}, timers = new Map(), nodes = {}, media = [], scripts = [], storage = new Map();
  let time = 0, serial = 0, scrolls = 0, exits = 0;
  const doc = { activeElement: null, fullscreenElement: null, menus: [], nav: [], rendered: [] };
  function element(id, tag = 'DIV', attrs = {}, y = 100) {
    const el = {
      id, tagName: tag, attrs, hidden: false, disabled: false, tabIndex: tag === 'BUTTON' ? 0 : -1,
      textContent: '', className: '', style: {}, children: [], parentNode: null, focusCount: 0,
      getAttribute(k) { return Object.hasOwn(this.attrs, k) ? this.attrs[k] : null; },
      setAttribute(k, v) { this.attrs[k] = v; },
      hasAttribute(k) { return Object.hasOwn(this.attrs, k); },
      removeAttribute(k) { delete this.attrs[k]; if (k === 'src') this.src = ''; },
      focus() { this.focusCount++; doc.activeElement = this; },
      scrollIntoView() { scrolls++; },
      getBoundingClientRect() { return { top: y, bottom: y + 40, left: 0, right: 100, width: 100, height: 40 }; },
      querySelector(s) { return doc.querySelector(s); },
      querySelectorAll(s) { return s === 'img.lg' ? [] : this.children; },
      closest() { return this; },
      classList: { contains(name) { return el.className.split(' ').includes(name); } }
    };
    Object.defineProperties(el, {
      offsetWidth: { get() { return this.hidden ? 0 : 100; } },
      offsetHeight: { get() { return this.hidden ? 0 : 40; } }
    });
    return el;
  }
  for (const id of ['pl', 'vid', 'plinfo', 'plnum', 'plname', 'plfav', 'plpos', 'plstatus', 'plloading', 'plerr', 'plerrmsg', 'plnow', 'plnext', 'plbar', 'toast', 'app', 'shell']) {
    nodes[id] = element(id);
  }
  nodes.pl.hidden = true;
  nodes.plerr.hidden = true;
  nodes.plloading.hidden = true;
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
    return null;
  };
  doc.querySelectorAll = s => {
    if (s === '#app [data-play]') return doc.rendered;
    if (s === '#shell [data-f]') return doc.nav;
    if (s === '[data-player-menu],[role="dialog"],[role="menu"]') return doc.menus;
    return [];
  };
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
  const app = context.__test;
  app.S.channels = urls.map((url, i) => ({ id: String.fromCharCode(97 + i), num: i + 101, name: 'Chaîne ' + String.fromCharCode(65 + i), group: 'TV', tvg: 'test' + i, url }));
  doc.rendered = order.map((id, i) => element('tile-' + i, 'BUTTON', { 'data-play': id }, 100 + i * 60));
  doc.nav = [element('menu-a', 'BUTTON', { 'data-f': '' }, 100), element('menu-b', 'BUTTON', { 'data-f': '' }, 200)];
  doc.activeElement = doc.rendered[0] || doc.nav[0];
  function key(key, keyCode = 0, options = {}) {
    const event = { key, keyCode, code: options.code || '', repeat: !!options.repeat,
      ctrlKey: !!options.ctrlKey, altKey: !!options.altKey, metaKey: !!options.metaKey,
      prevented: false, stopped: false,
      preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; } };
    for (const { fn } of listeners.keydown || []) fn(event);
    return event;
  }
  function click(el) { for (const { fn } of listeners.click || []) fn({ target: el }); }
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

test('Tizen enregistre les touches 0 et 2 sans perdre les couleurs et tolère une API absente ou refusée', () => {
  const registration = script.match(/if\(window\.tizen&&window\.tizen\.tvinputdevice\)\{\n[\s\S]*?\n\}/);
  assert.ok(registration);
  const keys = [];
  vm.runInNewContext(registration[0], { window: { tizen: { tvinputdevice: { registerKey: key => keys.push(key) } } } });
  assert.deepEqual(keys, ['ColorF0Red', 'ColorF1Green', 'ColorF2Yellow', 'ColorF3Blue', 'ChannelUp', 'ChannelDown', '0', '2']);
  assert.doesNotThrow(() => vm.runInNewContext(registration[0], { window: {} }));
  assert.doesNotThrow(() => vm.runInNewContext(registration[0], { window: { tizen: { tvinputdevice: { registerKey: () => { throw new Error('Privilege unavailable'); } } } } }));
});
