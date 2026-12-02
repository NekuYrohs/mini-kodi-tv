'use strict';

// Tests du vrai script applicatif, instrumenté en mémoire uniquement.
// Le DOM, les bibliothèques média et les timers sont simulés : aucun flux réseau.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scriptStart = html.lastIndexOf('<script>') + '<script>'.length;
const script = html.slice(scriptStart, html.indexOf('</script>', scriptStart));
const bootMarker = '/* ---------- démarrage ---------- */';
assert.ok(script.includes(bootMarker));
const instrumented = script.slice(0, script.indexOf(bootMarker)) + '\n' +
  (script.match(/window\.addEventListener\('resize',[^\n]+/) || [''])[0] + '\n' +
  'globalThis.__test={S:S,play:play,zap:zap,closePlayer:closePlayer,attach:attach,' +
  'hideChannel:hideChannel,captureZapQueue:captureZapQueue,withDash:withDash,' +
  'toggleFav:toggleFav,renderHome:renderHome,loadPlaylist:loadPlaylist,parseM3u:parseM3u,' +
  'openPlayerGuide:openPlayerGuide,closePlayerGuide:closePlayerGuide,renderPlayerGuide:renderPlayerGuide,' +
  'guideChannels:guideChannels,orderedChannels:orderedChannels,orderKey:orderKey,' +
  'moveGuideChannel:moveGuideChannel,resetGuideOrder:resetGuideOrder,playerGuideAction:playerGuideAction,' +
  'orderScope:orderScope,updatePlayerGuide:updatePlayerGuide,revealGuideControl:revealGuideControl,' +
  'defaultScreenMode:typeof defaultScreenMode==="function"?defaultScreenMode:undefined,' +
  'applyScreenMode:typeof applyScreenMode==="function"?applyScreenMode:undefined,' +
  'setScreenMode:typeof setScreenMode==="function"?setScreenMode:undefined,' +
  'layoutGuideVideo:typeof layoutGuideVideo==="function"?layoutGuideVideo:undefined,' +
  'restoreGuideVideo:typeof restoreGuideVideo==="function"?restoreGuideVideo:undefined,' +
  'showGuideDetails:typeof showGuideDetails==="function"?showGuideDetails:undefined,' +
  'updateGuideDetails:typeof updateGuideDetails==="function"?updateGuideDetails:undefined,' +
  'guideWidth:typeof guideWidth==="function"?guideWidth:undefined,' +
  'guideWindow:typeof guideWindow==="function"?guideWindow:undefined,' +
  'guidePrograms:typeof guidePrograms==="function"?guidePrograms:undefined,' +
  'guideTrackHtml:typeof guideTrackHtml==="function"?guideTrackHtml:undefined,' +
  'PG_WINDOW:typeof PG_WINDOW!=="undefined"?PG_WINDOW:typeof PG!=="undefined"?PG:undefined};\n})();';

function fixture({ urls = ['a.mp4', 'b.mp4', 'c.mp4'], order = ['c', 'b', 'c', 'a', 'b'], stored = {},
  width = 1280, userAgent = 'Test desktop', tizen = false, now = Date.now() } = {}) {
  const listeners = {}, timers = new Map(), nodes = {}, media = [], scripts = [], storage = new Map(Object.entries(stored));
  let time = 0, serial = 0, scrolls = 0, exits = 0;
  let app;
  const doc = { activeElement: null, fullscreenElement: null, menus: [], nav: [], rendered: [], guideControls: [] };
  const screenModes = ['desktop', 'tablet', 'phone', 'smarttv'];
  const guideNodeIds = ['pglist', 'pgfilters', 'pgsort', 'pgcount', 'pgcategory', 'pgsearch', 'pgair',
    'pgdetailchannel', 'pgdetailnow', 'pgdetailnext', 'pgdetailmeta', 'pgdetailnextmeta', 'pgdetaildesc',
    'pgdetailbar', 'pgwatch', 'pggridhead', 'pgcorner'];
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
  function styleObject() {
    const style = { setProperty(k, v) { this[k] = String(v); }, removeProperty(k) { delete this[k]; } };
    Object.defineProperty(style, 'cssText', {
      get() { return Object.entries(this).filter(([, v]) => typeof v !== 'function').map(([k, v]) => k + ':' + v).join(';'); },
      set(value) {
        for (const k of Object.keys(this)) if (typeof this[k] !== 'function') delete this[k];
        for (const pair of String(value).split(';')) {
          const colon = pair.indexOf(':'); if (colon < 0) continue;
          const key = pair.slice(0, colon).trim().replace(/-([a-z])/g, (_, c) => c.toUpperCase());
          this[key] = pair.slice(colon + 1).trim();
        }
      }
    });
    return style;
  }
  function element(id, tag = 'DIV', attrs = {}, y = 100) {
    const el = {
      id, tagName: tag, attrs, hidden: false, disabled: false, tabIndex: tag === 'BUTTON' ? 0 : -1,
      textContent: '', className: attrs.class || '', style: styleObject(), children: [], parentNode: null, focusCount: 0,
      scrollTop: 0, scrollLeft: 0, clientHeight: 400, clientWidth: 900, scrollWidth: 1600, value: '',
      selectionStart: 0, selectionEnd: 0, selectionDirection: 'none', rect: null,
      getAttribute(k) { if (k === 'id') return this.id || null; if (k === 'class') return this.className; return Object.hasOwn(this.attrs, k) ? this.attrs[k] : null; },
      setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') this.id = String(v); if (k === 'class') this.className = String(v); if (k === 'tabindex') this.tabIndex = +v; },
      hasAttribute(k) { return Object.hasOwn(this.attrs, k); },
      removeAttribute(k) { delete this.attrs[k]; if (k === 'src') this.src = ''; if (k === 'style') this.style.cssText = ''; },
      focus() { this.focusCount++; doc.activeElement = this; },
      setSelectionRange(start, end, direction = 'none') { this.selectionStart = start; this.selectionEnd = end; this.selectionDirection = direction; },
      scrollIntoView() { scrolls++; },
      getBoundingClientRect() { return this.rect || { top: y, bottom: y + 40, left: 0, right: 100, width: 100, height: 40 }; },
      querySelector(s) { return this.querySelectorAll(s)[0] || null; },
      querySelectorAll(s) { return descendants(this).filter(child => matches(child, s)); },
      closest(s) { for (let n = this; n; n = n.parentNode) if (matches(n, s)) return n; return null; },
      contains(other) { return this === other || descendants(this).includes(other); },
      appendChild(child) { child.parentNode = this; this.children.push(child); return child; },
      click() { click(this); },
      classList: {
        contains(name) { return el.className.split(/\s+/).includes(name); },
        add(...names) { el.className = [...new Set(el.className.split(/\s+/).filter(Boolean).concat(names))].join(' '); },
        remove(...names) { el.className = el.className.split(/\s+/).filter(n => n && !names.includes(n)).join(' '); },
        toggle(name, force) { const on = force === undefined ? !this.contains(name) : !!force; if (on) this.add(name); else this.remove(name); return on; }
      }
    };
    let markup = '';
    Object.defineProperties(el, {
      parentElement: { get() { return this.parentNode; } },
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
              for (const dynamicId of guideNodeIds) delete nodes[dynamicId];
              doc.guideControls = staticGuideControls;
            }
          }
          if (app && this.classList.contains('pg-track')) syncTrackDOM(this);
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
  nodes.pl.className = 'pl';
  nodes.pl.appendChild(nodes.vid);
  nodes.pl.appendChild(nodes.plguide);
  nodes.plguide.appendChild(nodes.plguidebody);
  function guideButton(action, id, attrs = {}, y = 100) {
    return element('pg-' + action + '-' + (id || ''), 'BUTTON', { 'data-f': '', 'data-pg': action, ...(id ? { 'data-id': id } : {}), ...attrs }, y);
  }
  const staticGuideControls = ['close', 'pageup', 'pagedown'].map(action => guideButton(action));
  for (const control of staticGuideControls) nodes.plguide.appendChild(control);
  doc.guideControls = staticGuideControls;
  function screenButton(mode, prefix) {
    return element(prefix + '-screen-' + mode, 'BUTTON', { 'data-f': '', 'data-screen': mode,
      class: 'screen-choice' + (app && app.S.screenMode === mode ? ' on' : ''),
      'aria-pressed': String(!!app && app.S.screenMode === mode) });
  }
  const topScreenControls = screenModes.map(mode => screenButton(mode, 'top'));
  for (const control of topScreenControls) nodes.shell.appendChild(control);
  const guideScreenControls = screenModes.map(mode => screenButton(mode, 'guide'));
  nodes.pgscreens = element('pgscreens'); nodes.plguide.appendChild(nodes.pgscreens);
  for (const control of guideScreenControls) nodes.pgscreens.appendChild(control);
  function syncTrackDOM(track) {
    for (const child of track.children) child.parentNode = null;
    track.children = [];
    const c = app.S.channels.find(c => c.id === track.getAttribute('data-track-id'));
    const programs = c && app.guidePrograms ? Array.from(app.guidePrograms(c)) : [];
    for (const item of programs) {
      const button = guideButton('details', c.id, { 'data-start': String(item.p.s), 'data-timeline': '',
        class: 'pg-cell' + (item.p.s <= context.Date.now() && context.Date.now() < item.p.e ? ' on' : '') }, track.getBoundingClientRect().top);
      button.textContent = item.p.t;
      button.style.left = item.left + 'rem'; button.style.width = item.width + 'rem';
      track.appendChild(button);
    }
    if (!programs.length && c) {
      const button = guideButton('details', c.id, { 'data-timeline': '', class: 'pg-cell pg-empty' }, track.getBoundingClientRect().top);
      button.textContent = 'Programme non disponible'; track.appendChild(button);
    }
  }
  function syncGuideDOM() {
    const controls = [guideButton('filter', '', { 'data-filter': 'all' }),
      guideButton('filter', '', { 'data-filter': 'fav' })];
    for (const id of ['pglist', 'pgcount', 'pgfilters']) nodes[id] = element(id);
    nodes.pgsearch = element('pgsearch', 'INPUT', { 'data-f': '', class: 'pg-search' }); nodes.pgsearch.tabIndex = 0;
    nodes.pgsearch.value = app.S.guideSearch || '';
    nodes.pgcategory = element('pgcategory', 'SELECT', { 'data-f': '', class: 'pg-category' });
    nodes.pgcategory.tabIndex = 0;
    nodes.pgcategory.value = app.S.guideFilter === 'group' ? app.S.guideGroup : '';
    nodes.pgsort = guideButton('sort'); nodes.pgsort.id = 'pgsort';
    controls.push(nodes.pgsort, guideButton('reset'));
    nodes.pgfilters.children = controls.filter(c => c.getAttribute('data-pg') === 'filter').concat(nodes.pgsearch, nodes.pgcategory, nodes.pgcount);
    nodes.pgair = element('pgair', 'DIV', { class: 'pg-air' });
    nodes.pgair.rect = { left: 80, top: 120, right: 480, bottom: 345, width: 400, height: 225 };
    const detail = element('pgdetail', 'DIV', { class: 'pg-detail' });
    for (const id of guideNodeIds.filter(id => id.startsWith('pgdetail'))) { nodes[id] = element(id); detail.appendChild(nodes[id]); }
    nodes.pgwatch = guideButton('play', app.S.guideDetailId || (app.S.cur && app.S.cur.id)); nodes.pgwatch.id = 'pgwatch';
    detail.appendChild(nodes.pgwatch);
    controls.push(nodes.pgwatch, ...['earlier', 'later', 'now'].map(action => guideButton(action)));
    nodes.pggridhead = element('pggridhead', 'DIV', { class: 'pg-gridhead' });
    nodes.pgcorner = element('pgcorner', 'DIV', { class: 'pg-corner' }); nodes.pggridhead.appendChild(nodes.pgcorner);
    const ruler = element('pg-ruler', 'DIV', { class: 'pg-ruler' }); nodes.pggridhead.appendChild(ruler);
    const window = app.PG_WINDOW;
    if (window) for (let tick = window.t0; tick < window.t1; tick += 1800000) {
      const el = element('pg-tick-' + tick, 'SPAN', { class: 'pg-tick' }); el.textContent = String(tick); ruler.appendChild(el);
    }
    const list = Array.from(app.guideChannels());
    const rows = [];
    for (const [i, c] of list.entries()) {
      const row = element('pg-row-' + c.id, 'DIV', { class: 'pg-row' + (app.S.cur === c ? ' current' : ''), 'data-guide-row': c.id }, 200 + i * 60);
      const column = element('pg-channel-' + c.id, 'DIV', { class: 'pg-channel' }); row.appendChild(column);
      const buttons = ['play', 'fav'].concat(app.S.guideSort ? ['up', 'down'] : []).map(action => guideButton(action, c.id, {}, 200 + i * 60));
      for (const button of buttons) {
        if ((button.getAttribute('data-pg') === 'up' && i === 0) || (button.getAttribute('data-pg') === 'down' && i === list.length - 1)) button.disabled = true;
        if (button.getAttribute('data-pg') === 'play' && app.S.cur === c) button.setAttribute('aria-current', 'true');
        column.appendChild(button);
      }
      buttons[0].appendChild(element('now-' + c.id, 'SPAN', { class: 'pg-now' }));
      buttons[0].appendChild(element('next-' + c.id, 'SPAN', { class: 'pg-next' }));
      const track = element('pg-track-' + c.id, 'DIV', { class: 'pg-track', 'data-track-id': c.id }, 200 + i * 60);
      row.appendChild(track); track.innerHTML = app.guideTrackHtml ? app.guideTrackHtml(c) : '';
      rows.push(row); controls.push(...buttons);
    }
    nodes.pglist.children = [nodes.pggridhead, ...rows];
    for (const row of nodes.pglist.children) row.parentNode = nodes.pglist;
    for (const child of nodes.plguidebody.children) child.parentNode = null;
    nodes.plguidebody.children = [nodes.pgair, detail, nodes.pgfilters, nodes.pgsort,
      controls.find(c => c.getAttribute('data-pg') === 'reset'), ...controls.filter(c => ['earlier', 'later', 'now'].includes(c.getAttribute('data-pg'))), nodes.pglist];
    for (const child of nodes.plguidebody.children) child.parentNode = nodes.plguidebody;
    for (const child of nodes.pgfilters.children) child.parentNode = nodes.pgfilters;
    doc.guideControls = staticGuideControls.concat(controls, nodes.pglist.querySelectorAll('[data-timeline]'));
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
    if (s.includes('data-screen') || s.includes('screen-choice')) return [doc.documentElement, ...topScreenControls, ...guideScreenControls].filter(el => matches(el, s));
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
    document: doc, console, Hls, Promise, Date: class extends Date {
      constructor(...args) { super(...(args.length ? args : [now + time])); }
      static now() { return now + time; }
    }, DOMParser: function () {},
    navigator: { userAgent }, innerWidth: width,
    localStorage: { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) },
    getComputedStyle: () => ({ fontSize: '16px' }),
    setTimeout(fn, delay) { const id = ++serial; timers.set(id, { fn, at: time + delay }); return id; },
    clearTimeout(id) { timers.delete(id); },
    fetch: () => Promise.reject(new Error('Network disabled in tests')),
    innerHeight: 800,
    scrollTo() { scrolls++; }
  };
  if (tizen) context.tizen = {};
  context.addEventListener = (kind, fn) => { (listeners['window:' + kind] ||= []).push({ fn }); };
  context.requestAnimationFrame = fn => { fn(); return ++serial; };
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
  function emit(kind, el, options = {}) { for (const { fn } of listeners[kind] || []) fn({ target: el, ...options }); }
  function click(el) { emit('click', el); }
  function change(el, value) { el.value = value; emit('change', el); }
  function input(el, value, start = value.length, end = start) { el.value = value; el.setSelectionRange(start, end); emit('input', el); }
  function resize() { for (const { fn } of listeners['window:resize'] || []) fn({ type: 'resize' }); }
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
    guideButton, syncGuideDOM, change, input, emit, resize, topScreenControls, guideScreenControls,
    scrolls: () => scrolls, exits: () => exits, queue: () => Array.from(app.S.zapQueue) };
}

test('Le JavaScript applicatif complet est syntaxiquement valide', () => {
  assert.doesNotThrow(() => new vm.Script(script));
  for (const id of ['plpos', 'plstatus', 'plloading']) assert.equal((html.match(new RegExp('id="' + id + '"', 'g')) || []).length, 1);
});

test('Les playlists intégrées restent identiques à la version Git de départ', () => {
  // Empreintes figées du contenu déjà contrôlé par les 75 tests initiaux.
  // Ne nécessite aucun accès Git ni aucune commande externe.
  const playlists = html.match(/<script type="text\/plain"[^>]*>[\s\S]*?<\/script>/g) || [];
  assert.deepEqual(playlists.map(text => [text.match(/id="([^"]+)"/)[1], crypto.createHash('sha256').update(text).digest('hex')]), [
    ['fr-m3u', 'a7a405994efdd6260e5c2d869340c7cbe7c1b591eed9dff819ee4e9eb0c8f99e'],
    ['us-m3u', '1d0b492a58aecdca9bf8b6692d48df436070c883422a7a752c428219432b414a'],
    ['ca-m3u', 'cae0eb22ed4ddf58b89cf35917b2121be4e32dcb9327e8cb6c57b15e625718c9'],
    ['pl-m3u', 'bbacb13a25994ea15588b021b6fd1922832f7e403b47c3936b111eeedc90c339']
  ]);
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
    playingHandler: f.video.onplaying, errorHandler: f.video.onerror, waitingHandler: f.video.onwaiting, stalledHandler: f.video.onstalled,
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
        set(value) { scrollTop = Math.max(0, Math.min(value, Math.max(0, list.querySelectorAll('[data-guide-row]').length * 60 - list.clientHeight))); }
      });
      list.getBoundingClientRect = () => ({ top: 100, bottom: 220, left: 0, right: 100, width: 100, height: 120 });
      list.querySelectorAll('[data-guide-row]').forEach((row, i) => {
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
// Nouveau guide TV : horaires déterministes, DOM explicite et aucune lecture réseau.
const SCREEN_MODES = ['desktop', 'tablet', 'phone', 'smarttv'];
const GUIDE_TEST_NOW = Date.UTC(2026, 11, 2, 14, 15);
function guideFixture(options = {}) {
  const f = fixture({ now: GUIDE_TEST_NOW, ...options });
  f.app.S.demo = false; f.app.S.cfg.xml = 'https://test.local/guide.xml';
  return f;
}
function windowOf(f) {
  assert.equal(typeof f.app.guideWindow, 'function', 'guideWindow exportée en mémoire');
  const result = f.app.guideWindow();
  return result || f.app.PG_WINDOW;
}
function program(s, e, t = 'Programme réel', d = '') { return { s, e, t, d }; }
function programmeButton(f, id, start) {
  return f.nodes.pglist.querySelector('[data-pg="details"][data-id="' + id + '"][data-start="' + start + '"]');
}
function selectProgramme(f, id, p) {
  const button = programmeButton(f, id, p.s);
  assert.ok(button, 'cellule explicite trouvée pour ' + id + '/' + p.s);
  f.click(button); return button;
}
function assertScreenControls(f, mode) {
  const controls = f.doc.querySelectorAll('button[data-screen]');
  for (const button of controls) {
    assert.ok(button.classList.contains('screen-choice'));
    assert.equal(button.getAttribute('aria-pressed'), String(button.getAttribute('data-screen') === mode));
    assert.equal(button.classList.contains('on'), button.getAttribute('data-screen') === mode);
  }
  assert.equal(f.doc.documentElement.getAttribute('data-screen'), mode);
}

test('Screen expose exactement desktop, tablet, phone et smarttv dans la barre haute et le guide', () => {
  for (const id of ['screens', 'pgscreens']) {
    const bar = html.match(new RegExp('<div[^>]*id="' + id + '"[^>]*>[\\s\\S]*?<\\/div>'));
    assert.ok(bar, id);
    assert.deepEqual(Array.from(bar[0].matchAll(/data-screen="([^"]+)"/g), m => m[1]).sort(), SCREEN_MODES.slice().sort());
  }
  const f = guideFixture(); f.app.play('b', true); f.app.openPlayerGuide();
  assert.equal(f.doc.querySelectorAll('button[data-screen]').length, 8);
  assertScreenControls(f, f.app.S.screenMode);
});

test('Les quatre profils sont chargés depuis mkt.screen et appliqués sans effet sur le lecteur', () => {
  for (const mode of SCREEN_MODES) {
    const f = fixture({ stored: { 'mkt.screen': JSON.stringify(mode) } });
    assert.equal(f.app.S.screenMode, mode);
    const before = playbackSnapshot(f); f.app.applyScreenMode();
    assertScreenControls(f, mode); assertSamePlayback(f, before, mode);
  }
});

test('Un stockage Screen invalide ou JSON corrompu retombe sur un profil valide', () => {
  for (const stored of ['{invalide', 'null', 'false', '42', '[]', '{}', '"tv"', '"Desktop"', '""']) {
    const f = fixture({ stored: { 'mkt.screen': stored } });
    // Le démarrage applicatif appelle applyScreenMode avant buildDemo ; il est coupé par l’instrumentation.
    f.app.applyScreenMode();
    assert.ok(SCREEN_MODES.includes(f.app.S.screenMode), stored);
    assert.equal(f.app.S.screenMode, f.app.defaultScreenMode(), stored);
    f.app.applyScreenMode(); assertScreenControls(f, f.app.S.screenMode);
  }
  const absent = fixture(); assert.ok(SCREEN_MODES.includes(absent.app.S.screenMode));
});

test('Le profil automatique dépend de la largeur ; Ordinateur reste un choix explicite', () => {
  for (const [options, expected] of [
    [{ width: 360 }, 'phone'], [{ width: 900 }, 'tablet'], [{ width: 1600 }, 'smarttv'],
    [{ width: 1920, tizen: true, userAgent: 'Mozilla/5.0 SMART-TV Tizen' }, 'smarttv']
  ]) {
    const f = fixture(options); assert.equal(f.app.defaultScreenMode(), expected);
  }
});

test('setScreenMode valide les entrées et persiste le choix pour une nouvelle session', () => {
  const f = fixture();
  for (const mode of SCREEN_MODES) {
    f.app.setScreenMode(mode); assert.equal(f.app.S.screenMode, mode);
    assert.equal(f.storage.get('mkt.screen'), JSON.stringify(mode)); assertScreenControls(f, mode);
    const fresh = fixture({ stored: { 'mkt.screen': f.storage.get('mkt.screen') } });
    assert.equal(fresh.app.S.screenMode, mode);
  }
  const before = f.app.S.screenMode, saved = f.storage.get('mkt.screen');
  for (const invalid of ['auto', 'tv', 'SMARTTV', '', null, undefined, {}, 0]) {
    f.app.setScreenMode(invalid); assert.equal(f.app.S.screenMode, before);
    assert.equal(f.storage.get('mkt.screen'), saved);
  }
});

test('Les clics Screen délégués dans les deux barres ne reconnectent ni HLS ni DASH ni la file', () => {
  for (const type of ['mp4', 'm3u8', 'mpd']) {
    const f = guideFixture({ urls: ['a.' + type, 'b.' + type, 'c.' + type] });
    if (type === 'mpd') f.installDash();
    f.doc.fullscreenElement = f.doc.documentElement; f.app.play('b', true);
    const before = playbackSnapshot(f), order = JSON.stringify(f.app.S.channelOrder);
    for (const mode of SCREEN_MODES) {
      const button = f.topScreenControls.find(b => b.getAttribute('data-screen') === mode);
      const icon = f.element('screen-icon', 'SPAN'); button.appendChild(icon); f.click(icon);
      assert.equal(f.app.S.screenMode, mode); assertScreenControls(f, mode); assertSamePlayback(f, before, type + '/' + mode);
      f.app.openPlayerGuide();
      const guideButton = f.nodes.plguide.querySelector('[data-screen="' + mode + '"]'); f.click(guideButton);
      assert.equal(f.app.S.guideOpen, true); assertSamePlayback(f, before);
      const otherMode = SCREEN_MODES[(SCREEN_MODES.indexOf(mode) + 1) % SCREEN_MODES.length];
      f.click(f.nodes.plguide.querySelector('[data-screen="' + otherMode + '"]'));
      assert.equal(f.app.S.screenMode, otherMode); assertScreenControls(f, otherMode); assertSamePlayback(f, before);
      f.app.closePlayerGuide();
    }
    assert.equal(JSON.stringify(f.app.S.channelOrder), order); assert.equal(f.storage.has('mkt.order'), false);
  }
});

test('Changer Screen hors lecture ne lance ni vidéo, navigation, plein écran ou zapping', () => {
  const f = fixture(), before = playbackSnapshot(f), view = f.app.S.view, scrolls = f.scrolls();
  for (const button of f.topScreenControls) f.click(button);
  assertSamePlayback(f, before); assert.equal(f.app.S.view, view); assert.equal(f.scrolls(), scrolls);
});

test('La recherche du guide filtre nom, groupe et numéro sans casse et compose les filtres', () => {
  const f = guideFixture(); configureGroups(f);
  assert.equal(f.app.S.guideSearch, '');
  for (const [query, ids] of [['CHAÎNE B', ['b']], ['sport', ['b']], ['ACTUALITÉS', ['a', 'c']], ['102', ['b']], ['inexistant', []], ['', ['a', 'b', 'c']]]) {
    f.app.S.guideSearch = query; assert.deepEqual(idsOf(f.app.guideChannels()), ids, query);
  }
  f.app.S.fav = ['a', 'b']; f.app.S.guideFilter = 'fav'; f.app.S.guideSearch = 'actualités';
  assert.deepEqual(idsOf(f.app.guideChannels()), ['a']);
  f.app.S.guideFilter = 'group'; f.app.S.guideGroup = 'Actualités'; f.app.S.guideSearch = 'Chaîne C';
  assert.deepEqual(idsOf(f.app.guideChannels()), ['c']);
  f.app.S.guideSearch = '102'; assert.deepEqual(idsOf(f.app.guideChannels()), []);
});

test('pgsearch traite input et conserve focus, sélection et scroll lors du rerendu', () => {
  const f = guideFixture(); configureGroups(f); f.app.play('b', true); f.app.openPlayerGuide();
  const before = playbackSnapshot(f), first = f.nodes.pgsearch; first.focus();
  f.nodes.pglist.scrollTop = 156; f.nodes.pglist.scrollLeft = 345;
  f.input(first, 'Chaîne', 2, 5);
  assert.equal(f.app.S.guideSearch, 'Chaîne'); assert.notEqual(f.nodes.pgsearch, first);
  assert.equal(f.doc.activeElement, f.nodes.pgsearch); assert.equal(f.nodes.pgsearch.value, 'Chaîne');
  assert.equal(f.nodes.pgsearch.selectionStart, 2); assert.equal(f.nodes.pgsearch.selectionEnd, 5);
  assert.equal(f.nodes.pglist.scrollTop, 156); assert.equal(f.nodes.pglist.scrollLeft, 345);
  f.input(f.nodes.pgsearch, '102'); assert.deepEqual(idsOf(f.app.guideChannels()), ['b']);
  assert.match(guideMarkup(f), /1 \/ 3 chaînes/); assertSamePlayback(f, before);
});

test('Le champ pgsearch garde chiffres, flèches, OK et couleurs natifs sauf la priorité Vert/Retour', () => {
  for (const [closeKey, closeCode] of [['Green', 0], ['', 404], ['Escape', 0], ['', 10009]]) {
    const f = guideFixture(); f.app.play('a', true); f.app.play('b'); f.app.openPlayerGuide(); f.nodes.pgsearch.focus();
    const before = playbackSnapshot(f), focus = f.doc.activeElement;
    for (const key of ['0', '1', '2', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Yellow', 'Blue']) {
      const e = f.key(key); assert.equal(e.prevented, false, key); assert.equal(e.stopped, false, key);
      assert.equal(f.doc.activeElement, focus); assert.equal(f.app.S.guideOpen, true); assertSamePlayback(f, before);
    }
    f.key(closeKey, closeCode); assert.equal(f.app.S.guideOpen, false); assertSamePlayback(f, before);
  }
});

test('La fenêtre du guide couvre six heures avec une échelle de 0,20 rem par minute', () => {
  const f = guideFixture(), w = windowOf(f);
  assert.equal(w.t1 - w.t0, 6 * 3600000); assert.equal(w.PX, 0.20);
  assert.equal(w.t0 % 1800000, 0); assert.ok(w.t0 <= GUIDE_TEST_NOW && GUIDE_TEST_NOW < w.t1);
});

test('guidePrograms clippe les intersections aux deux bornes sans muter les programmes XMLTV', () => {
  const f = guideFixture(), w = windowOf(f), c = f.app.S.channels[0];
  const before = program(w.t0 - 3600000, w.t0 + 1800000, 'Commencé avant');
  const middle = program(w.t0 + 3600000, w.t0 + 7200000, 'Au milieu');
  const after = program(w.t1 - 1800000, w.t1 + 3600000, 'Finit après');
  f.app.S.epg[c.tvg] = [before, middle, after];
  const original = JSON.stringify(f.app.S.epg), items = Array.from(f.app.guidePrograms(c));
  assert.equal(items.length, 3); assert.equal(items[0].p, before); assert.equal(items[1].p, middle); assert.equal(items[2].p, after);
  assert.equal(items[0].s, w.t0); assert.equal(items[0].e, before.e); assert.equal(items[0].left, 0);
  assert.equal(items[1].s, middle.s); assert.equal(items[1].e, middle.e); assert.equal(items[1].left, 60 * w.PX);
  assert.equal(items[2].s, after.s); assert.equal(items[2].e, w.t1);
  for (const item of items) {
    assert.ok(Number.isFinite(item.left) && Number.isFinite(item.width) && item.width > 0);
    assert.ok(item.width <= (item.e - item.s) / 60000 * w.PX);
    assert.ok(item.left + item.width <= (w.t1 - w.t0) / 60000 * w.PX);
  }
  assert.equal(JSON.stringify(f.app.S.epg), original);
});

test('guidePrograms exclut bornes sans intersection, durées invalides et dates non finies', () => {
  const f = guideFixture(), w = windowOf(f), c = f.app.S.channels[0];
  const real = program(w.t0 + 600000, w.t0 + 1200000, 'Le seul valide');
  f.app.S.epg[c.tvg] = [program(w.t0 - 600000, w.t0), program(w.t1, w.t1 + 600000),
    program(w.t0 + 600000, w.t0 + 600000), program(w.t0 + 1200000, w.t0 + 600000),
    program(NaN, w.t1), program(w.t0, Infinity), program(-Infinity, w.t1), program(undefined, w.t1),
    program(null, w.t1), program(w.t0, null), program(String(w.t0), w.t1), program(w.t0, String(w.t1)), real];
  const items = Array.from(f.app.guidePrograms(c)); assert.equal(items.length, 1); assert.equal(items[0].p, real);
});

test('La timeline garde les trous horaires réels et ne fabrique aucun programme pour les combler', () => {
  const f = guideFixture(), w = windowOf(f), c = f.app.S.channels[0];
  const a = program(w.t0, w.t0 + 1800000, 'Réel A'), b = program(w.t0 + 7200000, w.t0 + 9000000, 'Réel B');
  f.app.S.epg[c.tvg] = [a, b];
  const items = Array.from(f.app.guidePrograms(c)); assert.equal(items.length, 2);
  assert.ok(items[1].left > items[0].left + items[0].width);
  const markup = f.app.guideTrackHtml(c);
  assert.equal(Array.from(markup.matchAll(/data-pg="details"/g)).length, 2);
  assert.equal(Array.from(markup.matchAll(/data-start="([^"]+)"/g)).length, 2);
  assert.match(markup, /Réel A/); assert.match(markup, /Réel B/);
  assert.doesNotMatch(markup, /data-play=|data-pg="play"|https?:\/\//);
});

test('Les cellules horaires échappent titres et identifiants et utilisent le vrai timestamp de début', () => {
  const f = guideFixture(), w = windowOf(f), c = f.app.S.channels[0];
  c.id = 'a"<&\'';
  const p = program(w.t0 - 600000, w.t0 + 1800000, '<img onerror="boom"> & "A"', 'Description <script> & sûre');
  f.app.S.epg[c.tvg] = [p]; const markup = f.app.guideTrackHtml(c);
  assert.match(markup, /data-pg="details"/); assert.match(markup, /data-timeline(?:[\s=>])/);
  assert.match(markup, new RegExp('data-start="' + p.s + '"'));
  assert.match(markup, /&lt;img onerror=&quot;boom&quot;&gt; &amp; &quot;A&quot;/);
  assert.match(markup, /data-id="a&quot;&lt;&amp;&#39;"/); assert.doesNotMatch(markup, /<img|<script/);
});

test('Sans XMLTV, la timeline propose un repli honnête et les chaînes restent regardables en direct', () => {
  const f = guideFixture(); f.app.S.cfg.xml = ''; f.app.S.epg = {};
  f.app.play('b', true); f.app.openPlayerGuide();
  for (const c of f.app.S.channels) {
    assert.deepEqual(Array.from(f.app.guidePrograms(c)), []);
    const markup = f.app.guideTrackHtml(c); assert.match(markup, /Programme (?:non disponible|indisponible)/i);
    assert.doesNotMatch(markup, /data-start="\d+"|https?:\/\//);
  }
  const before = playbackSnapshot(f);
  f.click(f.guideButton('details', 'a'));
  assert.equal(f.app.S.guideDetailId, 'a'); assert.equal(f.app.S.guideOpen, true); assertSamePlayback(f, before);
  assert.match(f.nodes.pgdetailnow.textContent, /Programme (?:non disponible|indisponible)/i);
  assert.equal(f.nodes.pgwatch.getAttribute('data-id'), 'a'); f.click(f.nodes.pgwatch);
  assert.equal(f.app.S.cur.id, 'a'); assert.equal(f.video.src, 'a.mp4'); assert.equal(f.app.S.guideOpen, false);
});

test('Le guide comporte un aperçu transparent, des fiches à droite et une grille horaire conservée', () => {
  const f = guideFixture(); f.app.play('b', true); f.app.openPlayerGuide(); f.click(f.guideButton('sort'));
  const markup = f.nodes.plguidebody.innerHTML;
  for (const id of ['pgair', 'pgdetailchannel', 'pgdetailnow', 'pgdetailnext', 'pgdetailmeta', 'pgdetailnextmeta', 'pgdetaildesc', 'pgdetailbar', 'pgwatch', 'pglist', 'pggridhead', 'pgcorner']) {
    assert.equal(Array.from(markup.matchAll(new RegExp('id="' + id + '"', 'g'))).length, 1, id);
  }
  assert.match(markup, /class="[^"]*pg-ruler/); assert.match(markup, /class="[^"]*pg-track/);
  assert.match(markup, /data-pg="earlier"/); assert.match(markup, /data-pg="later"/); assert.match(markup, /data-pg="now"/);
  for (const row of f.nodes.pglist.querySelectorAll('[data-guide-row]')) {
    for (const action of ['play', 'fav', 'up', 'down']) assert.ok(row.querySelector('[data-pg="' + action + '"]'), action);
    assert.ok(row.querySelector('.pg-track')); assert.ok(row.querySelector('.pg-now')); assert.ok(row.querySelector('.pg-next'));
  }
});

test('La fiche initiale sélectionne la chaîne courante avec ses vrais programmes maintenant et ensuite', () => {
  const f = guideFixture(), c = f.app.S.channels[1];
  const p = program(GUIDE_TEST_NOW - 600000, GUIDE_TEST_NOW + 600000, 'Direct B', 'Synopsis B'),
    next = program(GUIDE_TEST_NOW + 600000, GUIDE_TEST_NOW + 1800000, 'Ensuite B', 'Synopsis suite');
  f.app.S.epg[c.tvg] = [p, next]; f.app.play('b', true); f.app.openPlayerGuide();
  assert.equal(f.app.S.guideDetailId, 'b'); assert.match(f.nodes.pgdetailchannel.textContent, /Chaîne B/);
  assert.match(f.nodes.pgdetailnow.textContent, /Direct B/); assert.match(f.nodes.pgdetailnext.textContent, /Ensuite B/);
  assert.match(f.nodes.pgdetaildesc.textContent, /Synopsis B/);
  assert.match(f.nodes.pgdetailmeta.textContent, /\d\d:\d\d/); assert.match(f.nodes.pgdetailnextmeta.textContent, /\d\d:\d\d/);
  assert.equal(parseFloat(f.nodes.pgdetailbar.style.width), 50);
  assert.equal(f.nodes.pgwatch.getAttribute('data-pg'), 'play'); assert.equal(f.nodes.pgwatch.getAttribute('data-id'), 'b');
});

test('Sélectionner un programme futur change la fiche, pas la lecture ni les URLs de la chaîne', () => {
  const f = guideFixture(), c = f.app.S.channels[0];
  const p = program(GUIDE_TEST_NOW - 600000, GUIDE_TEST_NOW + 600000, 'Direct A', 'Direct réel'),
    future = program(GUIDE_TEST_NOW + 3600000, GUIDE_TEST_NOW + 5400000, 'Film futur', 'Synopsis du futur');
  f.app.S.epg[c.tvg] = [p, future]; f.app.play('b', true); f.app.openPlayerGuide();
  const before = playbackSnapshot(f), urls = f.app.S.channels.map(c => c.url);
  const cell = selectProgramme(f, 'a', future);
  assert.equal(f.app.S.guideDetailId, 'a'); assert.match(f.nodes.pgdetailnow.textContent, /Film futur/);
  assert.match(f.nodes.pgdetaildesc.textContent, /Synopsis du futur/); assert.equal(parseFloat(f.nodes.pgdetailbar.style.width), 0);
  assert.equal(f.nodes.pgwatch.getAttribute('data-id'), 'a'); assert.equal(f.app.S.guideOpen, true);
  assertSamePlayback(f, before); assert.deepEqual(f.app.S.channels.map(c => c.url), urls);
  assert.doesNotMatch(cell.innerHTML, /\.m3u8|\.mp4|catchup|timeshift/i);
});

test('OK sur une cellule details ne lit rien ; pgwatch lit la chaîne DIRECT dans la file filtrée', () => {
  const f = guideFixture(); configureGroups(f); f.app.S.fav = ['a', 'c'];
  const future = program(GUIDE_TEST_NOW + 3600000, GUIDE_TEST_NOW + 5400000, 'Programme futur C', 'Détail futur');
  f.app.S.epg.test2 = [future]; f.app.play('b', true); f.app.openPlayerGuide(); filterGuide(f, 'fav');
  f.input(f.nodes.pgsearch, 'Actualités');
  const cell = programmeButton(f, 'c', future.s); assert.ok(cell); cell.focus(); const before = playbackSnapshot(f);
  const e = f.key('Enter'); assert.ok(e.prevented && e.stopped); assert.equal(f.app.S.guideOpen, true); assertSamePlayback(f, before);
  assert.match(f.nodes.pgdetailnow.textContent, /Programme futur C/); assert.equal(f.nodes.pgwatch.getAttribute('data-id'), 'c');
  const watch = f.nodes.pgwatch; watch.focus(); f.key('Enter');
  assert.equal(f.app.S.cur.id, 'c'); assert.equal(f.video.src, 'c.mp4'); assert.equal(f.app.S.cur.url, 'c.mp4');
  assert.equal(f.app.S.guideOpen, false); assert.deepEqual(f.queue(), ['a', 'c']); assert.equal(f.app.S.zapIndex, 1);
});

test('Un programme sélectionné invalide ou une chaîne absente ne fabrique jamais de flux', () => {
  const f = guideFixture(); f.app.play('b', true); f.app.openPlayerGuide(); const before = playbackSnapshot(f);
  for (const [id, start] of [['absent', GUIDE_TEST_NOW], ['a', 'pas une date'], ['a', GUIDE_TEST_NOW + 12345]]) {
    f.click(f.guideButton('details', id, { 'data-start': String(start), 'data-url': 'invented-future.mp4' }));
    assertSamePlayback(f, before); assert.equal(f.app.S.guideOpen, true);
  }
  f.click(f.guideButton('play', 'absent')); assertSamePlayback(f, before);
});

test('layoutGuideVideo positionne la même vidéo sur pgair et fermeture rétablit le plein cadre', () => {
  const f = guideFixture({ urls: ['a.m3u8', 'b.m3u8', 'c.m3u8'] }); f.app.play('b', true);
  const video = f.video, before = playbackSnapshot(f); f.app.openPlayerGuide();
  assert.equal(f.nodes.vid, video); assert.equal(f.nodes.pl.classList.contains('guide-active'), true);
  f.nodes.pl.rect = { left: 20, top: 30, right: 1300, bottom: 830, width: 1280, height: 800 };
  f.nodes.pgair.rect = { left: 100, top: 150, right: 580, bottom: 420, width: 480, height: 270 };
  f.app.layoutGuideVideo();
  assert.ok(['absolute', 'fixed'].includes(video.style.position));
  const origin = video.style.position === 'fixed' ? { left: 0, top: 0 } : f.nodes.pl.rect;
  assert.equal(parseFloat(video.style.left), 100 - origin.left); assert.equal(parseFloat(video.style.top), 150 - origin.top);
  assert.equal(parseFloat(video.style.width), 480); assert.equal(parseFloat(video.style.height), 270); assertSamePlayback(f, before);
  f.app.closePlayerGuide(); assert.equal(f.nodes.pl.classList.contains('guide-active'), false);
  for (const prop of ['position', 'left', 'top', 'width', 'height']) assert.ok(!video.style[prop], prop + ' nettoyé');
  assertSamePlayback(f, before);
});

test('Le recalage de l’aperçu après changement de géométrie et resize conserve flux et callbacks', () => {
  const f = guideFixture(); f.app.play('b', true); f.app.openPlayerGuide(); const before = playbackSnapshot(f);
  f.nodes.pgair.rect = { left: 240, top: 80, right: 800, bottom: 395, width: 560, height: 315 };
  f.app.layoutGuideVideo(); assert.equal(parseFloat(f.video.style.width), 560); assert.equal(parseFloat(f.video.style.height), 315);
  f.nodes.pgair.rect = { left: 120, top: 60, right: 520, bottom: 285, width: 400, height: 225 };
  f.resize(); assert.equal(parseFloat(f.video.style.width), 400); assert.equal(parseFloat(f.video.style.height), 225);
  assertSamePlayback(f, before);
  f.app.closePlayerGuide(); f.resize(); assert.ok(!f.video.style.position); assertSamePlayback(f, before);
});

test('Les actions earlier/later/now ne déplacent que le scroll horizontal de pglist', () => {
  const f = guideFixture(); f.app.play('b', true); f.app.openPlayerGuide();
  const before = playbackSnapshot(f), focus = f.doc.activeElement, scrolls = f.scrolls(), list = f.nodes.pglist;
  list.clientWidth = 600; list.scrollWidth = 2000; list.scrollLeft = 600; list.scrollTop = 123;
  f.click(f.guideButton('earlier')); assert.ok(list.scrollLeft < 600); const earlier = list.scrollLeft;
  f.click(f.guideButton('later')); assert.ok(list.scrollLeft > earlier);
  list.scrollLeft = 1400; f.click(f.guideButton('now')); assert.ok(list.scrollLeft < 1400 && list.scrollLeft >= 0);
  assert.equal(list.scrollTop, 123); assert.equal(f.nodes.pglist, list); assert.equal(f.doc.activeElement, focus);
  assert.equal(f.scrolls(), scrolls); assertSamePlayback(f, before);
});

test('revealGuideControl protège l’en-tête et la colonne épinglés, et révèle les cellules horizontalement', () => {
  const f = guideFixture(); const p = program(GUIDE_TEST_NOW, GUIDE_TEST_NOW + 3600000);
  f.app.S.epg.test1 = [p]; f.app.play('b', true); f.app.openPlayerGuide(); const before = playbackSnapshot(f), list = f.nodes.pglist;
  list.rect = { left: 0, top: 100, right: 600, bottom: 400, width: 600, height: 300 };
  f.nodes.pggridhead.rect = { left: 0, top: 100, right: 600, bottom: 140, width: 600, height: 40 };
  f.nodes.pgcorner.rect = { left: 0, top: 100, right: 180, bottom: 140, width: 180, height: 40 };
  const cell = programmeButton(f, 'b', p.s); assert.ok(cell); list.scrollLeft = 500; list.scrollTop = 200;
  cell.rect = { left: 30, top: 110, right: 90, bottom: 135, width: 60, height: 25 };
  f.app.revealGuideControl(cell); assert.ok(list.scrollLeft < 500, 'cellule retirée de derrière la colonne');
  assert.ok(list.scrollTop < 200, 'cellule retirée de derrière le header');
  const previousLeft = list.scrollLeft, previousTop = list.scrollTop;
  cell.rect = { left: 650, top: 410, right: 800, bottom: 450, width: 150, height: 40 };
  f.app.revealGuideControl(cell); assert.ok(list.scrollLeft > previousLeft); assert.ok(list.scrollTop > previousTop);
  const rowButton = list.querySelector('[data-pg="fav"][data-id="b"]');
  rowButton.rect = { left: 0, top: 160, right: 50, bottom: 200, width: 50, height: 40 };
  const left = list.scrollLeft; f.app.revealGuideControl(rowButton); assert.equal(list.scrollLeft, left, 'colonne fixe non défilée');
  assertSamePlayback(f, before);
});

test('Le rerendu restaure le programme par id+start même si les titres sont identiques', () => {
  const f = guideFixture(), a = program(GUIDE_TEST_NOW, GUIDE_TEST_NOW + 1800000, 'Même titre'),
    b = program(GUIDE_TEST_NOW + 1800000, GUIDE_TEST_NOW + 3600000, 'Même titre');
  f.app.S.epg.test1 = [a, b]; f.app.play('b', true); f.app.openPlayerGuide();
  const old = programmeButton(f, 'b', b.s); old.focus(); f.nodes.pglist.scrollTop = 123; f.nodes.pglist.scrollLeft = 345;
  const before = playbackSnapshot(f); f.app.renderPlayerGuide(); const focus = f.doc.activeElement;
  assert.notEqual(focus, old); assert.ok(f.nodes.pglist.contains(focus)); assert.equal(focus.getAttribute('data-pg'), 'details');
  assert.equal(focus.getAttribute('data-id'), 'b'); assert.equal(focus.getAttribute('data-start'), String(b.s));
  assert.equal(f.nodes.pglist.scrollTop, 123); assert.equal(f.nodes.pglist.scrollLeft, 345); assertSamePlayback(f, before);
});

test('updatePlayerGuide actualise progression et cellule active sans rerendre le corps, ni perdre le focus programme', () => {
  const f = guideFixture(), a = program(GUIDE_TEST_NOW - 60000, GUIDE_TEST_NOW + 60000, 'Direct court'),
    b = program(GUIDE_TEST_NOW + 60000, GUIDE_TEST_NOW + 1800000, 'La suite');
  f.app.S.epg.test1 = [a, b]; f.app.play('b', true); f.app.openPlayerGuide(); selectProgramme(f, 'b', a);
  const cell = programmeButton(f, 'b', b.s); cell.focus(); const body = f.nodes.plguidebody.innerHTML, list = f.nodes.pglist, track = cell.parentNode;
  const trackMarkup = track.innerHTML, before = playbackSnapshot(f); list.scrollTop = 67; list.scrollLeft = 321;
  f.advance(61000); f.app.updatePlayerGuide();
  assert.equal(f.nodes.plguidebody.innerHTML, body); assert.equal(f.nodes.pglist, list); assert.equal(track.innerHTML, trackMarkup);
  assert.equal(f.doc.activeElement, cell); assert.equal(list.scrollTop, 67); assert.equal(list.scrollLeft, 321);
  assert.equal(programmeButton(f, 'b', a.s).classList.contains('on'), false);
  assert.equal(programmeButton(f, 'b', b.s).classList.contains('on'), true);
  assert.match(list.querySelector('[data-guide-row="b"]').querySelector('.pg-now').textContent, /La suite/);
  assert.equal(parseFloat(f.nodes.pgdetailbar.style.width), 100);
  // Le timer OSD peut expirer : on vérifie ici les propriétés du flux, pas sa minuterie cosmétique.
  const after = playbackSnapshot(f); assert.equal(after.tok, before.tok); assert.equal(after.src, before.src);
  assert.equal(after.plays, before.plays); assert.equal(after.loads, before.loads); assert.equal(after.hls, before.hls);
});

test('Un nouveau map XMLTV peut remplacer les tracks sans perdre id+start, scroll ou lecteur', () => {
  const f = guideFixture(), a = program(GUIDE_TEST_NOW, GUIDE_TEST_NOW + 1800000, 'Titre initial'),
    b = program(GUIDE_TEST_NOW + 1800000, GUIDE_TEST_NOW + 3600000, 'Titre initial');
  f.app.S.epg.test1 = [a, b]; f.app.play('b', true); f.app.openPlayerGuide();
  const old = programmeButton(f, 'b', b.s); old.focus(); const list = f.nodes.pglist, body = f.nodes.plguidebody.innerHTML;
  list.scrollTop = 87; list.scrollLeft = 234; const before = playbackSnapshot(f);
  f.app.S.epg = { test1: [{ ...a, t: 'Titre actualisé A' }, { ...b, t: 'Titre actualisé B' }] }; f.app.updatePlayerGuide();
  assert.equal(f.nodes.plguidebody.innerHTML, body); assert.equal(f.nodes.pglist, list);
  const current = f.doc.activeElement; assert.ok(list.contains(current)); assert.equal(current.getAttribute('data-id'), 'b');
  assert.equal(current.getAttribute('data-start'), String(b.s)); assert.match(current.textContent, /Titre actualisé B/);
  assert.equal(list.scrollTop, 87); assert.equal(list.scrollLeft, 234); assertSamePlayback(f, before);
});

test('Les programmes très courts gardent une largeur positive à l’intérieur du clipping horaire', () => {
  const f = guideFixture(), w = windowOf(f), c = f.app.S.channels[0];
  const p = program(w.t1 - 1000, w.t1 + 1000, 'Une seconde visible'); f.app.S.epg[c.tvg] = [p];
  const item = f.app.guidePrograms(c)[0], markup = f.app.guideTrackHtml(c);
  const style = markup.match(/style="left:([\d.]+)rem;width:([\d.]+)rem"/); assert.ok(style);
  const left = Number(style[1]), width = Number(style[2]);
  assert.ok(width > 0 && width <= item.width); assert.equal(left, item.left);
  assert.ok(left + width <= f.app.guideWidth());
});

test('Un programme plus large que la zone utile est aligné après la colonne épinglée sans oscillation', () => {
  const f = guideFixture(), p = program(GUIDE_TEST_NOW, GUIDE_TEST_NOW + 4 * 3600000, 'Long programme');
  f.app.S.epg.test1 = [p]; f.app.play('b', true); f.app.openPlayerGuide();
  const list = f.nodes.pglist, cell = programmeButton(f, 'b', p.s), before = playbackSnapshot(f);
  list.rect = { left: 0, top: 100, right: 600, bottom: 400, width: 600, height: 300 };
  f.nodes.pgcorner.rect = { left: 0, top: 100, right: 180, bottom: 140, width: 180, height: 40 };
  list.scrollLeft = 200;
  cell.getBoundingClientRect = () => ({ left: 450 - list.scrollLeft, right: 1450 - list.scrollLeft,
    top: 160, bottom: 200, width: 1000, height: 40 });
  f.app.revealGuideControl(cell); assert.equal(cell.getBoundingClientRect().left, 188, 'colonne + marge de sécurité 8 px');
  const scroll = list.scrollLeft; f.app.revealGuideControl(cell); assert.equal(list.scrollLeft, scroll);
  assertSamePlayback(f, before);
});

test('layoutGuideVideo restaure exactement les six styles préexistants, même après plusieurs recalages', () => {
  const f = guideFixture(); f.app.play('b', true);
  const styles = { position: 'relative', left: '2px', top: '3px', width: '96%', height: '95%', borderRadius: '4px' };
  Object.assign(f.video.style, styles); const before = playbackSnapshot(f); f.app.openPlayerGuide();
  for (const width of [320, 480, 640]) {
    f.nodes.pgair.rect = { left: 70, top: 90, right: 70 + width, bottom: 270, width, height: 180 };
    f.app.layoutGuideVideo(); assert.equal(parseFloat(f.video.style.width), width);
  }
  f.app.closePlayerGuide(false);
  for (const [key, value] of Object.entries(styles)) assert.equal(f.video.style[key], value, key);
  assert.equal(f.app.S.guideVideoStyle, null); assertSamePlayback(f, before);
});

test('focusin sur programme affiche ses détails, puis focus chaîne retrouve les vrais now/next sans lecture', () => {
  const f = guideFixture(), current = program(GUIDE_TEST_NOW - 600000, GUIDE_TEST_NOW + 600000, 'À l’antenne A'),
    next = program(GUIDE_TEST_NOW + 600000, GUIDE_TEST_NOW + 1800000, 'Prochain A'),
    future = program(GUIDE_TEST_NOW + 3600000, GUIDE_TEST_NOW + 5400000, 'Futur A');
  f.app.S.epg.test0 = [current, next, future]; f.app.play('b', true); f.app.openPlayerGuide();
  const before = playbackSnapshot(f), cell = programmeButton(f, 'a', future.s); cell.focus(); f.emit('focusin', cell);
  assert.equal(f.app.S.guideDetailId, 'a'); assert.equal(f.app.S.guideProgramStart, future.s);
  assert.match(f.nodes.pgdetailnow.textContent, /Futur A/); assertSamePlayback(f, before);
  const channel = f.nodes.pglist.querySelector('[data-pg="play"][data-id="a"]'); channel.focus(); f.emit('focusin', channel);
  assert.equal(f.app.S.guideProgramStart, null); assert.match(f.nodes.pgdetailnow.textContent, /À l’antenne A/);
  assert.match(f.nodes.pgdetailnext.textContent, /Prochain A/); assertSamePlayback(f, before);
});

test('Un résultat de recherche vide désactive pgwatch et interdit une lecture hors de la file filtrée', () => {
  const f = guideFixture(); f.app.play('b', true); f.app.openPlayerGuide(); const before = playbackSnapshot(f);
  f.nodes.pgsearch.focus(); f.input(f.nodes.pgsearch, 'Aucun résultat');
  assert.deepEqual(idsOf(f.app.guideChannels()), []); assert.equal(f.nodes.pgwatch.disabled, true);
  assert.match(guideMarkup(f), /Aucune chaîne trouvée/); f.click(f.nodes.pgwatch);
  assert.equal(f.app.S.guideOpen, true); assertSamePlayback(f, before);
});

test('La recherche est gardée à la fermeture du guide mais remise à zéro par une nouvelle playlist', async () => {
  const f = guideFixture(); f.app.play('b', true); f.app.openPlayerGuide(); f.nodes.pgsearch.focus();
  f.input(f.nodes.pgsearch, '102'); f.app.closePlayerGuide(); assert.equal(f.app.S.guideSearch, '102');
  f.app.openPlayerGuide(); assert.equal(f.nodes.pgsearch.value, '102'); assert.deepEqual(idsOf(f.app.guideChannels()), ['b']);
  f.app.S.cfg = { m3u: 'https://test.local/new.m3u', xml: '', proxy: '' };
  f.context.fetch = () => Promise.resolve({ ok: true, text: () => Promise.resolve('#EXTM3U\n#EXTINF:-1,Nouvelle chaîne\nhttps://test.local/new.mp4\n') });
  await f.app.loadPlaylist(); assert.equal(f.app.S.guideSearch, ''); assert.equal(f.app.S.guideOpen, false);
});

test('Screen ne classe jamais la racine HTML et les clics hors dialogue restent sans effet', () => {
  const f = guideFixture(); f.doc.documentElement.className = 'root-original';
  f.app.setScreenMode('phone'); assert.equal(f.doc.documentElement.className, 'root-original');
  assert.equal(f.doc.documentElement.getAttribute('aria-pressed'), null);
  f.app.play('b', true); f.app.openPlayerGuide(); const before = playbackSnapshot(f), mode = f.app.S.screenMode;
  f.click(f.topScreenControls.find(b => b.getAttribute('data-screen') === 'desktop'));
  assert.equal(f.app.S.screenMode, mode); f.click(f.doc.documentElement); assert.equal(f.app.S.screenMode, mode);
  assert.equal(f.doc.documentElement.className, 'root-original'); assertSamePlayback(f, before);
});

test('Les douze graduations de trente minutes couvrent la fenêtre de six heures', () => {
  const f = guideFixture(); f.app.play('b', true); f.app.openPlayerGuide();
  const w = f.app.PG_WINDOW, expected = Array.from({ length: 12 }, (_, i) => i * 30 * w.PX);
  const markup = f.nodes.plguidebody.innerHTML;
  const ticks = Array.from(markup.matchAll(/class="pg-tick" style="left:([\d.]+)rem"/g), m => Number(m[1]));
  assert.deepEqual(ticks, expected);
});

test('Backspace 8 dans pgsearch reste natif, conserve le guide, et la saisie suivante actualise le filtre', () => {
  const f = guideFixture(); f.app.play('b', true); f.app.openPlayerGuide(); f.nodes.pgsearch.focus();
  f.input(f.nodes.pgsearch, '102'); const before = playbackSnapshot(f), field = f.nodes.pgsearch;
  for (const [key, code] of [['Backspace', 8], ['', 8], ['Unidentified', 8]]) {
    const event = f.key(key, code); assert.equal(event.prevented, false); assert.equal(event.stopped, false);
    assert.equal(f.app.S.guideOpen, true); assert.equal(f.doc.activeElement, field); assertSamePlayback(f, before);
  }
  f.input(field, '10'); assert.deepEqual(idsOf(f.app.guideChannels()), ['a', 'b', 'c']);
  assert.equal(f.app.S.guideOpen, true); assert.equal(f.doc.activeElement, f.nodes.pgsearch); assertSamePlayback(f, before);
  const close = f.key('Escape'); assert.ok(close.prevented && close.stopped); assert.equal(f.app.S.guideOpen, false);
  assertSamePlayback(f, before);
});
test('Contrat CSS statique non visuel : max-height 560px compacte tous les profils, y compris Smart TV', () => {
  // Contrat de source uniquement : aucun style calculé, navigateur ou rendu à 375 px.
  const css = Array.from(html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi), m => m[1])
    .join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  const media = /@media\s*\(\s*max-height\s*:\s*560px\s*\)\s*\{/i.exec(css);
  assert.ok(media, 'media query de faible hauteur présente dans les balises style');
  const start = media.index + media[0].length;
  let end = start, depth = 1;
  for (; end < css.length && depth; end++) {
    if (css[end] === '{') depth++;
    else if (css[end] === '}') depth--;
  }
  assert.equal(depth, 0, 'bloc media complet extrait par accolades équilibrées');
  const rules = new Map();
  const normalize = selector => selector
    .replace(/\[data-screen\s*=\s*(['"]?)smarttv\1\s*\]/g, '[data-screen=smarttv]')
    .replace(/\s+/g, ' ').trim();
  for (const [, selectors, declarations] of css.slice(start, end - 1).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    for (const selector of selectors.split(',')) {
      const key = normalize(selector), properties = rules.get(key) || new Map();
      for (const declaration of declarations.split(';')) {
        const colon = declaration.indexOf(':');
        if (colon >= 0) properties.set(declaration.slice(0, colon).trim().toLowerCase(), declaration.slice(colon + 1).trim());
      }
      rules.set(key, properties);
    }
  }
  function dimensions(selector, property, unit) {
    const value = rules.get(selector)?.get(property);
    assert.ok(value, selector + ' possède ' + property + ' dans ce media');
    return value.split(/\s+/).map(part => {
      const dimension = new RegExp('^([0-9]*\\.?[0-9]+)' + unit + '$', 'i').exec(part);
      assert.ok(dimension, selector + ' : ' + property + ' exprimé en ' + unit);
      return Number(dimension[1]);
    });
  }
  assert.deepEqual(dimensions('html[data-screen]', 'font-size', 'px'), [14]);
  assert.deepEqual(dimensions('html[data-screen=smarttv] .pg-btn', 'min-height', 'rem'), [1.8]);
  assert.deepEqual(dimensions('.screen-choice', 'padding', 'rem'), [0.25, 0.45]);
  assert.deepEqual(dimensions('html[data-screen=smarttv] .screen-choice', 'padding', 'rem'), [0.25, 0.5]);
  assert.deepEqual(dimensions('.pg-list', 'min-height', 'rem'), [4]);
});

test('updatePlayerGuide renouvelle à n >= t1 le coin horaire, la règle et tous les tracks sans changer file ni flux', () => {
  const halfHour = 1800000, hour = 3600000;
  const formatTime = ms => {
    const d = new Date(ms);
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  };
  for (const offset of [0, 60000]) {
    const f = guideFixture({ urls: ['a.m3u8', 'b.m3u8', 'c.m3u8'] });
    let clock = GUIDE_TEST_NOW;
    // La Date du VM seule est pilotée : pas d'expiration des timers de flux/OSD.
    f.context.Date = class extends Date {
      constructor(...args) { super(...(args.length ? args : [clock])); }
      static now() { return clock; }
    };
    const oldWindow = { ...windowOf(f) };
    for (const c of f.app.S.channels) f.app.S.epg[c.tvg] = [
      program(oldWindow.t0, oldWindow.t0 + hour, 'Ancien créneau ' + c.id),
      program(oldWindow.t1, oldWindow.t1 + hour, 'Nouveau créneau ' + c.id)
    ];
    f.app.play('b', true); f.media[0].emit('manifest'); f.video.onplaying();
    f.app.openPlayerGuide();
    const list = f.nodes.pglist, corner = f.nodes.pgcorner, ruler = list.querySelector('.pg-ruler');
    const body = f.nodes.plguidebody.innerHTML, before = playbackSnapshot(f), queue = f.app.S.zapQueue;
    const tracks = list.querySelectorAll('.pg-track'), oldTracks = tracks.map(track => track.innerHTML);
    const epg = f.app.S.epg;
    // Le faux DOM ne parse pas ces libellés : initialisation depuis le vrai rendu applicatif.
    const cornerMarkup = /<div\b[^>]*\bid="pgcorner"[^>]*>([^<]*)<\/div>/.exec(body);
    const rulerMarkup = /<div\b[^>]*\bclass="pg-ruler"[^>]*>([\s\S]*?)<\/div>/.exec(body);
    assert.ok(cornerMarkup); assert.ok(rulerMarkup); assert.equal(tracks.length, 3);
    corner.textContent = cornerMarkup[1]; ruler.innerHTML = rulerMarkup[1];
    const oldCorner = corner.textContent, oldRuler = ruler.innerHTML;
    assert.equal(oldCorner, 'Chaînes · ' + formatTime(oldWindow.t0) + ' — ' + formatTime(oldWindow.t1));
    assert.equal(f.app.S.guideEpgMap, epg);

    clock = oldWindow.t1 - 1; f.app.updatePlayerGuide();
    assert.equal(f.app.PG_WINDOW.t0, oldWindow.t0); assert.equal(f.app.PG_WINDOW.t1, oldWindow.t1);
    assert.equal(corner.textContent, oldCorner); assert.equal(ruler.innerHTML, oldRuler);
    assert.deepEqual(tracks.map(track => track.innerHTML), oldTracks); assertSamePlayback(f, before);

    clock = oldWindow.t1 + offset; f.app.updatePlayerGuide();
    const shifted = clock - halfHour, newT0 = shifted - shifted % halfHour, newT1 = newT0 + 6 * hour;
    assert.equal(f.app.PG_WINDOW.t0, newT0); assert.equal(f.app.PG_WINDOW.t1, newT1);
    assert.notEqual(newT0, oldWindow.t0);
    assert.equal(corner.textContent, 'Chaînes · ' + formatTime(newT0) + ' — ' + formatTime(newT1));
    assert.notEqual(corner.textContent, oldCorner); assert.notEqual(ruler.innerHTML, oldRuler);
    const ticks = Array.from(ruler.innerHTML.matchAll(/<span\b([^>]*)>([^<]*)<\/span>/g))
      .filter(([, attrs]) => /\bclass="pg-tick"/.test(attrs));
    assert.equal(ticks.length, 12);
    for (const [i, [, attrs, label]] of ticks.entries()) {
      assert.equal(label, formatTime(newT0 + i * halfHour));
      const left = /\bleft\s*:\s*([\d.]+)rem/.exec(attrs); assert.ok(left);
      assert.equal(Number(left[1]), i * 30 * oldWindow.PX);
    }
    for (const [i, track] of tracks.entries()) {
      assert.notEqual(track.innerHTML, oldTracks[i], 'track réactualisé : ' + track.getAttribute('data-track-id'));
      const cells = track.querySelectorAll('[data-start]'); assert.equal(cells.length, 1);
      assert.equal(cells[0].getAttribute('data-start'), String(oldWindow.t1));
      assert.equal(cells[0].textContent, 'Nouveau créneau ' + track.getAttribute('data-track-id'));
      assert.equal(parseFloat(cells[0].style.left), (oldWindow.t1 - newT0) / 60000 * oldWindow.PX);
    }
    assert.equal(f.nodes.plguidebody.innerHTML, body); assert.equal(f.nodes.pglist, list);
    assert.equal(f.app.S.epg, epg); assert.equal(f.app.S.zapQueue, queue);
    assertSamePlayback(f, before, 'file, lecteur HLS, callbacks et flux conservés au renouvellement');
  }
});
