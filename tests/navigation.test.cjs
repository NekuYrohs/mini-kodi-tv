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
const playerToolbarMarkup = html.match(/<div\b([^>]*\bid="plactions"[^>]*)>([\s\S]*?)<\/div>/);
assert.ok(playerToolbarMarkup, 'barre du lecteur présente dans le vrai HTML');
function markupAttributes(markup) {
  return Object.fromEntries(Array.from(markup.matchAll(/([:\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g),
    ([, name, doubleQuoted, singleQuoted, unquoted]) => [name, doubleQuoted ?? singleQuoted ?? unquoted ?? '']));
}
const crtScript = fs.readFileSync(path.join(root, 'crt-packs.js'), 'utf8');
const scriptStart = html.lastIndexOf('<script>') + '<script>'.length;
const script = html.slice(scriptStart, html.indexOf('</script>', scriptStart));
const bootMarker = '/* ---------- démarrage ---------- */';
assert.ok(script.includes(bootMarker));
const instrumented = script.slice(0, script.indexOf(bootMarker)) + '\n' +
  (script.match(/window\.addEventListener\('resize',[^\n]+/) || [''])[0] + '\n' +
  'globalThis.__test={S:S,CRT:CRT,play:play,zap:zap,closePlayer:closePlayer,attach:attach,' +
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
  'normalizeBvm:typeof normalizeBvm==="function"?normalizeBvm:undefined,' +
  'channelQuality:typeof channelQuality==="function"?channelQuality:undefined,' +
  'scanActive:typeof scanActive==="function"?scanActive:undefined,' +
  'applyBvm:typeof applyBvm==="function"?applyBvm:undefined,' +
  'layoutBvm:typeof layoutBvm==="function"?layoutBvm:undefined,' +
  'setBvmOption:typeof setBvmOption==="function"?setBvmOption:undefined,' +
  'bvmAction:typeof bvmAction==="function"?bvmAction:undefined,' +
  'digitKey:typeof digitKey==="function"?digitKey:undefined,' +
  'numberInput:typeof numberInput==="function"?numberInput:undefined,' +
  'cancelNumber:typeof cancelNumber==="function"?cancelNumber:undefined,' +
  'commitNumber:typeof commitNumber==="function"?commitNumber:undefined,' +
  'showPlayerActions:typeof showPlayerActions==="function"?showPlayerActions:undefined,' +
  'hidePlayerActions:typeof hidePlayerActions==="function"?hidePlayerActions:undefined,' +
  'PG_WINDOW:typeof PG_WINDOW!=="undefined"?PG_WINDOW:typeof PG!=="undefined"?PG:undefined};\n})();';

function fixture(options = {}) {
  const { urls = ['a.mp4', 'b.mp4', 'c.mp4'], order = ['c', 'b', 'c', 'a', 'b'], stored = {},
    width = 1280, userAgent = 'Test desktop', tizen = false, now = Date.now() } = options;
  // Les tests antérieurs gardent intentionnellement leur mode de raccourcis 0/1/2.
  // undefined explicite supprime l’injection et teste le vrai défaut applicatif.
  const numeric = Object.hasOwn(options, 'numeric') ? options.numeric : false;
  const bvm = Object.hasOwn(options, 'bvm') ? options.bvm : false;
  const listeners = {}, timers = new Map(), nodes = {}, media = [], scripts = [], storage = new Map(Object.entries(stored));
  if (!storage.has('mkt.numeric') && numeric !== undefined) storage.set('mkt.numeric', JSON.stringify(numeric));
  if (!storage.has('mkt.bvm') && bvm !== undefined) storage.set('mkt.bvm', JSON.stringify(typeof bvm === 'object' ? bvm : { enabled: bvm }));
  let time = 0, serial = 0, scrolls = 0, exits = 0;
  let app;
  const doc = { activeElement: null, fullscreenElement: null, hidden: false, visibilityState: 'visible', menus: [], nav: [], rendered: [], guideControls: [] };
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
      selectionStart: 0, selectionEnd: 0, selectionDirection: 'none', rect: null, isContentEditable: false,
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
  for (const id of ['pl', 'vid', 'plinfo', 'plnum', 'plname', 'plfav', 'plpos', 'plstatus', 'plloading', 'plerr', 'plerrmsg', 'plnow', 'plnext', 'plbar', 'toast', 'app', 'shell', 'plguide', 'plguidebody',
    'bvmframe', 'bvmbezel', 'bvmpanel', 'bvmfx', 'bvmscan', 'bvmgrille', 'bvmdemo', 'bvmblack', 'bvmosd', 'bvmnumber', 'bvmchannel', 'bvmquality', 'bvmscanstate', 'plactions']) {
    nodes[id] = element(id);
  }
  for (const id of ['crtframe', 'crteffects', 'crtscan', 'crtmask', 'crtglare', 'crttally', 'crtlabel',
    'crtmodelabel', 'crtinputname', 'crtmenu', 'crtchoices', 'crtintensity', 'crtcurrent', 'crtstatus', 'clock', 'screens']) nodes[id] = element(id);
  for (const [name, value] of Object.entries(markupAttributes(playerToolbarMarkup[1]))) nodes.plactions.setAttribute(name, value);
  // Comme le vrai DOM, hidden=false retire l’attribut : closest('[hidden]') reste fiable pour CRT.
  let toolbarHidden = nodes.plactions.hasAttribute('hidden');
  Object.defineProperty(nodes.plactions, 'hidden', {
    get() { return toolbarHidden; },
    set(value) {
      toolbarHidden = !!value;
      if (toolbarHidden) this.attrs.hidden = ''; else delete this.attrs.hidden;
    }
  });
  nodes.crtframe.className = 'crt-frame'; nodes.crteffects.className = 'crt-effects';
  nodes.crtmenu.className = 'crt-menu'; nodes.crtchoices.className = 'crt-choices';
  nodes.crtframe.hidden = nodes.crteffects.hidden = nodes.crtmenu.hidden = true;
  for (const [key, value] of Object.entries({ role: 'dialog', 'data-player-menu': '', 'aria-modal': 'true', 'aria-hidden': 'true', tabindex: '-1' })) nodes.crtmenu.setAttribute(key, value);
  // Comme dans le HTML : le dialogue est au premier niveau, jamais enfant du lecteur.
  doc.menus.push(nodes.crtmenu);
  for (const id of ['crtframe', 'crteffects', 'plinfo']) nodes.pl.appendChild(nodes[id]);
  for (const id of ['crtscan', 'crtmask', 'crtglare']) nodes.crteffects.appendChild(nodes[id]);
  for (const id of ['crtlabel', 'crtmodelabel', 'crtinputname', 'crttally']) nodes.crtframe.appendChild(nodes[id]);
  const crtEdges = ['left', 'right', 'top', 'bottom'].map(edge => element('crt-edge-' + edge, 'DIV', { class: 'crt-edge', 'data-crt-edge': edge }));
  for (const edge of crtEdges) nodes.crtframe.appendChild(edge);
  // Option explicite : les anciens tests gardent leurs sept choix et comptes de contrôles.
  const crtPackIds = ['legacy', 'off', 'bvm32', 'bvm24', 'regie', 'megaview', 'clean'];
  if (options.crtStudioControls) crtPackIds.push('bvm20', 'pvm20', 'kv29');
  const crtPacks = crtPackIds.map((pack, i) => {
    const button = element('crt-pack-' + pack, 'BUTTON', { 'data-f': '', 'data-crt-pack': pack, class: 'crt-choice' });
    const left = 100 + i % 3 * 260, top = 180 + Math.floor(i / 3) * 80;
    button.rect = { left, top, right: left + 240, bottom: top + 60, width: 240, height: 60 };
    nodes.crtchoices.appendChild(button); return button;
  });
  const crtModes = ['wide', 'classic'].map((mode, i) => element('crt-mode-' + mode, 'BUTTON', { 'data-f': '', 'data-crt-mode': mode, class: 'crt-control' }, 460 + i * 50));
  const crtActions = ['close', 'less', 'more', 'pitch2', 'pitch3', 'mask', 'tone', 'input-sdi1', 'input-sdi2', 'input-hdmi', 'input-rgb']
    .map((action, i) => element('crt-action-' + action, 'BUTTON', { 'data-f': '', 'data-crt-action': action, class: 'crt-control' }, action === 'close' ? 100 : 560 + i * 50));
  nodes.crtmenu.appendChild(crtActions[0]); nodes.crtmenu.appendChild(nodes.crtcurrent); nodes.crtmenu.appendChild(nodes.crtchoices);
  for (const control of [...crtModes, ...crtActions.slice(1), nodes.crtintensity, nodes.crtstatus]) nodes.crtmenu.appendChild(control);
  const crtOpeners = ['top', 'player', 'guide', 'settings'].map(where => element('crt-open-' + where, 'BUTTON', { 'data-f': '', 'data-crt-open': '', class: 'crt-open' }));
  nodes.shell.appendChild(nodes.clock); nodes.shell.appendChild(nodes.screens); nodes.shell.appendChild(crtOpeners[0]);
  nodes.plactions.appendChild(crtOpeners[1]); nodes.plguide.appendChild(crtOpeners[2]); nodes.app.appendChild(crtOpeners[3]);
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
  for (const id of ['bvmframe', 'bvmfx', 'bvmdemo', 'bvmblack', 'bvmosd', 'plactions']) nodes.pl.appendChild(nodes[id]);
  nodes.bvmframe.appendChild(nodes.bvmbezel); nodes.bvmframe.appendChild(nodes.bvmpanel);
  for (const id of ['bvmscan', 'bvmgrille']) nodes.bvmfx.appendChild(nodes[id]);
  for (const id of ['bvmnumber', 'bvmchannel', 'bvmquality', 'bvmscanstate']) nodes.bvmosd.appendChild(nodes[id]);
  nodes.pl.rect = { left: 0, top: 0, right: width, bottom: 800, width, height: 800 };
  nodes.bvmbezel.rect = { left: 50, top: 40, right: width - 250, bottom: 720, width: width - 300, height: 680 };
  const crtStudioRanges = [], crtStudioValues = [], crtStudioKnobs = [];
  let crtStudioReset = null;
  if (options.crtStudioControls) {
    const panel = nodes.crtstudiopanel = element('crtstudiopanel', 'DIV', { class: 'crt-studio-panel' });
    panel.hidden = true; nodes.crtframe.appendChild(panel);
    for (const [i, [key, min, max, initial]] of [
      ['phase', -45, 45, 0], ['chroma', 0, 200, 100], ['bright', 40, 160, 100]
    ].entries()) {
      const control = element('crt-studio-control-' + key, 'DIV'); panel.appendChild(control);
      const knob = element('crt-studio-knob-' + key, 'SPAN', { 'data-crt-knob': key, 'aria-hidden': 'true' });
      const range = element('crt-studio-range-' + key, 'INPUT', { 'data-f': '', 'data-crt-studio': key,
        type: 'range', min: String(min), max: String(max), step: '1' }, 750 + i * 50);
      range.type = 'range'; range.tabIndex = 0; range.value = String(initial);
      const output = element('crt-studio-value-' + key, 'OUTPUT', { 'data-crt-studio-value': key });
      output.textContent = String(initial);
      for (const child of [knob, range, output]) control.appendChild(child);
      crtStudioKnobs.push(knob); crtStudioRanges.push(range); crtStudioValues.push(output);
    }
    crtStudioReset = element('crt-studio-reset', 'BUTTON', { 'data-f': '', 'data-crt-studio-reset': '' }, 950);
    panel.appendChild(crtStudioReset);
  }
  const bvmControls = ['format', 'scan', 'underscan', 'hv', 'blue', 'mono', 'power', 'source-live', 'source-smpte', 'source-info', 'reset', 'enabled']
    .map((action, i) => element('bvm-' + action, 'BUTTON', { 'data-f': '', 'data-bvm': action }, 100 + i * 50));
  for (const control of bvmControls) nodes.bvmpanel.appendChild(control);
  const bvmRanges = ['phase', 'chroma', 'bright', 'contrast', 'opacity', 'pitch'].map((name, i) => {
    const range = element('bvm-range-' + name, 'INPUT', { 'data-f': '', 'data-bvm-range': name, type: 'range', class: 'bvm-range' }, 750 + i * 50);
    range.type = 'range'; range.tabIndex = 0; nodes.bvmpanel.appendChild(range); return range;
  });
  // Les sept contrôles et leur ordre proviennent du vrai HTML, y compris BVM et Retour.
  // Réutiliser l’ouvreur CRT conserve son identité dans les anciens tests.
  nodes.plactions.children = [];
  const playerToolbarButtons = Array.from(playerToolbarMarkup[2].matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g),
    ([, attributes, label], i) => {
      const attrs = markupAttributes(attributes);
      const control = Object.hasOwn(attrs, 'data-crt-open') ? crtOpeners[1] :
        element('player-' + (attrs['data-player-action'] || 'bvm-' + attrs['data-bvm']), 'BUTTON', attrs, 100 + i * 50);
      for (const [name, value] of Object.entries(attrs)) control.setAttribute(name, value);
      control.textContent = label.replace(/<[^>]*>/g, '');
      nodes.plactions.appendChild(control); return control;
    });
  // Les corps historiques gardent leurs cinq doubles et le compte BVM 12+2.
  // Les nouveaux tests optent explicitement pour toute la structure HTML réelle.
  if (!options.realPlayerToolbar) {
    for (const child of nodes.plactions.children) child.parentNode = null;
    nodes.plactions.children = [];
    for (const child of [crtOpeners[1], ...playerToolbarButtons.filter(control =>
      control.hasAttribute('data-player-action') && control.getAttribute('data-player-action') !== 'back')]) nodes.plactions.appendChild(child);
  }
  const playerActions = nodes.plactions.children.filter(control => control.hasAttribute('data-player-action'));
  const guideBvmControls = ['enabled', 'scan'].map(action => element('guide-bvm-' + action, 'BUTTON', { 'data-f': '', 'data-bvm': action }));
  for (const control of guideBvmControls) nodes.plguide.appendChild(control);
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
      column.appendChild(element('pg-quality-' + c.id, 'SPAN', { class: 'quality-badge', 'data-quality': c.id }));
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
    if (/data-bvm|data-player-action|data-quality|data-crt|crt-/.test(s)) return doc.querySelectorAll(s)[0] || null;
    return null;
  };
  doc.querySelectorAll = s => {
    if (s === '#app [data-play]') return doc.rendered;
    if (s === '#shell [data-f]') return doc.nav;
    if (s === '[data-player-menu],[role="dialog"],[role="menu"]') return [...new Set([...doc.menus, nodes.crtmenu, nodes.plguide])];
    const scoped = /^(#[\w-]+)\s+(.+)$/.exec(s);
    if (scoped && nodes[scoped[1].slice(1)]) return nodes[scoped[1].slice(1)].querySelectorAll(scoped[2]);
    if (s.includes('data-pg')) return doc.guideControls.filter(el => matches(el, s));
    if (s.includes('data-screen') || s.includes('screen-choice')) return [doc.documentElement, ...topScreenControls, ...guideScreenControls].filter(el => matches(el, s));
    // Recherche générale pour les sélecteurs CRT, y compris les boutons du dialogue hors #pl.
    const roots = [doc.documentElement, nodes.shell, nodes.app, nodes.pl, nodes.crtmenu, ...doc.menus];
    return [...new Set(roots.flatMap(el => [el, ...descendants(el)]))].filter(el => matches(el, s));
  };
  doc.getElementById = id => nodes[id] || null;
  const video = nodes.vid;
  video.playCount = 0; video.pauseCount = 0; video.loadCount = 0; video.playRejections = [];
  video.videoWidth = 0; video.videoHeight = 0;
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
    getComputedStyle: () => ({ fontSize: '16px', getPropertyValue: () => '' }),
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
  if (options.crtModule !== false) vm.runInNewContext(crtScript, context, { filename: 'crt-packs.js' });
  vm.runInNewContext(instrumented, context, { filename: 'mini-kodi-tv-script.js' });
  app = context.__test;
  app.S.channels = urls.map((url, i) => ({ id: String.fromCharCode(97 + i), num: i + 101, name: 'Chaîne ' + String.fromCharCode(65 + i), group: 'TV', tvg: 'test' + i, url }));
  const qualityBadges = app.S.channels.map(c => element('home-quality-' + c.id, 'SPAN', { class: 'quality-badge', 'data-quality': c.id }));
  for (const badge of qualityBadges) nodes.app.appendChild(badge);
  doc.rendered = order.map((id, i) => element('tile-' + i, 'BUTTON', { 'data-play': id }, 100 + i * 60));
  doc.nav = [element('menu-a', 'BUTTON', { 'data-f': '' }, 100), element('menu-b', 'BUTTON', { 'data-f': '' }, 200)];
  doc.activeElement = doc.rendered[0] || doc.nav[0];
  function key(key, keyCode = 0, options = {}) {
    const event = { key, keyCode, code: options.code || '', repeat: !!options.repeat, target: options.target || doc.activeElement,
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
  function blur() { for (const { fn } of listeners['window:blur'] || []) fn({ type: 'blur' }); }
  function visibility(hidden) { doc.hidden = hidden; doc.visibilityState = hidden ? 'hidden' : 'visible'; emit('visibilitychange', doc); }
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
    guideButton, syncGuideDOM, change, input, emit, resize, blur, visibility, topScreenControls, guideScreenControls,
    bvmControls, bvmRanges, playerActions, playerToolbarButtons, guideBvmControls, qualityBadges,
    crtPacks, crtModes, crtActions, crtOpeners, crtEdges,
    crtStudioRanges, crtStudioValues, crtStudioKnobs, crtStudioReset,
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

test('Tizen enregistre les touches 0 à 9 sans perdre les couleurs et tolère une API absente ou refusée', () => {
  const registration = script.match(/if\(window\.tizen&&window\.tizen\.tvinputdevice\)\{\n[\s\S]*?\n\}/);
  assert.ok(registration);
  const keys = [];
  vm.runInNewContext(registration[0], { window: { tizen: { tvinputdevice: { registerKey: key => keys.push(key) } } } });
  assert.deepEqual(keys, ['ColorF0Red', 'ColorF1Green', 'ColorF2Yellow', 'ColorF3Blue', 'ChannelUp', 'ChannelDown', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9']);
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
    metadataHandler: f.video.onloadedmetadata, videoResizeHandler: f.video.onresize,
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
// Numérotation directe et moniteur BVM : même vrai script, DOM explicite, aucun flux réseau.
const plain = value => JSON.parse(JSON.stringify(value));
const BVM_DEFAULTS = { enabled: true, scan: 'auto', opacity: 0.32, pitch: 4, format: '16:9',
  underscan: false, hv: false, blue: false, mono: false, phase: 0, chroma: 100, bright: 100, contrast: 100 };
function numericFixture(options = {}) { return fixture({ numeric: true, ...options }); }
function bvmFixture(options = {}) { return fixture({ bvm: true, ...options }); }
function bvmButton(f, action) { return f.bvmControls.find(button => button.getAttribute('data-bvm') === action); }
function playerButton(f, action) { return f.playerActions.find(button => button.getAttribute('data-player-action') === action); }
function enterNumber(f, number) { for (const digit of String(number)) f.key(digit); }
function assertNoNumber(f) {
  assert.equal(f.app.S.numberBuffer, ''); assert.equal(f.app.S.numberTimer, null);
}
function measured(f, width, height, kind = 'onloadedmetadata') {
  f.video.videoWidth = width; f.video.videoHeight = height;
  assert.equal(typeof f.video[kind], 'function', kind + ' attachée au vrai lecteur');
  f.video[kind]();
}

test('La fixture legacy désactive explicitement numeric/BVM mais undefined teste leurs vrais défauts actifs', () => {
  const legacy = fixture();
  assert.equal(legacy.app.S.numeric, false); assert.equal(legacy.app.S.bvm.enabled, false);
  assert.equal(legacy.storage.get('mkt.numeric'), 'false');
  assert.deepEqual(JSON.parse(legacy.storage.get('mkt.bvm')), { enabled: false });
  const defaults = fixture({ numeric: undefined, bvm: undefined });
  assert.equal(defaults.storage.has('mkt.numeric'), false); assert.equal(defaults.storage.has('mkt.bvm'), false);
  assert.equal(defaults.app.S.numeric, true); assert.deepEqual(plain(defaults.app.S.bvm), BVM_DEFAULTS);
  assert.equal(defaults.app.S.bvmPower, true); assert.equal(defaults.app.S.bvmSource, 'live');
  assert.equal(defaults.app.S.qualitySize, null); assertNoNumber(defaults);
});

test('Le stockage explicite prime les options de fixture et garde les réglages BVM entre sessions', () => {
  const saved = { ...BVM_DEFAULTS, enabled: false, scan: 'on', format: '4:3', blue: true, phase: -12 };
  const f = fixture({ numeric: true, bvm: true, stored: { 'mkt.numeric': 'false', 'mkt.bvm': JSON.stringify(saved) } });
  assert.equal(f.app.S.numeric, false); assert.deepEqual(plain(f.app.S.bvm), saved);
  const enabled = fixture({ stored: { 'mkt.numeric': 'true', 'mkt.bvm': '{"enabled":true,"scan":"off"}' } });
  assert.equal(enabled.app.S.numeric, true); assert.equal(enabled.app.S.bvm.enabled, true); assert.equal(enabled.app.S.bvm.scan, 'off');
});

test('digitKey reconnaît chacun des dix chiffres, Digit, Numpad et les deux séries keyCode', () => {
  const f = numericFixture(); assert.equal(typeof f.app.digitKey, 'function');
  for (let i = 0; i < 10; i++) for (const event of [
    { key: String(i) }, { key: 'Unidentified', code: 'Digit' + i }, { code: 'Numpad' + i },
    { keyCode: 48 + i }, { key: 'Unidentified', keyCode: 96 + i }
  ]) assert.equal(f.app.digitKey(event), String(i), JSON.stringify(event));
  for (const event of [{}, { key: 'a' }, { key: '10' }, { code: 'Digit10' }, { code: 'NumpadEnter' },
    { keyCode: 47 }, { keyCode: 58 }, { keyCode: 95 }, { keyCode: 106 }]) assert.equal(f.app.digitKey(event), null, JSON.stringify(event));
});

test('La saisie numérique attend exactement 750 ms après le dernier chiffre, sans changer immédiatement de chaîne', () => {
  const f = numericFixture(); f.app.play('b', true); const before = playbackSnapshot(f);
  const one = f.key('1'); assert.ok(one.prevented && one.stopped);
  assert.equal(f.app.S.numberBuffer, '1'); assertSamePlayback(f, before); assert.equal(f.app.S.guideOpen, false);
  f.advance(500); f.key('0'); assert.equal(f.app.S.numberBuffer, '10'); assertSamePlayback(f, before);
  f.advance(500); f.key('3'); assert.equal(f.app.S.numberBuffer, '103'); assertSamePlayback(f, before);
  f.advance(749); assertSamePlayback(f, before);
  f.advance(1); assert.equal(f.app.S.cur.id, 'c'); assertNoNumber(f);
  assert.equal(f.video.playCount, before.plays + 1); assert.equal(f.video.loadCount, before.loads + 1);
});

test('En mode numérique 0, 1 et 2 composent un numéro au lieu de favoris, guide ou rappel', () => {
  const f = numericFixture(); f.app.S.fav = []; f.app.play('a', true); f.app.play('b');
  const before = playbackSnapshot(f);
  for (const digit of ['0', '1', '2']) { const event = f.key(digit); assert.ok(event.prevented && event.stopped); }
  assert.equal(f.app.S.numberBuffer, '012'); assert.equal(f.app.S.guideOpen, false);
  assert.deepEqual(f.app.S.fav, []); assert.equal(f.storage.has('mkt.fav'), false); assertSamePlayback(f, before);
  f.app.cancelNumber(); assertNoNumber(f); f.advance(750); assertSamePlayback(f, before);
});

test('OK valide le numéro composé et annule son timer, sans double lecture tardive', () => {
  for (const [key, code] of [['Enter', 0], ['OK', 0], ['', 13]]) {
    const f = numericFixture(); f.app.play('b', true); enterNumber(f, 101);
    const event = f.key(key, code); assert.ok(event.prevented && event.stopped);
    assert.equal(f.app.S.cur.id, 'a'); assertNoNumber(f); const before = playbackSnapshot(f);
    f.advance(750); assertSamePlayback(f, before, key + '/' + code);
  }
});

test('Les numéros de quatre et six chiffres sont composables sans validation automatique au troisième', () => {
  for (const number of [1234, 654321]) {
    const f = numericFixture(); f.app.S.channels[2].num = number; f.app.play('b', true);
    const before = playbackSnapshot(f); enterNumber(f, number);
    assert.equal(f.app.S.numberBuffer, String(number)); assertSamePlayback(f, before);
    f.key('Enter'); assert.equal(f.app.S.cur.id, 'c'); assertNoNumber(f);
  }
});

test('Le tampon numérique est borné à six chiffres et une frappe invalide ne pollue pas le numéro', () => {
  const f = numericFixture(); f.app.play('b', true); enterNumber(f, '987654321');
  assert.ok(f.app.S.numberBuffer.length <= 6); assert.match(f.app.S.numberBuffer, /^\d+$/);
  const before = f.app.S.numberBuffer;
  for (const invalid of ['', 'x', '12', null, undefined]) f.app.numberInput(invalid);
  assert.equal(f.app.S.numberBuffer, before); f.app.cancelNumber(); assertNoNumber(f);
});

test('La validation utilise c.num et le premier doublon de S.channels, jamais l’ordre personnalisé', () => {
  const f = numericFixture();
  f.app.S.channels[0].num = 47; f.app.S.channels[1].num = 700; f.app.S.channels[2].num = 47;
  f.app.play('b', true); const queue = f.queue(); assert.deepEqual(queue, ['c', 'b', 'a']);
  enterNumber(f, 47); f.key('Enter'); assert.equal(f.app.S.cur.id, 'a'); assert.deepEqual(f.queue(), queue);
  assert.equal(f.app.S.zapIndex, 2);
});

test('Une chaîne numérique absente de la file est ajoutée en fin, sans changer les éléments précédents', () => {
  const f = numericFixture({ order: ['b', 'a'] }); f.app.play('b', true);
  assert.deepEqual(f.queue(), ['b', 'a']); enterNumber(f, 103); f.key('Enter');
  assert.equal(f.app.S.cur.id, 'c'); assert.deepEqual(f.queue(), ['b', 'a', 'c']); assert.equal(f.app.S.zapIndex, 2);
});

test('Un numéro inconnu affiche un toast, conserve chaîne/file/flux et vide le tampon', () => {
  const f = numericFixture(); f.app.play('b', true); const before = playbackSnapshot(f);
  enterNumber(f, 9999); f.key('Enter'); assertSamePlayback(f, before); assertNoNumber(f);
  assert.match(f.nodes.toast.textContent, /9999/); assert.match(f.nodes.toast.textContent, /inconnu|introuvable|aucune/i);
});

test('Valider le numéro de la chaîne courante ne reconnecte aucun lecteur, même en HLS', () => {
  for (const suffix of ['mp4', 'm3u8', 'mpd']) {
    const f = numericFixture({ urls: ['a.' + suffix, 'b.' + suffix, 'c.' + suffix] });
    if (suffix === 'mpd') f.installDash(); f.app.play('b', true); const before = playbackSnapshot(f);
    enterNumber(f, 102); f.key('Enter'); assertSamePlayback(f, before, suffix); assertNoNumber(f);
  }
});

test('La saisie numérique conserve le plein écran et le focus du lecteur à la validation', () => {
  const f = numericFixture(); f.doc.fullscreenElement = f.doc.documentElement; f.app.play('b', true);
  const focus = f.doc.activeElement; enterNumber(f, 101); f.advance(750);
  assert.equal(f.app.S.cur.id, 'a'); assert.equal(f.doc.activeElement, focus);
  assert.equal(f.doc.fullscreenElement, f.doc.documentElement); assert.equal(f.exits(), 0);
});

test('Les alias physiques de chaque chiffre passent par le vrai gestionnaire de saisie', () => {
  for (const alias of ['key', 'Digit', 'Numpad', 'topCode', 'padCode']) {
    const f = numericFixture(); f.app.play('b', true);
    for (const digit of '103') {
      const event = alias === 'key' ? f.key(digit) : alias === 'Digit' || alias === 'Numpad'
        ? f.key('Unidentified', 0, { code: alias + digit })
        : f.key('Unidentified', Number(digit) + (alias === 'topCode' ? 48 : 96));
      assert.ok(event.prevented && event.stopped, alias);
    }
    assert.equal(f.app.S.numberBuffer, '103'); f.key('Enter'); assert.equal(f.app.S.cur.id, 'c', alias);
  }
});

test('Les chiffres sont ignorés hors lecture et ne lancent rien depuis le guide ouvert', () => {
  const idle = numericFixture(); for (const digit of '0123456789') idle.key(digit);
  assertNoNumber(idle); assert.equal(idle.app.S.cur, null); assert.equal(idle.video.playCount, 0);
  const f = numericFixture(); f.app.play('b', true); f.app.openPlayerGuide(); const before = playbackSnapshot(f);
  for (const digit of '234567890') f.key(digit);
  assertNoNumber(f); assert.equal(f.app.S.guideOpen, true); assertSamePlayback(f, before);
});

test('Champs natifs et contenu éditable ne déclenchent pas de saisie numérique', () => {
  for (const [tag, attrs, editable] of [['INPUT', {}, false], ['TEXTAREA', {}, false], ['SELECT', {}, false],
    ['DIV', { contenteditable: 'true' }, true]]) {
    const f = numericFixture(); f.app.play('b', true);
    const field = f.element('number-field', tag, attrs); field.isContentEditable = editable; field.focus();
    const before = playbackSnapshot(f);
    for (const digit of '0123456789') { const event = f.key(digit); assert.equal(event.prevented, false, tag); }
    assertNoNumber(f); assertSamePlayback(f, before);
  }
});

test('Modificateurs et répétition ne rajoutent aucun chiffre au tampon', () => {
  for (const modifier of ['ctrlKey', 'altKey', 'metaKey', 'shiftKey', 'repeat']) {
    const f = numericFixture(); f.app.play('b', true); f.key('1');
    const before = playbackSnapshot(f), timer = f.app.S.numberTimer;
    f.key('9', 0, { [modifier]: true }); assert.equal(f.app.S.numberBuffer, '1', modifier);
    assert.equal(f.app.S.numberTimer, timer, modifier); assertSamePlayback(f, before);
  }
});

test('Un menu tiers actif garde les chiffres sans créer de sélection numérique', () => {
  const f = numericFixture(); f.app.play('b', true);
  const menu = f.element('third-party-numeric', 'DIV', { role: 'dialog' });
  menu.appendChild(f.doc.nav[0]); f.doc.menus = [menu]; menu.children[0].focus(); const before = playbackSnapshot(f);
  for (const digit of '103') f.key(digit); assertNoNumber(f); assertSamePlayback(f, before);
});

test('Zap, play et ouverture/fermeture du guide annulent la saisie en cours', () => {
  for (const action of [f => f.app.zap(1), f => f.key('Yellow'), f => f.app.play('a'),
    f => f.app.openPlayerGuide(), f => f.app.closePlayerGuide(), f => f.app.closePlayer()]) {
    const f = numericFixture(); f.app.play('b', true); enterNumber(f, 103); action(f); assertNoNumber(f);
    const before = playbackSnapshot(f); f.advance(750); assertSamePlayback(f, before);
  }
});

test('Blur, changement de visibilité et focusin dans un champ annulent le numéro sans validation tardive', () => {
  for (const cancel of [f => f.blur(), f => f.visibility(true), f => {
    const field = f.element('cancel-field', 'INPUT'); field.focus(); f.emit('focusin', field);
  }, f => {
    const field = f.element('cancel-editable', 'DIV', { contenteditable: 'true' }); field.isContentEditable = true;
    field.focus(); f.emit('focusin', field);
  }]) {
    const f = numericFixture(); f.app.play('b', true); enterNumber(f, 103); const before = playbackSnapshot(f);
    cancel(f); assertNoNumber(f); f.advance(750); assertSamePlayback(f, before);
  }
});

test('cancelNumber et commitNumber vides sont idempotentes et ne relancent pas la vidéo', () => {
  const f = numericFixture(); f.app.play('b', true); const before = playbackSnapshot(f);
  for (let i = 0; i < 3; i++) { f.app.cancelNumber(); f.app.commitNumber(); }
  assertNoNumber(f); assertSamePlayback(f, before);
});

test('Les actions lecteur guide/favori/rappel restent disponibles quand numeric est actif', () => {
  const f = numericFixture(); f.app.S.fav = []; f.app.play('a', true); f.app.play('b');
  const before = playbackSnapshot(f); f.click(playerButton(f, 'fav'));
  assert.deepEqual(f.app.S.fav, ['b']); assertSamePlayback(f, before);
  f.click(playerButton(f, 'recall')); assert.equal(f.app.S.cur.id, 'a');
  const recalled = playbackSnapshot(f); f.click(playerButton(f, 'guide'));
  assert.equal(f.app.S.guideOpen, true); assertSamePlayback(f, recalled);
});

test('normalizeBvm fournit tous les défauts et accepte un objet de réglages valide sans le muter', () => {
  const f = bvmFixture(); assert.equal(typeof f.app.normalizeBvm, 'function');
  for (const invalid of [undefined, null, false, 42, 'incorrect', []])
    assert.deepEqual(plain(f.app.normalizeBvm(invalid)), BVM_DEFAULTS, String(invalid));
  const saved = { ...BVM_DEFAULTS, scan: 'on', enabled: false, underscan: true, format: '4:3', phase: 12,
    chroma: 0, bright: 40, contrast: 160, blue: true, mono: true, hv: true, opacity: 0.45, pitch: 5 };
  const before = JSON.stringify(saved); assert.deepEqual(plain(f.app.normalizeBvm(saved)), saved);
  assert.equal(JSON.stringify(saved), before);
});

test('normalizeBvm borne les réglages image et rejette les formats et scans inconnus', () => {
  const f = bvmFixture();
  for (const [key, low, high] of [['phase', -45, 45], ['chroma', 0, 200], ['bright', 40, 160], ['contrast', 40, 160]]) {
    assert.equal(f.app.normalizeBvm({ [key]: -1000 })[key], low, key);
    assert.equal(f.app.normalizeBvm({ [key]: 1000 })[key], high, key);
  }
  const invalid = f.app.normalizeBvm({ scan: 'sometimes', format: 'cinema', phase: NaN, chroma: Infinity, bright: 'abc', contrast: null });
  assert.equal(invalid.scan, 'auto'); assert.equal(invalid.format, '16:9');
  for (const key of ['phase', 'chroma', 'bright', 'contrast']) assert.ok(Number.isFinite(invalid[key]), key);
});

test('Un stockage BVM corrompu retrouve des défauts utilisables sans erreur de démarrage', () => {
  for (const stored of ['{invalide', 'null', '42', '[]', '"non"']) {
    const f = fixture({ stored: { 'mkt.bvm': stored } }); assert.deepEqual(plain(f.app.S.bvm), BVM_DEFAULTS, stored);
    assert.doesNotThrow(() => f.app.applyBvm());
  }
});

test('Le vrai HTML contient une seule instance de chaque couche BVM et conserve le span étoile dédié', () => {
  for (const id of ['bvmframe', 'bvmbezel', 'bvmpanel', 'bvmfx', 'bvmscan', 'bvmgrille', 'bvmdemo', 'bvmblack',
    'bvmosd', 'bvmnumber', 'bvmchannel', 'bvmquality', 'bvmscanstate', 'plactions'])
    assert.equal((html.match(new RegExp('id="' + id + '"', 'g')) || []).length, 1, id);
  for (const action of ['format', 'scan', 'underscan', 'hv', 'blue', 'mono', 'power', 'source-live', 'source-smpte', 'source-info', 'reset', 'enabled'])
    assert.match(html, new RegExp('<button\\b[^>]*data-bvm="' + action + '"'), action);
  for (const action of ['guide', 'fav', 'recall', 'controls']) assert.match(html, new RegExp('<button\\b[^>]*data-player-action="' + action + '"'), action);
  for (const name of ['phase', 'chroma', 'bright', 'contrast', 'opacity', 'pitch'])
    assert.match(html, new RegExp('<input\\b[^>]*data-bvm-range="' + name + '"'), name);
  assert.match(html, /<span[^>]*id="plfav"[^>]*>☆<\/span>/);
});

test('Les queries BVM de la fixture retournent de vrais doubles explicites et non du HTML parsé', () => {
  const f = bvmFixture();
  assert.equal(f.doc.querySelectorAll('[data-bvm]').length, 14);
  assert.equal(f.doc.querySelectorAll('[data-bvm-range]').length, 6);
  assert.deepEqual(f.doc.querySelectorAll('[data-quality]'), f.qualityBadges);
  for (const range of f.bvmRanges) assert.ok(f.nodes.bvmpanel.contains(range));
  assert.equal(f.nodes.bvmpanel.hasAttribute('data-player-menu'), false);
  assert.equal(f.nodes.bvmpanel.getAttribute('role'), null);
});

test('channelQuality reconnaît résolution explicite, isSd, qualité et suffixe du nom sans faux HD', () => {
  const f = bvmFixture(); assert.equal(typeof f.app.channelQuality, 'function');
  for (const [channel, expected] of [
    [{}, '?'], [null, '?'], [{ name: 'Chaîne sans métadonnées' }, '?'],
    [{ resolution: '576p' }, 'SD'], [{ resolution: '720p' }, 'HD'], [{ resolution: '1080p' }, 'FHD'],
    [{ resolution: '3840x2160' }, 'UHD'], [{ isSd: true }, 'SD'],
    [{ quality: 'SD' }, 'SD'], [{ quality: 'HD' }, 'HD'], [{ quality: 'FHD' }, 'FHD'], [{ quality: 'UHD' }, 'UHD'], [{ quality: '4K' }, 'UHD'],
    [{ name: 'Télé locale SD' }, 'SD'], [{ name: 'Télé locale HD' }, 'HD'], [{ name: 'Télé locale FHD' }, 'FHD'],
    [{ name: 'Télé locale UHD' }, 'UHD'], [{ name: 'Télé locale 4K' }, 'UHD'], [{ name: 'SHADOW' }, '?']
  ]) assert.equal(f.app.channelQuality(channel), expected, JSON.stringify(channel));
});

test('La taille mesurée valide prévaut sur les métadonnées et le suffixe du nom', () => {
  const f = bvmFixture();
  for (const [width, height, expected] of [[720, 576, 'SD'], [1280, 720, 'HD'], [1920, 1080, 'FHD'], [3840, 2160, 'UHD']]) {
    assert.equal(f.app.channelQuality({ name: 'Télé SD', resolution: '576p', isSd: true,
      qualitySize: { width, height } }), expected);
  }
  assert.equal(f.app.channelQuality({ name: 'Télé HD', qualitySize: { width: 0, height: 0 } }), 'HD');
});

test('scanActive en auto suit uniquement une qualité SD, avec forçages on/off explicites', () => {
  const f = bvmFixture(); f.app.play('b', true); f.app.setBvmOption('scan', 'auto');
  for (const [quality, expected] of [['SD', true], ['HD', false], ['FHD', false], ['UHD', false], ['?', false]]) {
    f.app.S.cur.quality = quality; assert.equal(f.app.scanActive(), expected, quality);
  }
  f.app.setBvmOption('scan', 'on'); assert.equal(f.app.scanActive(), true);
  f.app.S.cur.quality = 'SD'; f.app.setBvmOption('scan', 'off'); assert.equal(f.app.scanActive(), false);
});

test('loadedmetadata puis resize mesurent la même vidéo, actualisent la qualité et le scan automatique', () => {
  const f = bvmFixture(); f.app.play('b', true); const before = playbackSnapshot(f);
  measured(f, 720, 576); assert.deepEqual(plain(f.app.S.qualitySize), { width: 720, height: 576 });
  assert.deepEqual(plain(f.app.S.cur.qualitySize), { width: 720, height: 576 });
  assert.equal(f.app.channelQuality(f.app.S.cur), 'SD'); assert.equal(f.app.scanActive(), true);
  assert.match(f.nodes.bvmquality.textContent, /SD/);
  measured(f, 1920, 1080, 'onresize'); assert.equal(f.app.channelQuality(f.app.S.cur), 'FHD'); assert.equal(f.app.scanActive(), false);
  assert.match(f.nodes.bvmquality.textContent, /FHD/); assertSamePlayback(f, before);
});

test('Les métadonnées invalides ne fabriquent pas de qualité mesurée', () => {
  const f = bvmFixture(); f.app.play('b', true);
  for (const [width, height] of [[0, 0], [0, 576], [720, 0], [-1, 576], [Infinity, 1080], [1920, NaN]]) {
    measured(f, width, height); assert.equal(f.app.S.qualitySize, null, width + '/' + height);
    assert.equal(f.app.channelQuality(f.app.S.cur), '?');
  }
});

test('Un nouvel attach remet la mesure courante à zéro et ignore les callbacks vidéo obsolètes', () => {
  const f = bvmFixture(); f.app.play('b', true); measured(f, 720, 576);
  const oldChannel = f.app.S.cur, metadata = f.video.onloadedmetadata, resize = f.video.onresize;
  f.app.play('a'); assert.equal(f.app.S.qualitySize, null); assert.equal(f.app.channelQuality(f.app.S.cur), '?');
  const before = playbackSnapshot(f); f.video.videoWidth = 3840; f.video.videoHeight = 2160;
  metadata(); resize(); assert.equal(f.app.S.qualitySize, null); assert.ok(f.app.S.cur.qualitySize == null);
  assert.deepEqual(plain(oldChannel.qualitySize), { width: 720, height: 576 }); assertSamePlayback(f, before);
  measured(f, 1280, 720); assert.equal(f.app.channelQuality(f.app.S.cur), 'HD');
});

test('La fermeture invalide les callbacks de qualité et les retire du lecteur', () => {
  const f = bvmFixture(); f.app.play('b', true); const metadata = f.video.onloadedmetadata, resize = f.video.onresize;
  assert.equal(typeof metadata, 'function'); assert.equal(typeof resize, 'function'); f.app.closePlayer();
  assert.equal(f.video.onloadedmetadata, null); assert.equal(f.video.onresize, null);
  f.video.videoWidth = 3840; f.video.videoHeight = 2160; metadata(); resize(); assert.equal(f.app.S.qualitySize, null);
  assert.equal(f.app.S.cur, null); assert.equal(f.video.playCount, 1);
});

test('Les réglages BVM persistants se modifient par API sans reconnecter le flux ou changer la file', () => {
  const f = bvmFixture(); f.app.play('b', true); const before = playbackSnapshot(f);
  for (const [key, value] of Object.entries({ scan: 'on', format: '4:3', underscan: true, hv: true, blue: true,
    mono: true, phase: 20, chroma: 120, bright: 110, contrast: 90, opacity: 0.5, pitch: 5 })) {
    f.app.setBvmOption(key, value); assert.equal(f.app.S.bvm[key], value, key);
    assert.equal(JSON.parse(f.storage.get('mkt.bvm'))[key], value, key); assertSamePlayback(f, before, key);
  }
  const fresh = fixture({ stored: { 'mkt.bvm': f.storage.get('mkt.bvm') } });
  assert.deepEqual(plain(fresh.app.S.bvm), plain(f.app.S.bvm));
});

test('Les boutons BVM délégués et leurs descendants activent les réglages sans toucher aux médias', () => {
  const f = bvmFixture(); f.app.play('b', true); const before = playbackSnapshot(f);
  for (const action of ['format', 'underscan', 'hv', 'blue', 'mono']) {
    const button = bvmButton(f, action), icon = f.element('bvm-icon-' + action, 'SPAN'); button.appendChild(icon);
    const initial = f.app.S.bvm[action]; f.click(icon); assert.notEqual(f.app.S.bvm[action], initial, action);
    f.click(button); assert.equal(f.app.S.bvm[action], initial, action); assertSamePlayback(f, before, action);
  }
  const modes = new Set([f.app.S.bvm.scan]);
  for (let i = 0; i < 3; i++) { f.click(bvmButton(f, 'scan')); modes.add(f.app.S.bvm.scan); }
  assert.deepEqual([...modes].sort(), ['auto', 'off', 'on']); assertSamePlayback(f, before);
});

test('Les six ranges BVM traitent input et change sans changement de lecteur', () => {
  const f = bvmFixture(); f.app.play('b', true); const before = playbackSnapshot(f);
  const values = { phase: 15, chroma: 130, bright: 110, contrast: 90, opacity: 0.4, pitch: 5 };
  for (const range of f.bvmRanges) {
    const key = range.getAttribute('data-bvm-range'); f.input(range, String(values[key]));
    assert.equal(f.app.S.bvm[key], values[key], key + ' input');
    f.change(range, String(BVM_DEFAULTS[key])); assert.equal(f.app.S.bvm[key], BVM_DEFAULTS[key], key + ' change');
    assertSamePlayback(f, before, key);
  }
});

test('Power et les trois sources BVM sont des états visuels volatils, jamais des commandes média', () => {
  const f = bvmFixture(); f.app.play('b', true); const before = playbackSnapshot(f);
  f.app.setBvmOption('phase', 7); const saved = f.storage.get('mkt.bvm');
  f.click(bvmButton(f, 'power')); assert.equal(f.app.S.bvmPower, false); assert.equal(f.nodes.bvmblack.hidden, false);
  assertSamePlayback(f, before); f.click(bvmButton(f, 'power')); assert.equal(f.app.S.bvmPower, true);
  for (const source of ['smpte', 'info', 'live']) {
    f.click(bvmButton(f, 'source-' + source)); assert.equal(f.app.S.bvmSource, source);
    assertSamePlayback(f, before); assert.equal(f.storage.get('mkt.bvm'), saved);
  }
  f.click(bvmButton(f, 'power')); f.click(bvmButton(f, 'source-smpte'));
  const fresh = fixture({ bvm: true, stored: { 'mkt.bvm': saved } });
  assert.equal(fresh.app.S.bvmPower, true); assert.equal(fresh.app.S.bvmSource, 'live');
});

test('Reset rétablit les réglages image BVM sans relancer le flux et garde les préférences de scan', () => {
  const f = bvmFixture(); f.app.play('b', true); const before = playbackSnapshot(f);
  for (const [key, value] of Object.entries({ phase: 30, format: '4:3', blue: true, mono: true, underscan: true,
    hv: true, chroma: 150, bright: 120, contrast: 80, scan: 'off', opacity: 0.5, pitch: 5 })) f.app.setBvmOption(key, value);
  const expected = { ...BVM_DEFAULTS, scan: 'off', opacity: 0.5, pitch: 5 };
  f.click(bvmButton(f, 'reset')); assert.deepEqual(plain(f.app.S.bvm), expected);
  assert.deepEqual(JSON.parse(f.storage.get('mkt.bvm')), expected); assertSamePlayback(f, before);
});

test('Le panneau BVM n’est pas un menu global : le zap reste actif tant que le focus reste sur le lecteur', () => {
  const f = bvmFixture(); f.app.play('b', true); f.nodes.pl.focus(); f.key('ArrowDown');
  assert.equal(f.app.S.cur.id, 'a'); assert.equal(f.doc.activeElement, f.nodes.pl);
  f.key('ArrowUp'); assert.equal(f.app.S.cur.id, 'b');
});

test('Les flèches dans le panneau BVM naviguent entre contrôles au lieu de zapper', () => {
  const f = bvmFixture(); f.app.play('b', true); bvmButton(f, 'format').focus();
  const before = playbackSnapshot(f), focused = f.doc.activeElement, event = f.key('ArrowDown');
  assert.ok(event.prevented && event.stopped); assert.notEqual(f.doc.activeElement, focused);
  assert.ok(f.nodes.bvmpanel.contains(f.doc.activeElement)); assertSamePlayback(f, before);
  f.key('ArrowUp'); assert.equal(f.doc.activeElement, focused); assertSamePlayback(f, before);
});

test('Les réglages rapides BVM du guide ne rerendent pas le guide et gardent focus et scroll', () => {
  const f = bvmFixture(); f.app.play('b', true); f.app.openPlayerGuide();
  const list = f.nodes.pglist, body = f.nodes.plguidebody.innerHTML, before = playbackSnapshot(f);
  list.scrollTop = 123; list.scrollLeft = 345; const controls = f.guideBvmControls;
  for (const button of controls) {
    button.focus(); const action = button.getAttribute('data-bvm'), value = f.app.S.bvm[action]; f.click(button);
    assert.notEqual(f.app.S.bvm[action], value, action); assert.equal(f.app.S.guideOpen, true);
    assert.equal(f.nodes.pglist, list); assert.equal(f.nodes.plguidebody.innerHTML, body); assert.equal(f.doc.activeElement, button);
    assert.equal(list.scrollTop, 123); assert.equal(list.scrollLeft, 345); assertSamePlayback(f, before);
  }
});

test('Guide ouvert masque le cadre mais garde les effets actifs ; désactiver BVM masque cadre et effets', () => {
  const f = bvmFixture(); f.app.play('b', true); f.app.applyBvm(); const before = playbackSnapshot(f);
  assert.equal(f.nodes.bvmframe.hidden, false); assert.equal(f.nodes.bvmfx.hidden, false); assert.equal(f.nodes.pl.className, 'pl');
  f.app.openPlayerGuide(); assert.equal(f.nodes.bvmframe.hidden, true); assert.equal(f.nodes.bvmfx.hidden, false);
  assert.equal(f.nodes.pl.className, 'pl guide-active'); f.app.closePlayerGuide();
  assert.equal(f.nodes.bvmframe.hidden, false); assert.equal(f.nodes.pl.className, 'pl');
  f.app.setBvmOption('enabled', false); assert.equal(f.nodes.bvmframe.hidden, true); assert.equal(f.nodes.bvmfx.hidden, true);
  assert.equal(f.nodes.pl.className, 'pl'); assertSamePlayback(f, before);
});

test('layoutBvm utilise le même élément vidéo et désactiver BVM restaure ses styles préexistants exactement', () => {
  const f = fixture({ bvm: false }); f.app.play('b', true);
  const styles = { position: 'relative', left: '2px', top: '3px', width: '96%', height: '95%', borderRadius: '4px' };
  Object.assign(f.video.style, styles); const before = playbackSnapshot(f), video = f.video;
  f.app.setBvmOption('enabled', true);
  for (const width of [700, 800, 900]) {
    f.nodes.bvmbezel.rect = { left: 40, top: 30, right: 40 + width, bottom: 630, width, height: 600 };
    f.app.layoutBvm(); assert.equal(f.nodes.vid, video);
    assert.ok(parseFloat(f.video.style.width) > 0); assert.ok(parseFloat(f.video.style.height) > 0);
  }
  f.app.setBvmOption('enabled', false);
  for (const [key, value] of Object.entries(styles)) assert.equal(f.video.style[key], value, key);
  assertSamePlayback(f, before);
});

test('Guide et BVM préservent leurs restaurations imbriquées des six styles vidéo', () => {
  const f = fixture({ bvm: false }); f.app.play('b', true);
  const styles = { position: 'relative', left: '2px', top: '3px', width: '96%', height: '95%', borderRadius: '4px' };
  Object.assign(f.video.style, styles); const before = playbackSnapshot(f);
  f.app.setBvmOption('enabled', true); const monitor = Object.fromEntries(Object.keys(styles).map(key => [key, f.video.style[key]]));
  f.app.openPlayerGuide(); f.app.layoutGuideVideo(); assert.equal(parseFloat(f.video.style.width), 400);
  f.app.closePlayerGuide(); for (const [key, value] of Object.entries(monitor)) assert.equal(f.video.style[key], value, key + ' BVM');
  f.app.setBvmOption('enabled', false); for (const [key, value] of Object.entries(styles)) assert.equal(f.video.style[key], value, key + ' original');
  assertSamePlayback(f, before);
});

test('Les ranges du panneau BVM restent interactifs et les couches FX ne capturent pas le pointeur', () => {
  const css = Array.from(html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi), match => match[1]).join('\n');
  assert.match(css, /(?:\[data-bvm-range\]|\.bvm-range)[^{]*\{[^}]*pointer-events\s*:\s*auto/);
  assert.match(css, /(?:#bvmfx|\.bvm-fx)[^{]*\{[^}]*pointer-events\s*:\s*none/);
});

test('Le réglage numeric persiste, annule la composition puis rend les raccourcis legacy à nouveau disponibles', () => {
  const f = numericFixture(); f.app.S.fav = []; f.app.play('b', true); f.key('1');
  const before = playbackSnapshot(f), setting = f.element('numeric-setting', 'BUTTON', { 'data-act': 'numeric' });
  f.click(setting); assert.equal(f.app.S.numeric, false); assert.equal(f.storage.get('mkt.numeric'), 'false');
  assertNoNumber(f); f.advance(750); assertSamePlayback(f, before);
  f.key('0'); assert.deepEqual(f.app.S.fav, ['b']);
  f.click(setting); assert.equal(f.app.S.numeric, true); assert.equal(f.storage.get('mkt.numeric'), 'true');
  const fresh = fixture({ stored: { 'mkt.numeric': f.storage.get('mkt.numeric') } }); assert.equal(fresh.app.S.numeric, true);
});

test('Une nouvelle session vidéo ignore resize avant metadata, puis accepte resize après playing', () => {
  const f = bvmFixture(); f.app.play('b', true);
  f.video.videoWidth = 720; f.video.videoHeight = 576; f.video.onresize();
  assert.equal(f.app.S.qualitySize, null); assert.equal(f.app.channelQuality(f.app.S.cur), '?');
  f.video.onplaying(); assert.equal(f.app.channelQuality(f.app.S.cur), 'SD');
  measured(f, 3840, 2160, 'onresize'); assert.equal(f.app.channelQuality(f.app.S.cur), 'UHD');
});

test('Les badges qualité Accueil et guide sont actualisés sans rerendre la grille ni remplacer les nœuds', () => {
  const f = bvmFixture(); f.app.play('b', true); measured(f, 720, 576);
  const homeBadge = f.qualityBadges.find(badge => badge.getAttribute('data-quality') === 'b');
  assert.equal(homeBadge.textContent, 'SD'); assert.match(homeBadge.getAttribute('title'), /SD/);
  f.app.openPlayerGuide(); const list = f.nodes.pglist, body = f.nodes.plguidebody.innerHTML;
  const badge = list.querySelector('[data-quality="b"]'), focus = f.doc.activeElement;
  assert.ok(badge); list.scrollTop = 123; list.scrollLeft = 345; const before = playbackSnapshot(f);
  measured(f, 1920, 1080, 'onresize');
  assert.equal(homeBadge.textContent, 'FHD'); assert.equal(badge.textContent, 'FHD');
  assert.equal(f.nodes.pglist, list); assert.equal(f.nodes.plguidebody.innerHTML, body); assert.equal(f.doc.activeElement, focus);
  assert.equal(list.scrollTop, 123); assert.equal(list.scrollLeft, 345); assertSamePlayback(f, before);
});

test('Les effets BVM produisent un filtre image et restaurent exactement filter/transform/visibility/objectFit après OFF', () => {
  const f = fixture({ bvm: false }); f.app.play('b', true);
  const original = { filter: 'sepia(.2)', transform: 'scale(.97)', visibility: 'visible', objectFit: 'cover' };
  Object.assign(f.video.style, original); const before = playbackSnapshot(f);
  f.app.setBvmOption('enabled', true);
  for (const [key, value] of Object.entries({ phase: 15, chroma: 130, bright: 110, contrast: 90, blue: true, mono: true, hv: true })) f.app.setBvmOption(key, value);
  assert.match(f.video.style.filter, /hue-rotate\(15deg\)/); assert.match(f.video.style.filter, /saturate\(1\.3\)/);
  assert.match(f.video.style.filter, /brightness\(1\.1\)/); assert.match(f.video.style.filter, /contrast\(0\.9\)/);
  assert.match(f.video.style.filter, /grayscale\(1\)/); assert.match(f.video.style.filter, /bvm-blue/);
  assert.notEqual(f.video.style.transform, original.transform); assert.equal(f.video.style.objectFit, 'contain');
  f.app.setBvmOption('enabled', false);
  for (const [key, value] of Object.entries(original)) assert.equal(f.video.style[key], value, key);
  assertSamePlayback(f, before);
});

test('Les mires locales et POWER coupent temporairement le son puis restaurent aussi un mute préexistant', () => {
  for (const muted of [false, true]) {
    const f = bvmFixture(); f.video.muted = muted; f.app.play('b', true); const before = playbackSnapshot(f);
    f.app.bvmAction('source-smpte'); assert.equal(f.video.muted, true); assert.equal(f.nodes.bvmdemo.hidden, false);
    f.app.bvmAction('source-info'); assert.match(f.nodes.bvmdemo.innerHTML, /DÉMONSTRATION/);
    assert.match(f.nodes.bvmdemo.innerHTML, /Aucune actualité/); assert.equal(f.video.muted, true);
    f.app.bvmAction('source-live'); assert.equal(f.video.muted, muted); assert.equal(f.nodes.bvmdemo.hidden, true);
    f.app.bvmAction('power'); assert.equal(f.video.muted, true); assert.equal(f.nodes.bvmblack.hidden, false);
    f.app.bvmAction('power'); assert.equal(f.video.muted, muted); assert.equal(f.nodes.bvmblack.hidden, true);
    f.app.bvmAction('source-info'); f.app.setBvmOption('enabled', false); assert.equal(f.video.muted, muted);
    assertSamePlayback(f, before);
  }
});

test('scanActive est faux quand BVM ou POWER est éteint, même avec forçage Toujours ON', () => {
  const f = bvmFixture(); f.app.play('b', true); f.app.setBvmOption('scan', 'on'); assert.equal(f.app.scanActive(), true);
  f.app.bvmAction('power'); assert.equal(f.app.scanActive(), false); f.app.bvmAction('power'); assert.equal(f.app.scanActive(), true);
  f.app.setBvmOption('enabled', false); assert.equal(f.app.scanActive(), false);
});

test('Les deux ranges scan supplémentaires sont bornés et les options BVM inconnues ne polluent pas le stockage', () => {
  const f = bvmFixture();
  for (const [key, min, max] of [['opacity', 0, 0.8], ['pitch', 2, 8]]) {
    assert.equal(f.app.normalizeBvm({ [key]: -100 })[key], min); assert.equal(f.app.normalizeBvm({ [key]: 100 })[key], max);
  }
  f.app.play('b', true); f.app.setBvmOption('phase', 10); const saved = f.storage.get('mkt.bvm'), state = plain(f.app.S.bvm);
  for (const key of ['url', 'src', 'volume', 'inconnu', '__proto__']) f.app.setBvmOption(key, 'incorrect');
  assert.deepEqual(plain(f.app.S.bvm), state); assert.equal(f.storage.get('mkt.bvm'), saved);
});

test('Les dimensions BVM suivent format/underscan et resize sans recréer le lecteur', () => {
  const f = bvmFixture(); f.app.play('b', true); const before = playbackSnapshot(f);
  for (const [format, ratio] of [['16:9', 16 / 9], ['4:3', 4 / 3]]) {
    f.app.setBvmOption('format', format); const w = parseFloat(f.video.style.width), h = parseFloat(f.video.style.height);
    assert.ok(Math.abs(w / h - ratio) < 0.001, format);
    f.app.setBvmOption('underscan', true); assert.ok(parseFloat(f.video.style.width) < w); assert.ok(parseFloat(f.video.style.height) < h);
    f.app.setBvmOption('underscan', false);
  }
  const oldWidth = f.video.style.width; f.context.innerWidth = 900; f.resize(); assert.notEqual(f.video.style.width, oldWidth);
  assertSamePlayback(f, before);
});


test('Jaune/Bleu et CH± restent disponibles sur les potentiomètres sans détourner leurs flèches natives', () => {
  for (const [key, code, expected] of [['Yellow', 0, 'c'], ['Blue', 0, 'a'], ['ChannelUp', 427, 'a'], ['ChannelDown', 428, 'c']]) {
    const f = fixture({ bvm: true, numeric: true }); f.app.play('b', true);
    f.doc.fullscreenElement = f.doc.documentElement;
    const range = f.bvmRanges.find(el => el.getAttribute('data-bvm-range') === 'phase');
    range.focus(); const queue = f.queue();
    const arrow = f.key('ArrowRight'); assert.equal(arrow.prevented, false); assert.equal(f.app.S.cur.id, 'b');
    const event = f.key(key, code); assert.ok(event.prevented && event.stopped);
    assert.equal(f.app.S.cur.id, expected); assert.deepEqual(f.queue(), queue);
    assert.equal(f.doc.fullscreenElement, f.doc.documentElement); assert.equal(f.exits(), 0);
  }
  const f = fixture({ bvm: true, numeric: true }); f.app.play('b', true);
  f.doc.activeElement = f.element('ordinary-input', 'INPUT');
  for (const key of ['Yellow', 'Blue', 'ChannelUp', 'ChannelDown']) f.key(key);
  assert.equal(f.app.S.cur.id, 'b');
});

// Packs CRT : vraie factory externe et vraie intégration, sans remplacer ses callbacks d’hôte.
const CRT_DEFAULTS = { pack: 'legacy', mode: 'wide', intensity: 22, pitch: 3, mask: 'aperture', input: 'SDI 1', tone: true };
const CRT_NATIVE = { position: 'relative', left: '2px', top: '3px', width: '96%', height: '95%', borderRadius: '4px',
  filter: 'sepia(.2)', transform: 'scale(.97)', visibility: 'visible', objectFit: 'cover' };
function crtFixture(options = {}) {
  const f = fixture({ numeric: true, bvm: true, ...options });
  // Les nouveaux tests mesurent le rectangle CSS de la vidéo, et non le rectangle
  // arbitraire 100×40 utilisé par les anciens doubles. Une rect explicite prime.
  f.video.getBoundingClientRect = function () {
    if (this.rect) return this.rect;
    const keys = ['left', 'top', 'width', 'height'];
    if (this.style.position === 'absolute' && keys.every(key => /^-?[\d.]+px$/.test(this.style[key] || ''))) {
      const [left, top, width, height] = keys.map(key => parseFloat(this.style[key]));
      return { left, top, width, height, right: left + width, bottom: top + height };
    }
    return { left: 0, top: 0, width: f.context.innerWidth, height: f.context.innerHeight,
      right: f.context.innerWidth, bottom: f.context.innerHeight };
  };
  return f;
}
function crtButton(f, attr, value) {
  const button = f.nodes.crtmenu.querySelector('button[data-crt-' + attr + '="' + value + '"]');
  assert.ok(button, 'contrôle CRT ' + attr + '=' + value); return button;
}
function videoStyles(f, keys = Object.keys(CRT_NATIVE)) {
  return Object.fromEntries(keys.map(key => [key, f.video.style[key] || '']));
}
function assertNativeCrt(f, expected = CRT_NATIVE, message = '') {
  assert.deepEqual(videoStyles(f, Object.keys(expected)), expected, message);
  assert.equal(f.nodes.crtframe.hidden, true, message + ' cadre CRT');
  assert.equal(f.nodes.crteffects.hidden, true, message + ' effets CRT');
  assert.equal(f.nodes.bvmframe.hidden, true, message + ' cadre historique');
  assert.equal(f.nodes.bvmfx.hidden, true, message + ' effets historiques');
}
function chooseCrt(f, pack) { f.click(crtButton(f, 'pack', pack)); assert.equal(f.app.CRT.state().pack, pack); }

test('CRT : le vrai module externe précède l’application et le dialogue statique est unique, hors lecteur', () => {
  assert.ok(html.indexOf('<script src="crt-packs.js') < html.lastIndexOf('<script>'));
  assert.match(html, /<link\b[^>]*href="crt-packs\.css[^"\s]*"/);
  for (const id of ['crtframe', 'crteffects', 'crtscan', 'crtmask', 'crtglare', 'crttally', 'crtlabel',
    'crtmodelabel', 'crtinputname', 'crtmenu', 'crtchoices', 'crtintensity', 'crtcurrent', 'crtstatus'])
    assert.equal((html.match(new RegExp('id="' + id + '"', 'g')) || []).length, 1, id);
  assert.match(html, /<\/div>\s*<div class="toast"[^>]*>[\s\S]*?<section class="crt-menu"[^>]*id="crtmenu"[^>]*role="dialog"[^>]*data-player-menu[^>]*hidden>/);
  const f = fixture(); assert.equal(typeof f.context.CrtPacks.create, 'function');
  for (const action of ['state', 'set', 'open', 'close', 'handleKey']) assert.equal(typeof f.app.CRT[action], 'function', action);
  assert.equal(f.nodes.pl.contains(f.nodes.crtmenu), false); assert.equal(f.nodes.crtmenu.parentNode, null);
  assert.equal(f.nodes.crtmenu.getAttribute('role'), 'dialog'); assert.ok(f.nodes.crtmenu.hasAttribute('data-player-menu'));
  assert.ok(f.doc.querySelectorAll('[data-player-menu],[role="dialog"],[role="menu"]').includes(f.nodes.crtmenu));
  assert.equal(f.doc.querySelectorAll('[data-crt-pack]').length, 7); assert.equal(f.doc.querySelectorAll('[data-crt-mode]').length, 2);
  assert.equal(f.doc.querySelectorAll('[data-crt-action]').length, 11); assert.equal(f.doc.querySelectorAll('[data-crt-open]').length, 4);
  for (const button of [...f.crtPacks, ...f.crtModes, ...f.crtActions]) {
    assert.ok(f.nodes.crtmenu.contains(button)); assert.equal(button.closest('#crtmenu'), f.nodes.crtmenu);
    const name = ['pack', 'mode', 'action'].find(name => button.hasAttribute('data-crt-' + name));
    assert.match(html, new RegExp('<button\\b[^>]*data-crt-' + name + '="' + button.getAttribute('data-crt-' + name) + '"'));
  }
});

test('CRT : legacy est le vrai défaut et le dialogue initialement masqué ne bloque pas le zap', () => {
  const f = fixture({ numeric: undefined, bvm: undefined });
  assert.deepEqual(plain(f.app.CRT.state()), CRT_DEFAULTS); assert.deepEqual(plain(f.app.S.bvm), BVM_DEFAULTS);
  assert.equal(f.storage.has('mkt.crtPacks'), false); assert.equal(f.app.CRT.isOpen(), false);
  assert.equal(f.nodes.crtmenu.hidden, true); assert.equal(f.nodes.crtmenu.getAttribute('aria-hidden'), 'true');
  assert.equal(f.nodes.crtmenu.offsetWidth, 0); assert.equal(f.crtPacks[0].offsetHeight, 0);
  f.app.play('b', true); f.key('ArrowDown'); assert.equal(f.app.S.cur.id, 'a');
  assert.equal(f.nodes.bvmframe.hidden, false); assert.equal(f.nodes.crtframe.hidden, true);
  f.key('Green'); assert.equal(f.nodes.pl.hidden, true);
});

test('CRT : passer en pro puis revenir en legacy restitue les préférences, le filtre et la géométrie BVM', () => {
  const saved = { ...BVM_DEFAULTS, scan: 'on', format: '4:3', underscan: true, phase: 17, chroma: 145,
    bright: 115, contrast: 135, blue: true, mono: true, hv: true, opacity: .54, pitch: 6 };
  const f = crtFixture({ stored: { 'mkt.bvm': JSON.stringify(saved) } });
  Object.assign(f.video.style, CRT_NATIVE); f.app.play('b', true);
  const legacy = videoStyles(f), storedBvm = f.storage.get('mkt.bvm'), before = playbackSnapshot(f);
  f.app.CRT.open(); chooseCrt(f, 'bvm32');
  assert.equal(f.nodes.bvmframe.hidden, true); assert.equal(f.nodes.bvmfx.hidden, true);
  assert.equal(f.nodes.crtframe.hidden, false); assert.equal(f.nodes.crteffects.hidden, false);
  assert.doesNotMatch(f.video.style.filter, /hue-rotate|grayscale|bvm-blue/);
  f.click(crtButton(f, 'mode', 'classic')); f.click(crtButton(f, 'action', 'more'));
  chooseCrt(f, 'legacy'); assert.deepEqual(plain(f.app.S.bvm), saved);
  assert.equal(f.storage.get('mkt.bvm'), storedBvm); assert.deepEqual(videoStyles(f), legacy);
  assert.equal(f.nodes.bvmframe.hidden, false); assert.equal(f.nodes.bvmfx.hidden, false);
  assert.equal(f.nodes.crtframe.hidden, true); assert.equal(f.nodes.crteffects.hidden, true);
  assertSamePlayback(f, before); f.app.CRT.close();
  f.app.closePlayer(); assertNativeCrt(f);
});

test('CRT : OFF restaure exactement les dix styles natifs même lorsque BVM reste activé en préférence', () => {
  const f = crtFixture(); Object.assign(f.video.style, CRT_NATIVE); f.app.play('b', true);
  const before = playbackSnapshot(f); f.app.CRT.open();
  for (const pack of ['bvm32', 'bvm24', 'regie', 'megaview', 'clean']) {
    chooseCrt(f, pack); f.click(crtButton(f, 'mode', 'classic')); chooseCrt(f, 'off');
    assertNativeCrt(f, CRT_NATIVE, pack); assert.equal(f.app.S.bvm.enabled, true); assertSamePlayback(f, before, pack);
  }
  assert.equal(f.app.scanActive(), false); f.app.CRT.close(); assertNativeCrt(f);
});

test('CRT : wide/classic/clean utilisent la même vidéo, sans dépassement et avec une bordure métallique ≤ 40 px', () => {
  const f = crtFixture({ bvm: false }); Object.assign(f.video.style, CRT_NATIVE); f.app.play('b', true);
  const before = playbackSnapshot(f); f.app.CRT.open();
  for (const [width, height] of [[1280, 720], [1920, 1080], [3840, 2160]]) {
    f.context.innerWidth = width; f.context.innerHeight = height;
    f.nodes.pl.rect = { left: 0, top: 0, right: width, bottom: height, width, height };
    for (const pack of ['bvm32', 'bvm24', 'regie', 'megaview', 'clean']) for (const mode of ['wide', 'classic']) {
      chooseCrt(f, pack); f.click(crtButton(f, 'mode', mode)); f.resize();
      const r = f.video.getBoundingClientRect(), expected = f.context.CrtPacks.frameRect(pack, mode, width, height);
      assert.deepEqual({ left: r.left, top: r.top, width: r.width, height: r.height },
        { left: expected.left, top: expected.top, width: expected.width, height: expected.height }, pack + '/' + mode);
      assert.ok(r.left >= 0 && r.top >= 0 && r.right <= width + .01 && r.bottom <= height + .01);
      assert.ok(expected.border >= 0 && expected.border <= 40, pack + '/' + mode + ' bordure');
      if (mode === 'classic') assert.ok(Math.abs(r.width / r.height - 4 / 3) < .00001);
      if (pack === 'clean' && mode === 'wide') assert.deepEqual(r, { left: 0, top: 0, width, height, right: width, bottom: height });
      if (pack !== 'clean' && mode === 'wide') assert.ok(r.left <= 40 && r.top <= 40 && width - r.right <= 40 && height - r.bottom <= 40);
      assert.equal(f.nodes.crtframe.hidden, pack === 'clean'); assert.equal(f.nodes.crteffects.hidden, false);
      assert.equal(f.nodes.crteffects.style.left, r.left + 'px'); assert.equal(f.nodes.crteffects.style.width, r.width + 'px');
      const edges = {
        left: { left: 0, top: 0, width: r.left, height },
        right: { left: r.right, top: 0, width: width - r.right, height },
        top: { left: r.left, top: 0, width: r.width, height: r.top },
        bottom: { left: r.left, top: r.bottom, width: r.width, height: height - r.bottom }
      };
      for (const edge of f.crtEdges) for (const [key, expectedValue] of Object.entries(edges[edge.getAttribute('data-crt-edge')])) {
        assert.match(edge.style[key], /^-?[\d.]+px$/, pack + '/' + mode + ' ' + edge.id + '.' + key + ' défini');
        assert.ok(Number.isFinite(parseFloat(edge.style[key])), edge.id + '.' + key + ' fini');
        assert.ok(Math.abs(parseFloat(edge.style[key]) - expectedValue) < .00001, edge.id + '.' + key + ' rectangle exact');
        if (key === 'width' || key === 'height') assert.ok(parseFloat(edge.style[key]) >= 0, edge.id + '.' + key + ' positif');
      }
      assertSamePlayback(f, before, pack + '/' + mode);
    }
  }
  chooseCrt(f, 'off'); assertNativeCrt(f);
});

test('CRT : les réapplications et changements de pack ne cumulent ni filtre pro ni ancien filtre BVM', () => {
  const f = crtFixture(); Object.assign(f.video.style, CRT_NATIVE); f.app.play('b', true); f.app.CRT.open();
  const before = playbackSnapshot(f);
  for (let turn = 0; turn < 4; turn++) for (const pack of ['bvm32', 'regie', 'bvm24', 'megaview', 'clean']) {
    chooseCrt(f, pack); const preset = f.context.CrtPacks.catalog.find(item => item.id === pack);
    const expected = CRT_NATIVE.filter + (preset.filter ? ' ' + preset.filter : '');
    for (let apply = 0; apply < 5; apply++) { f.app.applyBvm(); assert.equal(f.video.style.filter, expected, pack + '/' + apply); }
    assert.doesNotMatch(f.video.style.filter, /hue-rotate|grayscale|bvm-blue/); assertSamePlayback(f, before);
  }
  chooseCrt(f, 'off'); assertNativeCrt(f);
});

test('CRT : les contrôles intensité/pas/grille/tone et les entrées Régie passent par les clics délégués', () => {
  const f = crtFixture({ bvm: false }); Object.assign(f.video.style, CRT_NATIVE); f.app.play('b', true); f.app.CRT.open();
  chooseCrt(f, 'regie'); const before = playbackSnapshot(f);
  f.app.CRT.set('intensity', 35); f.click(crtButton(f, 'action', 'more')); assert.equal(f.app.CRT.state().intensity, 35);
  f.app.CRT.set('intensity', 0); f.click(crtButton(f, 'action', 'less')); assert.equal(f.app.CRT.state().intensity, 0);
  assert.equal(f.app.scanActive(), false); assert.equal(f.nodes.crteffects.style['--crt-opacity'], '0');
  f.app.CRT.set('intensity', 22); f.click(crtButton(f, 'action', 'more')); assert.equal(f.nodes.crtintensity.textContent, '23 %');
  assert.equal(f.nodes.crteffects.style['--crt-opacity'], '0.23');
  for (const pitch of [2, 3]) { f.click(crtButton(f, 'action', 'pitch' + pitch)); assert.equal(f.app.CRT.state().pitch, pitch); assert.equal(f.nodes.crteffects.style['--crt-pitch'], pitch + 'px'); }
  for (const mask of ['off', 'aperture', 'shadow']) { f.click(crtButton(f, 'action', 'mask')); assert.equal(f.app.CRT.state().mask, mask); assert.ok(f.nodes.crteffects.classList.contains('crt-mask-' + mask)); }
  const toned = f.video.style.filter; assert.notEqual(toned, CRT_NATIVE.filter);
  f.click(crtButton(f, 'action', 'tone')); assert.equal(f.app.CRT.state().tone, false); assert.equal(f.video.style.filter, CRT_NATIVE.filter);
  f.app.applyBvm(); assert.equal(f.video.style.filter, CRT_NATIVE.filter);
  f.click(crtButton(f, 'action', 'tone')); assert.equal(f.video.style.filter, toned);
  for (const [action, input] of [['input-sdi1', 'SDI 1'], ['input-sdi2', 'SDI 2'], ['input-hdmi', 'HDMI'], ['input-rgb', 'RGB']]) {
    const button = crtButton(f, 'action', action), child = f.element('crt-input-label', 'SPAN'); button.appendChild(child); f.click(child);
    assert.equal(f.app.CRT.state().input, input); assert.equal(f.nodes.crtinputname.textContent, input); assert.equal(button.getAttribute('aria-pressed'), 'true');
  }
  assertSamePlayback(f, before);
});

for (const sequence of [
  ['bvm32', 'legacy', 'off'], ['legacy', 'bvm32', 'off'],
  ['off', 'bvm32', 'legacy', 'off'], ['bvm32', 'off', 'legacy', 'off']
]) test('CRT : guide, transitions ' + sequence.join(' → ') + ', fermeture et restauration native exacte', () => {
  const f = crtFixture(); Object.assign(f.video.style, CRT_NATIVE); f.app.play('b', true);
  f.app.CRT.set('pack', sequence[0]); const before = playbackSnapshot(f); f.app.openPlayerGuide();
  const list = f.nodes.pglist, markup = f.nodes.plguidebody.innerHTML; list.scrollLeft = 213; list.scrollTop = 117;
  f.crtOpeners[2].focus(); f.click(f.crtOpeners[2]);
  for (const pack of sequence) {
    chooseCrt(f, pack); if (!['legacy', 'off'].includes(pack)) f.click(crtButton(f, 'mode', 'classic'));
    assert.equal(f.app.S.guideOpen, true); assert.equal(f.nodes.crtframe.hidden, true); assert.equal(f.nodes.bvmframe.hidden, true);
    assert.equal(f.nodes.crteffects.hidden, ['legacy', 'off'].includes(pack)); assert.equal(f.nodes.bvmfx.hidden, pack !== 'legacy');
    const r = f.video.getBoundingClientRect(), air = f.nodes.pgair.getBoundingClientRect();
    assert.ok(r.left >= air.left && r.top >= air.top && r.right <= air.right + .01 && r.bottom <= air.bottom + .01, pack + ' aperçu borné');
    if (pack === 'off') assert.equal(r.width, air.width); else if (pack !== 'legacy') assert.ok(Math.abs(r.width / r.height - 4 / 3) < .00001);
    assert.equal(f.nodes.pglist, list); assert.equal(f.nodes.plguidebody.innerHTML, markup); assert.equal(list.scrollLeft, 213); assert.equal(list.scrollTop, 117);
    assertSamePlayback(f, before, pack);
  }
  f.key('Green'); assert.equal(f.app.CRT.isOpen(), false); assert.equal(f.app.S.guideOpen, true); assert.equal(f.doc.activeElement, f.crtOpeners[2]);
  f.app.closePlayerGuide(); assert.equal(f.app.S.guideOpen, false); assertNativeCrt(f); assertSamePlayback(f, before);
  f.app.closePlayer(); assertNativeCrt(f);
});

test('CRT : pack/mode/intensité/entrée ne modifient ni URL, callbacks, file, lecteurs ni plein écran (MP4/HLS/DASH)', () => {
  for (const suffix of ['mp4', 'm3u8', 'mpd']) {
    const f = crtFixture({ urls: ['a.' + suffix, 'b.' + suffix, 'c.' + suffix] });
    if (suffix === 'mpd') f.installDash(); f.doc.fullscreenElement = f.doc.documentElement;
    f.app.play('b', true); const before = playbackSnapshot(f), queue = f.app.S.zapQueue;
    f.app.CRT.open();
    for (const pack of ['bvm32', 'bvm24', 'regie', 'megaview', 'clean', 'off', 'legacy']) {
      chooseCrt(f, pack);
      for (const mode of ['wide', 'classic']) f.click(crtButton(f, 'mode', mode));
      for (const action of ['less', 'more', 'pitch2', 'pitch3', 'mask', 'tone', 'input-sdi2', 'input-hdmi', 'input-rgb']) f.click(crtButton(f, 'action', action));
      assertSamePlayback(f, before, suffix + '/' + pack); assert.equal(f.app.S.zapQueue, queue);
    }
    f.click(crtButton(f, 'action', 'close')); assertSamePlayback(f, before, suffix + ' fermeture');
  }
});

test('CRT : les couches restent frères de la vidéo, OSD/infos/horloge et textes du guide ne sont jamais filtrés', () => {
  const f = crtFixture(); f.app.play('b', true); f.app.CRT.set('pack', 'megaview'); f.app.openPlayerGuide();
  assert.equal(f.nodes.crteffects.parentNode, f.nodes.pl); assert.equal(f.video.parentNode, f.nodes.pl);
  for (const el of [f.nodes.plinfo, f.nodes.bvmosd, f.nodes.clock, f.nodes.pgdetailnow, f.nodes.pgdetailchannel]) {
    assert.equal(f.nodes.crteffects.contains(el), false); assert.equal(f.video.contains(el), false);
    for (let ancestor = el; ancestor; ancestor = ancestor.parentNode) assert.ok(!ancestor.style.filter || ancestor.style.filter === 'none', ancestor.id + ' non filtré');
  }
  assert.match(f.video.style.filter, /brightness\(1\.04\)/);
  const css = fs.readFileSync(path.join(root, 'crt-packs.css'), 'utf8');
  for (const block of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (/(?:^|;)\s*filter\s*:/.test(block[2]))
    assert.doesNotMatch(block[1], /#pl(?:\b|\s)|\.pl(?:\b|\s)|clock|pl-info|pl-guide|pg-detail/);
  assert.match(css, /\.crt-effects\s*\{[^}]*pointer-events\s*:\s*none/);
  assert.match(css, /\.crt-scan,\.crt-mask,\.crt-glare\s*\{[^}]*pointer-events\s*:\s*none/);
});

test('CRT : persistance réelle, copie isolée de state et rejet des clés/packs inconnus sans toucher BVM', () => {
  const f = crtFixture(), bvm = f.storage.get('mkt.bvm'); f.app.CRT.open(); chooseCrt(f, 'regie');
  for (const [key, value] of Object.entries({ mode: 'classic', intensity: 25, pitch: 2, mask: 'off', input: 'HDMI', tone: false })) f.app.CRT.set(key, value);
  const expected = { pack: 'regie', mode: 'classic', intensity: 25, pitch: 2, mask: 'off', input: 'HDMI', tone: false };
  assert.deepEqual(plain(f.app.CRT.state()), expected); assert.deepEqual(JSON.parse(f.storage.get('mkt.crtPacks')), expected);
  const copy = f.app.CRT.state(); copy.pack = 'off'; copy.intensity = 1; assert.deepEqual(plain(f.app.CRT.state()), expected);
  const stored = f.storage.get('mkt.crtPacks'); f.app.CRT.set('unknown', 9); f.app.CRT.set('pack', 'missing');
  assert.equal(f.storage.get('mkt.crtPacks'), stored); assert.equal(f.storage.get('mkt.bvm'), bvm);
  const fresh = crtFixture({ stored: { 'mkt.crtPacks': stored, 'mkt.bvm': bvm } });
  assert.deepEqual(plain(fresh.app.CRT.state()), expected); assert.equal(fresh.app.CRT.isOpen(), false);
  assert.equal(crtButton(fresh, 'pack', 'regie').getAttribute('aria-pressed'), 'true');
});

test('CRT : un stockage corrompu reprend legacy et les défauts sans erreur ni perte des préférences BVM', () => {
  const savedBvm = JSON.stringify({ ...BVM_DEFAULTS, scan: 'off', phase: -19, bright: 123 });
  for (const stored of ['{invalide', 'null', '42', '[]', '"incorrect"', '{"pack":"unknown","mode":"cinema","intensity":null,"pitch":"bad","mask":"bad","input":"SCART"}']) {
    const f = crtFixture({ stored: { 'mkt.crtPacks': stored, 'mkt.bvm': savedBvm } });
    assert.deepEqual(plain(f.app.CRT.state()), CRT_DEFAULTS, stored); assert.equal(f.storage.get('mkt.bvm'), savedBvm);
    assert.doesNotThrow(() => { f.app.play('b', true); f.app.CRT.open(); f.app.CRT.close(); f.app.closePlayer(); });
  }
});

test('CRT : clavier numérique, couleurs/CH et raccourcis arrière-plan sont consommés par le dialogue modal', () => {
  for (const numeric of [true, false]) {
    const f = crtFixture({ numeric }); f.app.S.fav = []; f.app.play('b', true); f.app.CRT.open();
    const before = playbackSnapshot(f), state = plain(f.app.CRT.state()), focus = f.doc.activeElement;
    const keys = [...'0123456789'].flatMap(digit => [[digit, 0, {}], ['Unidentified', 48 + Number(digit), {}], ['Unidentified', 96 + Number(digit), {}], ['Unidentified', 0, { code: 'Numpad' + digit }]]);
    keys.push(['Yellow', 0, {}], ['ColorF2Yellow', 0, {}], ['', 405, {}], ['Blue', 0, {}], ['ColorF3Blue', 0, {}], ['', 406, {}],
      ['ColorF0Red', 0, {}], ['', 403, {}], ['ChannelUp', 0, {}], ['', 427, {}], ['ChannelDown', 0, {}], ['', 428, {}],
      ['PageUp', 0, {}], ['PageDown', 0, {}], ['Delete', 0, {}], ['G', 0, {}], ['Guide', 458, {}], ['R', 0, {}], ['B', 0, {}], ['F', 0, {}]);
    for (const [key, code, options] of keys) {
      const event = f.key(key, code, options); assert.ok(event.prevented && event.stopped, key + '/' + code);
      assertNoNumber(f); assertSamePlayback(f, before); assert.equal(f.doc.activeElement, focus); assert.equal(f.app.S.guideOpen, false);
      assert.deepEqual(plain(f.app.CRT.state()), state); assert.deepEqual(f.app.S.fav, []); assert.equal(f.app.S.pendingHide, null);
    }
    f.advance(750); assertSamePlayback(f, before);
  }
});

test('CRT : ouvrir puis fermer annule le numéro en attente, sans validation tardive', () => {
  const f = crtFixture(); f.app.play('b', true); enterNumber(f, 103); const before = playbackSnapshot(f);
  f.key('P'); assertNoNumber(f); f.key('Green'); assertNoNumber(f); f.advance(750); assertSamePlayback(f, before);
  enterNumber(f, 101); f.app.CRT.set('pack', 'regie'); assertNoNumber(f); f.advance(750); assertSamePlayback(f, before);
});

test('CRT : Vert/Retour ferme d’abord le dialogue, jamais simultanément le guide ou le lecteur', () => {
  for (const guide of [false, true]) for (const [key, code] of [['Green', 0], ['ColorF1Green', 0], ['', 404], ['Escape', 0], ['GoBack', 0], ['', 10009]]) {
    const f = crtFixture(); f.doc.fullscreenElement = f.doc.documentElement; f.app.play('b', true);
    if (guide) f.app.openPlayerGuide(); const opener = f.crtOpeners[guide ? 2 : 1]; opener.focus(); f.click(opener);
    const before = playbackSnapshot(f); const repeated = f.key(key, code, { repeat: true });
    assert.ok(repeated.prevented && repeated.stopped); assert.equal(f.app.CRT.isOpen(), true);
    const event = f.key(key, code); assert.ok(event.prevented && event.stopped); assert.equal(f.app.CRT.isOpen(), false);
    assert.equal(f.nodes.crtmenu.hidden, true); assert.equal(f.nodes.crtmenu.getAttribute('aria-hidden'), 'true');
    assert.equal(f.app.S.guideOpen, guide); assert.equal(f.doc.activeElement, opener); assertSamePlayback(f, before);
    f.key('Green'); assert.equal(f.app.S.guideOpen, false); assert.equal(f.nodes.pl.hidden, !guide);
    assert.equal(f.doc.fullscreenElement, f.doc.documentElement); assert.equal(f.exits(), 0);
  }
});

test('CRT : flèches/alias TV naviguent dans le modal sans choisir, OK active une seule fois et ignore repeat', () => {
  const f = crtFixture(); f.app.play('b', true); const before = playbackSnapshot(f); const event = f.key('P');
  assert.ok(event.prevented && event.stopped); assert.equal(f.doc.activeElement, crtButton(f, 'pack', 'legacy'));
  f.key('Right'); assert.equal(f.doc.activeElement, crtButton(f, 'pack', 'off')); assert.equal(f.app.CRT.state().pack, 'legacy');
  f.key('Unidentified', 40); assert.equal(f.doc.activeElement, crtButton(f, 'pack', 'regie')); assert.equal(f.app.CRT.state().pack, 'legacy');
  let saves = 0; const save = f.context.localStorage.setItem;
  f.context.localStorage.setItem = (key, value) => { if (key === 'mkt.crtPacks') saves++; save(key, value); };
  const ok = f.key('OK'); assert.ok(ok.prevented && ok.stopped); assert.equal(saves, 1); assert.equal(f.app.CRT.state().pack, 'regie');
  f.key('Enter', 0, { repeat: true }); f.key('Unidentified', 13, { repeat: true }); assert.equal(saves, 1);
  assert.equal(f.doc.activeElement, crtButton(f, 'pack', 'regie')); assertSamePlayback(f, before);
  f.key('ArrowLeft'); assert.equal(f.doc.activeElement, crtButton(f, 'pack', 'bvm24'));
  f.key('ArrowUp'); assert.equal(f.doc.activeElement, crtButton(f, 'pack', 'legacy'));
});

test('CRT : Tab/Shift-Tab restent piégés dans le modal et sautent les contrôles désactivés', () => {
  const f = crtFixture(); f.app.play('b', true); f.app.CRT.open();
  for (const pack of ['legacy', 'off', 'regie']) {
    chooseCrt(f, pack);
    const buttons = f.nodes.crtmenu.querySelectorAll('button').filter(button => !button.disabled && button.offsetWidth > 0 && button.offsetHeight > 0);
    buttons.at(-1).focus(); f.key('Tab'); assert.equal(f.doc.activeElement, buttons[0]);
    f.key('Tab', 0, { shiftKey: true }); assert.equal(f.doc.activeElement, buttons.at(-1));
    for (let i = 0; i < buttons.length; i++) {
      const event = f.key('Tab'); assert.ok(event.prevented && event.stopped); assert.ok(buttons.includes(f.doc.activeElement));
      assert.ok(f.nodes.crtmenu.contains(f.doc.activeElement)); assert.equal(f.doc.activeElement.disabled, false);
    }
  }
});

test('CRT : boutons depuis guide/Réglages, raccourci P et appel direct open/close restaurent le focus', () => {
  const settings = crtFixture(); settings.click(settings.element('settings-tab', 'BUTTON', { 'data-go': 'settings' }));
  assert.equal(settings.app.S.view, 'settings'); assert.match(settings.nodes.app.innerHTML, /data-crt-open/);
  settings.crtOpeners[3].focus(); settings.click(settings.crtOpeners[3]); assert.equal(settings.app.CRT.isOpen(), true);
  chooseCrt(settings, 'bvm24'); assert.equal(settings.nodes.pl.hidden, true); assert.equal(settings.video.playCount, 0);
  settings.click(crtButton(settings, 'action', 'close')); assert.equal(settings.doc.activeElement, settings.crtOpeners[3]);
  assert.equal(settings.app.S.view, 'settings'); assert.equal(settings.nodes.crtmenu.hidden, true);
  const f = crtFixture(); f.app.play('b', true); f.app.openPlayerGuide(); f.crtOpeners[2].focus();
  f.key('p'); assert.equal(f.app.CRT.isOpen(), true); f.app.CRT.close(); assert.equal(f.doc.activeElement, f.crtOpeners[2]);
  f.app.CRT.open(); assert.equal(f.app.CRT.isOpen(), true); f.app.CRT.close(); assert.equal(f.app.S.guideOpen, true);
  assert.equal(f.crtOpeners[2].getAttribute('aria-expanded'), 'false'); assert.equal(f.crtOpeners[2].getAttribute('aria-controls'), 'crtmenu');
});

test('CRT : P ne détourne ni les champs éditables, ni les combinaisons modifiées, ni un appui répété', () => {
  for (const tag of ['INPUT', 'TEXTAREA', 'SELECT']) {
    const f = crtFixture(); const field = f.element('crt-key-field', tag); field.focus();
    const event = f.key('P'); assert.equal(event.prevented, false); assert.equal(f.app.CRT.isOpen(), false);
  }
  for (const mod of ['ctrlKey', 'altKey', 'metaKey']) {
    const f = crtFixture(); const event = f.key('P', 0, { [mod]: true }); assert.equal(event.prevented, false); assert.equal(f.app.CRT.isOpen(), false);
  }
  const editable = crtFixture(), field = editable.element('crt-editable', 'DIV'); field.isContentEditable = true; field.focus();
  assert.equal(editable.key('P').prevented, false); assert.equal(editable.app.CRT.isOpen(), false);
  const f = crtFixture(); assert.equal(f.key('P', 0, { repeat: true }).prevented, true); assert.equal(f.app.CRT.isOpen(), false);
});

test('CRT : les clics hors dialogue et les réglages désactivés ne percent pas la modalité', () => {
  const f = crtFixture(); f.app.S.fav = []; f.app.play('b', true); f.app.CRT.open(); const before = playbackSnapshot(f);
  const state = plain(f.app.CRT.state()), stored = f.storage.get('mkt.crtPacks');
  f.click(f.doc.rendered[2]); f.click(playerButton(f, 'fav')); f.click(playerButton(f, 'guide')); f.click(bvmButton(f, 'enabled'));
  for (const button of [...f.crtModes, ...f.crtActions.filter(button => button.disabled)]) f.click(button);
  assert.deepEqual(plain(f.app.CRT.state()), state); assert.equal(f.storage.get('mkt.crtPacks'), stored);
  assert.equal(f.app.S.guideOpen, false); assert.deepEqual(f.app.S.fav, []); assertSamePlayback(f, before);
  chooseCrt(f, 'bvm32'); const input = crtButton(f, 'action', 'input-hdmi'); assert.equal(input.disabled, true);
  f.click(input); assert.equal(f.app.CRT.state().input, 'SDI 1');
});

test('CRT : fermer le lecteur avec le modal ouvert ferme aussi le dialogue et restitue le natif', () => {
  const f = crtFixture(); Object.assign(f.video.style, CRT_NATIVE); const focus = f.doc.activeElement; f.app.play('b', true);
  f.app.CRT.open(); chooseCrt(f, 'megaview'); f.app.closePlayer();
  assert.equal(f.app.CRT.isOpen(), false); assert.equal(f.nodes.crtmenu.hidden, true); assertNativeCrt(f);
  assert.equal(f.nodes.pl.hidden, true); assert.equal(f.doc.activeElement, focus); assert.deepEqual(f.queue(), []);
});

test('CRT : le module absent est une option explicite de fixture, le BVM et les raccourcis originaux restent fonctionnels', () => {
  const f = fixture({ crtModule: false, bvm: true }); assert.equal(f.app.CRT, null); assert.equal(f.context.CrtPacks, undefined);
  Object.assign(f.video.style, CRT_NATIVE); f.app.play('b', true); assert.equal(f.nodes.bvmframe.hidden, false);
  const before = playbackSnapshot(f); f.click(bvmButton(f, 'mono')); assert.equal(f.app.S.bvm.mono, true); assertSamePlayback(f, before);
  assert.match(f.video.style.filter, /grayscale\(1\)/); assert.equal(f.key('P').prevented, false); assert.equal(f.nodes.crtmenu.hidden, true);
  f.key('ArrowDown'); assert.equal(f.app.S.cur.id, 'a'); f.key('1'); assert.equal(f.app.S.guideOpen, true);
  f.key('Green'); assert.equal(f.app.S.guideOpen, false); f.key('Green'); assert.equal(f.nodes.pl.hidden, true); assertNativeCrt(f);
});

test('CRT : tally is-live/is-standby et data-crt-view restent isolés des classes globales et disparaissent en natif', () => {
  const f = crtFixture(); f.app.play('b', true); f.app.CRT.set('pack', 'regie');
  assert.equal(f.nodes.pl.getAttribute('data-crt-view'), 'regie');
  assert.equal(f.nodes.crttally.className, 'crt-tally is-standby'); assert.match(f.nodes.crttally.getAttribute('aria-label'), /rouge/);
  measured(f, 1920, 1080);
  f.video.onplaying(); assert.equal(f.nodes.crttally.className, 'crt-tally is-live'); assert.match(f.nodes.crttally.getAttribute('aria-label'), /vert/);
  assert.equal(f.nodes.crttally.classList.contains('live'), false); assert.equal(f.nodes.crttally.classList.contains('standby'), false);
  f.video.onwaiting(); assert.equal(f.nodes.crttally.className, 'crt-tally is-standby');
  f.app.CRT.set('pack', 'off'); assert.equal(f.nodes.pl.hasAttribute('data-crt-view'), false);
  f.app.CRT.set('pack', 'legacy'); assert.equal(f.nodes.pl.hasAttribute('data-crt-view'), false);
  f.app.CRT.set('pack', 'clean'); assert.equal(f.nodes.pl.getAttribute('data-crt-view'), 'clean');
  f.app.closePlayer(); assert.equal(f.nodes.pl.hasAttribute('data-crt-view'), false);
  const css = fs.readFileSync(path.join(root, 'crt-packs.css'), 'utf8');
  assert.match(css, /\.pl\[data-crt-view\]\s+\.pl-info\s*\{[^}]*z-index\s*:\s*4/);
});

// Barre temporaire du lecteur : timers déterministes, vrais sept boutons, aucun autofocus.
function actionsFixture(options = {}) { return fixture({ ...options, realPlayerToolbar: true }); }
function assertPlayerActions(f, visible, message = '') {
  assert.equal(f.nodes.plactions.hidden, !visible, message + ' hidden');
  assert.equal(f.nodes.plactions.getAttribute('aria-hidden'), String(!visible), message + ' aria-hidden');
}
function actionsTimer(f) {
  const id = f.app.S.actionsTimer;
  assert.ok(id && f.timers.has(id), 'délai de la barre effectivement armé');
  return id;
}
function assertNoActionsTimer(f) {
  assert.ok(!f.app.S.actionsTimer, 'aucun identifiant de délai résiduel');
  assert.equal(f.timers.has(f.app.S.actionsTimer), false, 'aucun délai actif pour la barre');
}
function focusPlayerAction(f, button = playerButton(f, 'fav')) {
  button.focus(); f.emit('focusin', button); return button;
}
function leavePlayerAction(f, button, target = f.nodes.pl) {
  target.focus(); f.emit('focusout', button, { relatedTarget: target });
}

test('Actions : le vrai HTML et la fixture ont exactement sept boutons, initialement hidden et aria-hidden=true', () => {
  assert.equal((html.match(/\bid="plactions"/g) || []).length, 1);
  const attrs = markupAttributes(playerToolbarMarkup[1]);
  assert.ok(Object.hasOwn(attrs, 'hidden')); assert.equal(attrs['aria-hidden'], 'true');
  assert.equal(attrs['data-player-menu'], undefined); assert.notEqual(attrs.role, 'menu'); assert.notEqual(attrs.role, 'dialog');
  const f = actionsFixture(), buttons = f.nodes.plactions.querySelectorAll('button');
  assertPlayerActions(f, false); assert.equal(buttons.length, 7);
  const signature = button => button.getAttribute('data-player-action') ||
    (button.hasAttribute('data-bvm') ? 'bvm:' + button.getAttribute('data-bvm') : 'crt');
  assert.deepEqual(buttons.map(signature), ['guide', 'fav', 'recall', 'bvm:enabled', 'controls', 'crt', 'back']);
  const realButtons = Array.from(playerToolbarMarkup[2].matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g));
  assert.equal(realButtons.length, 7);
  buttons.forEach((button, i) => {
    assert.equal(button.tagName, 'BUTTON'); assert.ok(button.hasAttribute('data-f'));
    assert.equal(button.closest('#plactions'), f.nodes.plactions); assert.equal(button.offsetWidth, 0);
    assert.equal(button.textContent, realButtons[i][2].replace(/<[^>]*>/g, ''));
    for (const [name, value] of Object.entries(markupAttributes(realButtons[i][1]))) assert.equal(button.getAttribute(name), value, name);
  });
  assert.equal(buttons[5], f.crtOpeners[1]); assert.equal(playerButton(f, 'back'), buttons[6]);
});

test('Actions : API et mouvements restent inertes hors lecture, sans timer, flux ni autofocus', () => {
  const f = actionsFixture(), focus = f.doc.activeElement, before = playbackSnapshot(f);
  assert.equal(typeof f.app.showPlayerActions, 'function'); assert.equal(typeof f.app.hidePlayerActions, 'function');
  assertNoActionsTimer(f); f.app.showPlayerActions();
  f.emit('window:mousemove', f.video, { clientX: 10, clientY: 20 });
  f.emit('window:pointermove', f.video, { clientX: 30, clientY: 40 }); f.click(f.video);
  assertPlayerActions(f, false); assertNoActionsTimer(f);
  assert.equal(f.doc.activeElement, focus); assertSamePlayback(f, before);
});

test('Actions : play affiche au lancement et éteint exactement après 4500 ms', () => {
  const f = actionsFixture(); f.app.play('b', true);
  assertPlayerActions(f, true); const id = actionsTimer(f); assert.equal(f.timers.get(id).at, 4500);
  assert.equal(f.doc.activeElement, f.nodes.pl);
  f.advance(4499); assertPlayerActions(f, true);
  f.advance(1); assertPlayerActions(f, false); assertNoActionsTimer(f); assert.equal(f.timers.has(id), false);
  assert.equal(f.doc.activeElement, f.nodes.pl);
});

test('Actions : show renouvelle un seul délai et neutralise l’ancien callback sans déplacer le focus', () => {
  const f = actionsFixture(); f.app.play('b', true); const focus = f.doc.activeElement, count = focus.focusCount;
  const first = actionsTimer(f); f.advance(4000); f.app.showPlayerActions(); const second = actionsTimer(f);
  assert.notEqual(second, first); assert.equal(f.timers.has(first), false); assert.equal(f.timers.get(second).at, 8500);
  f.advance(500); assertPlayerActions(f, true); assert.equal(f.app.S.actionsTimer, second);
  f.advance(3999); assertPlayerActions(f, true); f.advance(1); assertPlayerActions(f, false); assertNoActionsTimer(f);
  assert.equal(f.doc.activeElement, focus); assert.equal(focus.focusCount, count);
});

test('Actions : le mousemove fenêtre révèle sans autofocus, sans défilement et sans réveiller l’OSD', () => {
  const f = actionsFixture(); f.app.play('b', true); f.video.onplaying(); f.advance(4500);
  assertPlayerActions(f, false); const focus = f.doc.activeElement, count = focus.focusCount, scrolls = f.scrolls();
  const before = playbackSnapshot(f), info = f.nodes.plinfo.className, infoTimer = f.app.S.infoTimer;
  f.emit('window:mousemove', f.video, { clientX: 123, clientY: 456 });
  assertPlayerActions(f, true); actionsTimer(f);
  assert.equal(f.doc.activeElement, focus); assert.equal(focus.focusCount, count); assert.equal(f.scrolls(), scrolls);
  assert.equal(f.nodes.plinfo.className, info); assert.equal(f.app.S.infoTimer, infoTimer); assertSamePlayback(f, before);
});

test('Actions : pointermove fenêtre révèle et renouvelle le délai, sans autofocus sur les sept boutons', () => {
  const f = actionsFixture(); f.app.play('b', true); f.advance(4500);
  const focus = f.doc.activeElement, counts = f.playerToolbarButtons.map(button => button.focusCount);
  f.emit('window:pointermove', f.video, { clientX: 51, clientY: 62 }); const first = actionsTimer(f);
  f.advance(4000); f.emit('window:pointermove', f.video, { clientX: 53, clientY: 64 }); const second = actionsTimer(f);
  assert.equal(f.timers.has(first), false); assert.notEqual(second, first);
  f.advance(500); assertPlayerActions(f, true); f.advance(3999); assertPlayerActions(f, true);
  f.advance(1); assertPlayerActions(f, false); assertNoActionsTimer(f);
  assert.equal(f.doc.activeElement, focus); assert.deepEqual(f.playerToolbarButtons.map(button => button.focusCount), counts);
});

test('Actions : clic sur la vidéo renouvelle le délai, clic hors lecteur ne révèle rien', () => {
  const f = actionsFixture(); f.app.play('b', true); f.video.onplaying(); f.advance(4500);
  const before = playbackSnapshot(f), focus = f.doc.activeElement;
  f.click(f.nodes.shell); assertPlayerActions(f, false); assertNoActionsTimer(f);
  f.click(f.video); assertPlayerActions(f, true); const first = actionsTimer(f);
  f.advance(4000); f.click(f.video); const second = actionsTimer(f); assert.equal(f.timers.has(first), false);
  f.advance(500); assertPlayerActions(f, true); assert.equal(f.app.S.actionsTimer, second);
  f.advance(3999); assertPlayerActions(f, true); f.advance(1); assertPlayerActions(f, false);
  assert.equal(f.doc.activeElement, focus); assertSamePlayback(f, before);
});

test('Actions : les quatre flèches, alias TV et keyCode révèlent avant leurs comportements zap/favori/masquage existants', () => {
  for (const [direction, code] of [['Up', 38], ['Down', 40], ['Left', 37], ['Right', 39]]) {
    for (const [key, keyCode] of [['Arrow' + direction, 0], [direction, 0], ['Unidentified', code], ['', code]]) {
      const f = actionsFixture(); f.app.S.fav = []; f.app.play('b', true); f.advance(4500);
      const focus = f.doc.activeElement, count = focus.focusCount, plays = f.video.playCount;
      const event = f.key(key, keyCode); assert.ok(event.prevented && event.stopped, key + '/' + keyCode);
      assertPlayerActions(f, true, key + '/' + keyCode); actionsTimer(f);
      assert.equal(f.doc.activeElement, focus); assert.equal(focus.focusCount, count); assert.deepEqual(f.queue(), ['c', 'b', 'a']);
      if (direction === 'Up' || direction === 'Down') {
        assert.equal(f.app.S.cur.id, direction === 'Up' ? 'c' : 'a'); assert.equal(f.video.playCount, plays + 1);
      } else {
        assert.equal(f.app.S.cur.id, 'b'); assert.equal(f.video.playCount, plays);
        if (direction === 'Right') assert.deepEqual(f.app.S.fav, ['b']);
        else { assert.equal(f.app.S.pendingHide.id, 'b'); assert.equal(f.app.S.hidden.length, 0); }
      }
    }
  }
});

test('Actions : Tab révèle avant le focus et garde le cycle des sept commandes, y compris Shift-Tab et Retour', () => {
  const f = actionsFixture(); f.app.play('b', true); f.advance(4500); const first = playerButton(f, 'guide'), last = playerButton(f, 'back');
  const focus = first.focus;
  first.focus = function () { assertPlayerActions(f, true, 'avant restauration Tab'); focus.call(this); };
  const event = f.key('Tab'); assert.ok(event.prevented && event.stopped); assert.equal(f.doc.activeElement, first); actionsTimer(f);
  f.key('Tab', 0, { shiftKey: true }); assert.equal(f.doc.activeElement, last);
  f.key('Tab'); assert.equal(f.doc.activeElement, first);
  assert.equal(f.app.S.cur.id, 'b'); assert.deepEqual(f.queue(), ['c', 'b', 'a']);
});

test('Actions : une flèche depuis un bouton garde la navigation locale sans zap et les repeats ne relancent pas une file singleton', () => {
  const f = actionsFixture(); f.app.play('b', true); const button = focusPlayerAction(f, playerButton(f, 'guide'));
  const before = playbackSnapshot(f); f.app.hidePlayerActions(true);
  const event = f.key('Down'); assert.ok(event.prevented && event.stopped); assertPlayerActions(f, true);
  assert.notEqual(f.doc.activeElement, button); assert.ok(f.nodes.pl.contains(f.doc.activeElement)); assertSamePlayback(f, before);
  const single = actionsFixture({ urls: ['a.mp4'], order: ['a'] }); single.app.play('a', true); single.advance(4500);
  const same = playbackSnapshot(single); single.key('Unidentified', 40, { repeat: true }); assertPlayerActions(single, true);
  single.advance(4000); const first = actionsTimer(single); single.key('Up', 0, { repeat: true });
  assert.equal(single.timers.has(first), false); single.advance(500); assertPlayerActions(single, true); assertSamePlayback(single, same);
});

test('Actions : focusin sur un descendant du bouton renouvelle les 4500 ms sans changer le focus', () => {
  const f = actionsFixture(); f.app.play('b', true); const first = actionsTimer(f); f.advance(4000);
  const button = playerButton(f, 'fav'), child = f.element('actions-label', 'SPAN'); button.appendChild(child);
  button.focus(); const count = button.focusCount; f.emit('focusin', child); const second = actionsTimer(f);
  assert.equal(f.timers.has(first), false); assert.equal(f.timers.get(second).at, 8500);
  f.advance(500); assertPlayerActions(f, true); assert.equal(f.app.S.actionsTimer, second);
  assert.equal(f.doc.activeElement, button); assert.equal(button.focusCount, count);
});

test('Actions : expiration avec focus dans la barre la protège sans timer, même longtemps après', () => {
  const f = actionsFixture(); f.app.play('b', true); f.video.onplaying(); const button = focusPlayerAction(f), id = actionsTimer(f);
  f.advance(4500); assertPlayerActions(f, true); assertNoActionsTimer(f); assert.equal(f.timers.has(id), false);
  const before = playbackSnapshot(f); f.advance(9000); assertPlayerActions(f, true); assertNoActionsTimer(f);
  assert.equal(f.doc.activeElement, button); assertSamePlayback(f, before);
});

test('Actions : hide non forcé annule le délai mais protège le focus ; hide forcé masque aussi une barre focalisée', () => {
  const f = actionsFixture(); f.app.play('b', true); const button = focusPlayerAction(f), id = actionsTimer(f);
  f.app.hidePlayerActions(); assertPlayerActions(f, true); assertNoActionsTimer(f); assert.equal(f.timers.has(id), false);
  f.app.showPlayerActions(); const next = actionsTimer(f); f.app.hidePlayerActions(true);
  assertPlayerActions(f, false); assertNoActionsTimer(f); assert.equal(f.timers.has(next), false); assert.equal(f.doc.activeElement, button);
  f.advance(4500); assertPlayerActions(f, false); assertNoActionsTimer(f);
});

test('Actions : focusout vers le lecteur réarme le délai après une protection et laisse la barre s’éteindre', () => {
  const f = actionsFixture(); f.app.play('b', true); const button = focusPlayerAction(f);
  f.advance(4500); assertPlayerActions(f, true); assertNoActionsTimer(f);
  leavePlayerAction(f, button); const id = actionsTimer(f); assert.equal(f.timers.get(id).at, 9000);
  f.advance(4499); assertPlayerActions(f, true); f.advance(1); assertPlayerActions(f, false); assertNoActionsTimer(f);
  assert.equal(f.doc.activeElement, f.nodes.pl);
});

test('Actions : focusout entre deux boutons renouvelle sans masquer, puis protège le nouveau focus à expiration', () => {
  const f = actionsFixture(); f.app.play('b', true); const old = focusPlayerAction(f, playerButton(f, 'guide'));
  f.advance(4000); const first = actionsTimer(f), next = playerButton(f, 'fav');
  leavePlayerAction(f, old, next); const outTimer = actionsTimer(f); assert.equal(f.timers.has(first), false);
  f.emit('focusin', next); const inTimer = actionsTimer(f); assert.equal(f.timers.has(outTimer), false);
  f.advance(500); assertPlayerActions(f, true); assert.equal(f.app.S.actionsTimer, inTimer);
  f.advance(4000); assertPlayerActions(f, true); assertNoActionsTimer(f); assert.equal(f.doc.activeElement, next);
});

test('Actions : play et chaque vrai zapping affichent à nouveau et réinitialisent le délai sans changer la file ou le plein écran', () => {
  const f = actionsFixture(); f.doc.fullscreenElement = f.doc.documentElement; f.app.play('b', true); f.advance(4500);
  assertPlayerActions(f, false); f.app.play('a'); assertPlayerActions(f, true); const first = actionsTimer(f);
  f.advance(4000); f.key('ArrowUp'); assert.equal(f.app.S.cur.id, 'b'); assertPlayerActions(f, true);
  assert.equal(f.timers.has(first), false); const second = actionsTimer(f);
  f.advance(500); assertPlayerActions(f, true); assert.equal(f.app.S.actionsTimer, second);
  f.advance(4000); assertPlayerActions(f, false); f.key('ArrowDown'); assert.equal(f.app.S.cur.id, 'a'); assertPlayerActions(f, true);
  assert.deepEqual(f.queue(), ['c', 'b', 'a']); assert.equal(f.doc.fullscreenElement, f.doc.documentElement); assert.equal(f.exits(), 0);
});

test('Actions : fermer annule force malgré le focus puis relancer arme un nouveau délai sans extinction tardive', () => {
  const f = actionsFixture(), previous = f.doc.activeElement; f.app.play('b', true); focusPlayerAction(f); const old = actionsTimer(f);
  f.advance(4000); f.app.closePlayer(); assertPlayerActions(f, false); assertNoActionsTimer(f); assert.equal(f.timers.has(old), false);
  assert.equal(f.doc.activeElement, previous); assert.equal(f.nodes.pl.hidden, true);
  f.emit('window:mousemove', f.video, { clientX: 10, clientY: 20 }); assertPlayerActions(f, false); assertNoActionsTimer(f);
  f.advance(100); f.app.play('a', true); assertPlayerActions(f, true); const current = actionsTimer(f);
  assert.notEqual(current, old); f.advance(400); assertPlayerActions(f, true); assert.equal(f.app.S.actionsTimer, current);
  f.advance(4099); assertPlayerActions(f, true); f.advance(1); assertPlayerActions(f, false); assertNoActionsTimer(f);
});

test('Actions : ouvrir le guide cache force et annule le timer ; mouvements/clic/focus ne perturbent ni guide ni média', () => {
  const f = actionsFixture(); f.app.play('b', true); f.video.onplaying(); focusPlayerAction(f, playerButton(f, 'guide'));
  const id = actionsTimer(f); f.app.openPlayerGuide(); assertPlayerActions(f, false); assertNoActionsTimer(f); assert.equal(f.timers.has(id), false);
  const focus = f.doc.activeElement, before = playbackSnapshot(f), list = f.nodes.pglist, markup = f.nodes.plguidebody.innerHTML;
  list.scrollTop = 157; list.scrollLeft = 263;
  f.app.showPlayerActions(); f.emit('window:mousemove', f.video, { clientX: 90, clientY: 100 });
  f.emit('window:pointermove', f.video, { clientX: 95, clientY: 105 }); f.click(f.video); f.emit('focusin', focus);
  assert.equal(f.doc.activeElement, focus); assertPlayerActions(f, false); assertNoActionsTimer(f);
  assert.equal(list.scrollTop, 157); assert.equal(list.scrollLeft, 263);
  f.key('ArrowDown'); assert.ok(f.nodes.plguide.contains(f.doc.activeElement)); assert.notEqual(f.doc.activeElement, focus);
  assertPlayerActions(f, false); assertNoActionsTimer(f); f.advance(4500); assertPlayerActions(f, false);
  assert.equal(f.nodes.pglist, list); assert.equal(f.nodes.plguidebody.innerHTML, markup);
  // La navigation guide peut révéler sa cible, mais le mouvement du pointeur ci-dessus n’a rien rerendu.
  assertSamePlayback(f, before); assert.equal(f.app.S.guideOpen, true);
});

test('Actions : un menu interactif visible bloque les révélations mais conserve sa navigation clavier', () => {
  const f = actionsFixture(); f.app.play('b', true); f.video.onplaying(); f.app.hidePlayerActions(true);
  const menu = f.element('actions-dialog', 'DIV', { role: 'dialog', 'aria-hidden': 'false' });
  for (const button of f.doc.nav) menu.appendChild(button); f.doc.menus.push(menu); f.doc.nav[0].focus();
  const before = playbackSnapshot(f), focus = f.doc.activeElement;
  f.app.showPlayerActions(); f.emit('window:mousemove', f.video, { clientX: 11, clientY: 22 });
  f.emit('window:pointermove', f.video, { clientX: 33, clientY: 44 }); f.click(f.video);
  assertPlayerActions(f, false); assertNoActionsTimer(f); assert.equal(f.doc.activeElement, focus);
  const event = f.key('Down'); assert.ok(event.prevented && event.stopped); assert.equal(f.doc.activeElement, f.doc.nav[1]);
  assertPlayerActions(f, false); assertNoActionsTimer(f); assertSamePlayback(f, before);
  menu.hidden = true; f.emit('window:pointermove', f.video, { clientX: 55, clientY: 66 }); assertPlayerActions(f, true); actionsTimer(f);
});

test('Actions : packs CRT ouverts depuis le guide restent inertes aux mouvements et gardent le focus modal puis celui du guide', () => {
  const f = actionsFixture(); f.app.play('b', true); f.video.onplaying(); f.app.openPlayerGuide();
  const opener = f.crtOpeners[2]; opener.focus(); f.click(opener); assert.equal(f.app.CRT.isOpen(), true);
  const focus = f.doc.activeElement, before = playbackSnapshot(f), state = plain(f.app.CRT.state());
  f.app.showPlayerActions(); f.emit('window:mousemove', f.video, { clientX: 71, clientY: 82 });
  f.emit('window:pointermove', f.video, { clientX: 73, clientY: 84 }); f.click(f.video);
  assert.equal(f.doc.activeElement, focus); assertPlayerActions(f, false); assertNoActionsTimer(f);
  f.key('Right'); assert.ok(f.nodes.crtmenu.contains(f.doc.activeElement)); assertPlayerActions(f, false); assertNoActionsTimer(f);
  assert.deepEqual(plain(f.app.CRT.state()), state); assertSamePlayback(f, before);
  f.key('Green'); assert.equal(f.app.CRT.isOpen(), false); assert.equal(f.app.S.guideOpen, true); assert.equal(f.doc.activeElement, opener);
  assertPlayerActions(f, false); assertNoActionsTimer(f); assertSamePlayback(f, before);
});

test('Actions : fermer le guide révèle avant de restaurer un ancien bouton toolbar, puis protège son focus', () => {
  const f = actionsFixture(); f.app.play('b', true); f.video.onplaying(); const button = focusPlayerAction(f, playerButton(f, 'guide'));
  f.app.openPlayerGuide(); assertPlayerActions(f, false); assertNoActionsTimer(f); assert.ok(f.nodes.plguide.contains(f.doc.activeElement));
  const before = playbackSnapshot(f), originalFocus = button.focus; let restores = 0;
  button.focus = function () { restores++; assertPlayerActions(f, true, 'avant focus du bouton'); originalFocus.call(this); };
  f.app.closePlayerGuide(); assert.equal(restores, 1); assert.equal(f.doc.activeElement, button); assertPlayerActions(f, true); actionsTimer(f);
  assert.equal(f.app.S.guideOpen, false); assertSamePlayback(f, before);
  f.advance(4500); assertPlayerActions(f, true); assertNoActionsTimer(f);
  leavePlayerAction(f, button); f.advance(4500); assertPlayerActions(f, false); assertNoActionsTimer(f);
});

test('Actions : fermeture lecteur avec guide ouvert ne restaure ni bouton toolbar ni timer', () => {
  const f = actionsFixture(); f.app.play('b', true); const button = focusPlayerAction(f, playerButton(f, 'guide'));
  f.app.openPlayerGuide(); const count = button.focusCount; f.app.closePlayer();
  assert.equal(f.app.S.guideOpen, false); assert.equal(f.nodes.pl.hidden, true); assert.equal(button.focusCount, count);
  assertPlayerActions(f, false); assertNoActionsTimer(f); f.advance(4500); assertPlayerActions(f, false); assertNoActionsTimer(f);
});

test('Actions : blur et visibility cachent force une barre focalisée et annulent aussi la composition numérique sans toucher au média', () => {
  for (const kind of ['blur', 'visibility']) {
    const f = actionsFixture({ numeric: true }); f.app.play('b', true); f.video.onplaying(); const button = focusPlayerAction(f);
    enterNumber(f, 103); const id = actionsTimer(f), before = playbackSnapshot(f);
    if (kind === 'blur') f.blur(); else f.visibility(true);
    assertPlayerActions(f, false, kind); assertNoActionsTimer(f); assert.equal(f.timers.has(id), false); assertNoNumber(f);
    assert.equal(f.doc.activeElement, button); f.advance(4500); assertPlayerActions(f, false); assertSamePlayback(f, before);
    if (kind === 'visibility') { f.visibility(false); assertPlayerActions(f, false); assertNoActionsTimer(f); }
  }
});

test('Actions : révéler/cacher/focus/mouvements/clic préservent callbacks, file par identité, vidéo, média et fullscreen en MP4/HLS/DASH', () => {
  for (const suffix of ['mp4', 'm3u8', 'mpd']) {
    const f = actionsFixture({ urls: ['a.' + suffix, 'b.' + suffix, 'c.' + suffix] });
    if (suffix === 'mpd') f.installDash(); f.doc.fullscreenElement = f.doc.documentElement; f.app.play('b', true); f.video.onplaying();
    const before = playbackSnapshot(f), queue = f.app.S.zapQueue, video = f.video, media = f.media.slice(), styles = videoStyles(f);
    f.advance(4500); assertPlayerActions(f, false); f.app.showPlayerActions();
    f.emit('window:mousemove', f.video, { clientX: 100, clientY: 200 }); f.emit('window:pointermove', f.video, { clientX: 102, clientY: 202 });
    f.click(f.video); const button = focusPlayerAction(f); f.advance(4500); assertPlayerActions(f, true); assertNoActionsTimer(f);
    leavePlayerAction(f, button); f.advance(4500); assertPlayerActions(f, false); f.app.showPlayerActions(); f.app.hidePlayerActions(true);
    assertSamePlayback(f, before, suffix); assert.equal(f.app.S.zapQueue, queue, suffix + ' identité file'); assert.equal(f.nodes.vid, video);
    assert.equal(f.media.length, media.length); media.forEach((player, i) => assert.equal(f.media[i], player, suffix + ' identité média'));
    assert.deepEqual(videoStyles(f), styles, suffix + ' styles vidéo'); assertNoActionsTimer(f);
  }
});

test('Actions : mouvements et affichage ne valident ni n’annulent un numéro en cours ; validation à 750 ms reste unique', () => {
  const f = actionsFixture({ numeric: true }); f.app.play('b', true); f.app.hidePlayerActions(true); enterNumber(f, 103);
  const before = playbackSnapshot(f), numberTimer = f.app.S.numberTimer, focus = f.doc.activeElement;
  f.advance(200); f.emit('window:mousemove', f.video, { clientX: 1, clientY: 2 });
  f.emit('window:pointermove', f.video, { clientX: 3, clientY: 4 }); f.app.showPlayerActions(); f.app.hidePlayerActions(true);
  assert.equal(f.app.S.numberBuffer, '103'); assert.equal(f.app.S.numberTimer, numberTimer); assert.equal(f.doc.activeElement, focus);
  f.advance(549); assertSamePlayback(f, before); assert.equal(f.app.S.numberBuffer, '103');
  f.advance(1); assert.equal(f.app.S.cur.id, 'c'); assert.equal(f.video.playCount, before.plays + 1); assertNoNumber(f); assertPlayerActions(f, true);
  f.advance(750); assert.equal(f.video.playCount, before.plays + 1);
});

test('Actions : couleurs et anciens raccourcis 0/1/2 restent inchangés après extinction et mouvement souris', () => {
  const f = actionsFixture(); f.app.S.fav = []; f.doc.fullscreenElement = f.doc.documentElement; f.app.play('b', true); f.advance(4500);
  f.emit('window:mousemove', f.video, { clientX: 15, clientY: 25 });
  let event = f.key('0'); assert.ok(event.prevented && event.stopped); assert.deepEqual(f.app.S.fav, ['b']); assert.equal(f.app.S.cur.id, 'b');
  event = f.key('Yellow'); assert.ok(event.prevented && event.stopped); assert.equal(f.app.S.cur.id, 'c');
  event = f.key('ColorF3Blue'); assert.ok(event.prevented && event.stopped); assert.equal(f.app.S.cur.id, 'b');
  event = f.key('2'); assert.ok(event.prevented && event.stopped); assert.equal(f.app.S.cur.id, 'c');
  event = f.key('1'); assert.ok(event.prevented && event.stopped); assert.equal(f.app.S.guideOpen, true); assertPlayerActions(f, false); assertNoActionsTimer(f);
  f.key('1'); assert.equal(f.app.S.guideOpen, false); f.nodes.pl.focus();
  event = f.key('ColorF0Red'); assert.ok(event.prevented && event.stopped); assert.equal(f.app.S.pendingHide.id, 'c'); assert.equal(f.app.S.hidden.length, 0);
  event = f.key('ColorF1Green'); assert.ok(event.prevented && event.stopped); assert.equal(f.nodes.pl.hidden, true); assertPlayerActions(f, false); assertNoActionsTimer(f);
  assert.equal(f.doc.fullscreenElement, f.doc.documentElement); assert.equal(f.exits(), 0);
});

// Extension volontairement opt-in : les 226 scénarios antérieurs gardent leurs fixtures.
const CRT_STUDIO_DEFAULTS = { phase: 0, chroma: 100, bright: 100 };
function studioFixture(options = {}) { return crtFixture({ ...options, crtStudioControls: true }); }
function studioRange(f, key) {
  const range = f.crtStudioRanges.find(el => el.getAttribute('data-crt-studio') === key);
  assert.ok(range, 'range Studio ' + key); return range;
}
function studioOutput(f, key) {
  return f.crtStudioValues.find(el => el.getAttribute('data-crt-studio-value') === key);
}

test('CRT Studio : HTML expose vingt-trois choix et trois ranges/outputs/knobs ; les anciennes fixtures restent à sept', () => {
  const choices = Array.from(html.matchAll(/<button\b[^>]*data-crt-pack="([^"]+)"/g), m => m[1]);
  assert.equal(choices.length, 25); assert.equal(new Set(choices).size, 25);
  for (const pack of ['legacy', 'off', 'bvm32', 'bvm24', 'regie', 'megaview', 'clean', 'bvm20', 'pvm20', 'kv29'])
    assert.ok(choices.includes(pack), pack);
  assert.equal((html.match(/\bid="crtstudiopanel"/g) || []).length, 1);
  for (const key of ['phase', 'chroma', 'bright']) {
    const input = html.match(new RegExp('<input\\b([^>]*data-crt-studio="' + key + '"[^>]*)>'));
    assert.ok(input, 'input HTML ' + key); assert.equal(markupAttributes(input[1]).type, 'range');
    assert.match(html, new RegExp('<output\\b[^>]*data-crt-studio-value="' + key + '"'));
    assert.match(html, new RegExp('<[^>]+data-crt-knob="' + key + '"'));
  }
  assert.match(html, /<button\b[^>]*data-crt-studio-reset/);
  const old = fixture(); assert.equal(old.crtPacks.length, 7); assert.equal(old.crtStudioRanges.length, 0);
  assert.equal(old.nodes.crtstudiopanel, undefined);
  const f = studioFixture(); assert.equal(f.crtPacks.length, 10); assert.equal(f.crtStudioRanges.length, 3);
  assert.equal(f.nodes.crtstudiopanel.closest('#crtframe'), f.nodes.crtframe);
  assert.equal(f.nodes.crtstudiopanel.hasAttribute('data-player-menu'), false);
});

test('CRT Studio : sélectionner les nouveaux modèles charge les défauts 4:3 sans changer les anciens comportements set', () => {
  const f = studioFixture({ bvm: false }); f.app.play('b', true); f.app.CRT.open();
  const before = playbackSnapshot(f);
  for (const [pack, intensity, pitch] of [['bvm20', 25, 2], ['pvm20', 30, 3], ['kv29', 25, 3]]) {
    f.app.CRT.set('pack', 'off');
    for (const [key, value] of Object.entries({ mode: 'wide', intensity: 9, pitch: 2, mask: 'off' })) f.app.CRT.set(key, value);
    chooseCrt(f, pack);
    assert.deepEqual(plain(f.app.CRT.state()), { pack, mode: 'classic', intensity, pitch, mask: 'aperture', input: 'SDI 1', tone: true });
    assert.equal(f.nodes.crtmodelabel.textContent, '4:3'); assert.match(f.nodes.crtstatus.textContent, /4:3/);
    assert.match(f.nodes.crtstatus.textContent, pack === 'kv29' ? /inspiration KV-29X5/ : /authenti|origine|original/i);
    assert.equal(crtButton(f, 'mode', 'wide').disabled, false); assert.equal(crtButton(f, 'mode', 'classic').disabled, false);
    assertSamePlayback(f, before, pack);
  }
  for (const [key, value] of Object.entries({ mode: 'wide', intensity: 13, pitch: 2, mask: 'off' })) f.app.CRT.set(key, value);
  chooseCrt(f, 'regie');
  assert.deepEqual(plain(f.app.CRT.state()), { pack: 'regie', mode: 'wide', intensity: 13, pitch: 2, mask: 'shadow', input: 'SDI 1', tone: true });
  chooseCrt(f, 'bvm32'); assert.equal(f.app.CRT.state().mode, 'wide'); assert.equal(f.app.CRT.state().intensity, 13);
  assert.equal(f.app.CRT.state().pitch, 2); assert.equal(f.app.CRT.state().mask, 'aperture'); assertSamePlayback(f, before);
});

test('CRT Studio : les trois packs ajustent la même vidéo aux deux ratios, leurs FX et le tally instantané', () => {
  const f = studioFixture({ bvm: false }); Object.assign(f.video.style, CRT_NATIVE);
  f.doc.fullscreenElement = f.doc.documentElement; f.app.play('b', true);
  for (const pack of ['bvm20', 'pvm20', 'kv29']) {
    f.app.CRT.set('pack', pack);
    assert.ok(f.nodes.crteffects.classList.contains('crt-effect-' + pack), pack + ' FX');
    assert.ok(f.nodes.crtframe.classList.contains('crt-pack-' + pack), pack + ' châssis');
    assert.equal(f.nodes.crttally.className, 'crt-tally is-standby');
    const before = playbackSnapshot(f);
    for (const [mode, ratio] of [['wide', 16 / 9], ['classic', 4 / 3]]) {
      f.app.CRT.set('mode', mode); f.resize(); const r = f.video.getBoundingClientRect();
      assert.ok(Math.abs(r.width / r.height - ratio) < .00001, pack + '/' + mode);
      assert.ok(r.left >= 0 && r.top >= 0 && r.right <= f.context.innerWidth && r.bottom <= f.context.innerHeight);
      assert.equal(f.nodes.crteffects.style.width, r.width + 'px'); assert.equal(f.nodes.crteffects.style.height, r.height + 'px');
      assertSamePlayback(f, before, pack + '/' + mode);
    }
    f.video.onplaying(); assert.equal(f.nodes.crttally.className, 'crt-tally is-live');
    f.video.onwaiting(); assert.equal(f.nodes.crttally.className, 'crt-tally is-standby');
  }
  assert.equal(f.nodes.vid, f.video); assert.equal(f.doc.fullscreenElement, f.doc.documentElement);
});

test('CRT Studio : KV simule une fenêtre arrondie sans warp et restaure exactement borderRadius via OFF/legacy/guide/fermeture', () => {
  const f = studioFixture({ bvm: false }), native = { ...CRT_NATIVE, borderRadius: '11px 17px / 7px 9px' };
  Object.assign(f.video.style, native); f.app.play('b', true); const before = playbackSnapshot(f);
  f.app.CRT.set('pack', 'kv29'); const curvedRadius = f.video.style.borderRadius;
  assert.equal(curvedRadius, '0'); assert.match(f.video.style.clipPath, /^polygon\(/);
  assert.equal(f.video.style.transform, native.transform); assert.equal(f.video.style.objectFit, 'contain');
  for (const target of ['off', 'legacy']) {
    f.app.CRT.set('pack', target); assertNativeCrt(f, native, target);
    f.app.CRT.set('pack', 'kv29'); f.app.openPlayerGuide();
    f.app.CRT.set('pack', target); f.app.closePlayerGuide(); assertNativeCrt(f, native, 'guide → ' + target);
    f.app.CRT.set('pack', 'kv29');
  }
  f.app.openPlayerGuide(); f.app.closePlayerGuide();
  assert.equal(f.video.style.borderRadius, curvedRadius); assert.equal(f.video.style.transform, native.transform);
  assertSamePlayback(f, before); f.app.closePlayer(); assertNativeCrt(f, native);
});

test('CRT Studio : API indépendante, copie isolée, clamps et persistance distincte sans élargir state', () => {
  const f = studioFixture(), bvm = f.storage.get('mkt.bvm');
  assert.equal(typeof f.app.CRT.studioState, 'function'); assert.equal(typeof f.app.CRT.setStudio, 'function');
  assert.deepEqual(plain(f.app.CRT.studioState()), CRT_STUDIO_DEFAULTS);
  assert.deepEqual(plain(f.app.CRT.state()), CRT_DEFAULTS);
  const copy = f.app.CRT.studioState(); copy.phase = 45; copy.chroma = 0; copy.bright = 40;
  assert.deepEqual(plain(f.app.CRT.studioState()), CRT_STUDIO_DEFAULTS);
  for (const [key, low, high] of [['phase', -45, 45], ['chroma', 0, 200], ['bright', 40, 160]]) {
    f.app.CRT.setStudio(key, -999); assert.equal(f.app.CRT.studioState()[key], low);
    f.app.CRT.setStudio(key, '999'); assert.equal(f.app.CRT.studioState()[key], high);
  }
  const expected = { phase: 45, chroma: 200, bright: 160 }, saved = f.storage.get('mkt.crtStudio');
  assert.deepEqual(JSON.parse(saved), expected);
  for (const key of ['contrast', 'pack', 'url', '__proto__']) f.app.CRT.setStudio(key, 1);
  assert.equal(f.storage.get('mkt.crtStudio'), saved); assert.equal(f.storage.get('mkt.bvm'), bvm);
  assert.deepEqual(plain(f.app.CRT.state()), CRT_DEFAULTS);
});

test('CRT Studio : recharge séparément ses trois valeurs et reprend les défauts après stockage corrompu', () => {
  const savedBvm = JSON.stringify({ ...BVM_DEFAULTS, phase: -17, chroma: 125, bright: 115 });
  const f = studioFixture({ stored: { 'mkt.bvm': savedBvm, 'mkt.crtStudio': '{"phase":21,"chroma":145,"bright":85}' } });
  assert.deepEqual(plain(f.app.CRT.studioState()), { phase: 21, chroma: 145, bright: 85 });
  assert.deepEqual(plain(f.app.CRT.state()), CRT_DEFAULTS); assert.equal(f.storage.get('mkt.bvm'), savedBvm);
  f.app.CRT.setStudio('phase', -12); const saved = f.storage.get('mkt.crtStudio');
  const fresh = studioFixture({ stored: { 'mkt.bvm': savedBvm, 'mkt.crtStudio': saved } });
  assert.deepEqual(plain(fresh.app.CRT.studioState()), { phase: -12, chroma: 145, bright: 85 });
  for (const corrupt of ['{broken', 'null', '"not-a-config"']) {
    const bad = studioFixture({ stored: { 'mkt.bvm': savedBvm, 'mkt.crtStudio': corrupt } });
    assert.deepEqual(plain(bad.app.CRT.studioState()), CRT_STUDIO_DEFAULTS); assert.equal(bad.storage.get('mkt.bvm'), savedBvm);
  }
});

test('CRT Studio : phase/chroma/bright ne filtrent que PVM, sans cumul ni reconnexion HLS', () => {
  const f = studioFixture({ bvm: false, urls: ['a.m3u8', 'b.m3u8', 'c.m3u8'] });
  Object.assign(f.video.style, CRT_NATIVE); f.doc.fullscreenElement = f.doc.documentElement; f.app.play('b', true);
  f.app.CRT.set('pack', 'pvm20'); const base = f.video.style.filter, before = playbackSnapshot(f), media = f.media[0];
  for (const [key, value] of Object.entries({ phase: 24, chroma: 150, bright: 120 })) f.app.CRT.setStudio(key, value);
  const tuned = f.video.style.filter; assert.notEqual(tuned, base); assert.match(tuned, /hue-rotate\(24deg\)/);
  assert.match(tuned, /saturate\(1\.5\)/); assert.match(tuned, /brightness\(1\.2\)/);
  for (let i = 0; i < 5; i++) { f.app.applyBvm(); f.resize(); assert.equal(f.video.style.filter, tuned); }
  assert.equal((tuned.match(/sepia\(/g) || []).length, 1); assert.equal((tuned.match(/hue-rotate\(/g) || []).length, 1);
  f.app.CRT.set('pack', 'bvm20'); const outside = f.video.style.filter;
  f.app.CRT.setStudio('phase', -15); assert.equal(f.video.style.filter, outside);
  assert.equal(f.nodes.plinfo.style.filter || '', ''); assert.equal(f.nodes.crtstudiopanel.style.filter || '', '');
  f.app.CRT.set('pack', 'pvm20'); assert.match(f.video.style.filter, /hue-rotate\(-15deg\)/);
  f.app.CRT.set('pack', 'off'); assertNativeCrt(f);
  assertSamePlayback(f, before); assert.equal(f.media[0], media); assert.equal(media.destroyed, false);
});

test('CRT Studio : handlers input/change actualisent ranges et outputs PVM sans modifier le BVM historique', () => {
  const f = studioFixture({ bvm: true }); f.app.play('b', true); f.app.CRT.set('pack', 'pvm20');
  const before = playbackSnapshot(f), bvm = plain(f.app.S.bvm), savedBvm = f.storage.get('mkt.bvm');
  assert.equal(f.nodes.crtstudiopanel.hidden, false);
  f.input(studioRange(f, 'phase'), '18'); f.change(studioRange(f, 'chroma'), '135'); f.input(studioRange(f, 'bright'), '110');
  assert.deepEqual(plain(f.app.CRT.studioState()), { phase: 18, chroma: 135, bright: 110 });
  for (const [key, value] of Object.entries({ phase: 18, chroma: 135, bright: 110 })) {
    assert.equal(String(studioRange(f, key).value), String(value));
    assert.match(String(studioOutput(f, key).textContent), new RegExp('(?:^|\\D)' + value + '(?:\\D|$)'));
  }
  assert.deepEqual(plain(f.app.S.bvm), bvm); assert.equal(f.storage.get('mkt.bvm'), savedBvm); assertSamePlayback(f, before);
});

test('CRT Studio : les handlers et reset sont inertes hors PVM, hors lecture, dans le guide et le dialogue', () => {
  const f = studioFixture({ bvm: false }); f.app.CRT.setStudio('phase', 17);
  const attempts = () => {
    const before = plain(f.app.CRT.studioState()), saved = f.storage.get('mkt.crtStudio');
    f.input(studioRange(f, 'phase'), '40'); f.change(studioRange(f, 'chroma'), '190'); f.click(f.crtStudioReset);
    assert.deepEqual(plain(f.app.CRT.studioState()), before); assert.equal(f.storage.get('mkt.crtStudio'), saved);
  };
  attempts(); f.app.play('b', true); f.app.CRT.set('pack', 'bvm20'); attempts();
  assert.equal(f.nodes.crtstudiopanel.hidden, true);
  f.app.CRT.set('pack', 'pvm20'); f.app.openPlayerGuide(); attempts();
  assert.equal(f.nodes.crtstudiopanel.hidden, true); f.app.closePlayerGuide();
  f.app.CRT.open(); const before = playbackSnapshot(f); attempts(); assertSamePlayback(f, before);
  f.app.CRT.close(); f.app.closePlayer(); attempts();
});

test('CRT Studio : reset délégué via un enfant fonctionne uniquement en lecture PVM et l’ouvreur CRT reste actif', () => {
  const f = studioFixture({ bvm: false }); f.app.play('b', true); f.app.CRT.set('pack', 'pvm20');
  const before = playbackSnapshot(f), savedBvm = f.storage.get('mkt.bvm');
  for (const [key, value] of Object.entries({ phase: -20, chroma: 160, bright: 75 })) f.app.CRT.setStudio(key, value);
  const child = f.element('studio-reset-label', 'SPAN'); f.crtStudioReset.appendChild(child); f.click(child);
  assert.deepEqual(plain(f.app.CRT.studioState()), CRT_STUDIO_DEFAULTS);
  assert.deepEqual(JSON.parse(f.storage.get('mkt.crtStudio')), CRT_STUDIO_DEFAULTS);
  for (const key of ['phase', 'chroma', 'bright']) assert.equal(Number(studioRange(f, key).value), CRT_STUDIO_DEFAULTS[key]);
  assert.equal(f.storage.get('mkt.bvm'), savedBvm); assertSamePlayback(f, before);
  f.crtOpeners[1].focus(); f.click(f.crtOpeners[1]); assert.equal(f.app.CRT.isOpen(), true);
  assert.equal(f.doc.activeElement, crtButton(f, 'pack', 'pvm20')); f.key('Green'); assert.equal(f.app.CRT.isOpen(), false);
});

test('CRT Studio : les flèches range restent natives, Tab rejoint le panel, Jaune/Bleu et CH± zappent comme BVM', () => {
  const f = studioFixture({ bvm: false }); f.app.play('b', true); f.app.CRT.set('pack', 'pvm20');
  const range = studioRange(f, 'phase'); range.focus(); const before = playbackSnapshot(f);
  for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) {
    const event = f.key(key); assert.equal(event.prevented, false, key); assert.equal(f.doc.activeElement, range); assertSamePlayback(f, before);
  }
  f.app.CRT.setStudio('phase', 17); f.crtStudioReset.focus();
  const ok = f.key('Enter'); assert.ok(ok.prevented && ok.stopped);
  assert.deepEqual(plain(f.app.CRT.studioState()), CRT_STUDIO_DEFAULTS); assertSamePlayback(f, before);
  f.crtStudioReset.focus(); const local = f.key('ArrowUp');
  assert.ok(local.prevented && local.stopped); assert.notEqual(f.doc.activeElement, f.crtStudioReset);
  assertSamePlayback(f, before, 'navigation locale du bouton Studio, sans zap');
  range.focus();
  f.key('Tab'); assert.ok(f.nodes.pl.contains(f.doc.activeElement));
  f.nodes.pl.focus(); let visited = false;
  for (let i = 0; i < 30; i++) { f.key('Tab'); if (f.nodes.crtstudiopanel.contains(f.doc.activeElement)) visited = true; }
  assert.equal(visited, true, 'le sélecteur des commandes lecteur inclut le panel Studio');
  for (const [key, code, expected] of [['Yellow', 0, 'c'], ['Blue', 0, 'a'], ['ChannelUp', 427, 'a'], ['ChannelDown', 428, 'c']]) {
    const zap = studioFixture({ bvm: false }); zap.app.play('b', true); zap.app.CRT.set('pack', 'pvm20');
    zap.doc.fullscreenElement = zap.doc.documentElement; studioRange(zap, 'phase').focus(); const queue = zap.queue();
    const event = zap.key(key, code); assert.ok(event.prevented && event.stopped, key);
    assert.equal(zap.app.S.cur.id, expected); assert.deepEqual(zap.queue(), queue);
    assert.equal(zap.doc.fullscreenElement, zap.doc.documentElement); assert.equal(zap.exits(), 0);
  }
});

test('CRT Studio : drag du knob PVM persiste sans reconnecter et cesse sur mouseup ou changement de pack', () => {
  const f = studioFixture({ bvm: false }); f.app.play('b', true); f.app.CRT.set('pack', 'pvm20');
  const knob = f.crtStudioKnobs.find(el => el.getAttribute('data-crt-knob') === 'phase');
  const before = playbackSnapshot(f); let prevented = false;
  f.emit('mousedown', knob, { clientY: 100, preventDefault() { prevented = true; } });
  f.emit('window:mousemove', knob, { clientY: 80 });
  assert.equal(prevented, true); assert.notEqual(f.app.CRT.studioState().phase, 0);
  const value = f.app.CRT.studioState().phase;
  assert.equal(JSON.parse(f.storage.get('mkt.crtStudio')).phase, value);
  f.emit('window:mouseup', knob); f.emit('window:mousemove', knob, { clientY: 0 });
  assert.equal(f.app.CRT.studioState().phase, value); assertSamePlayback(f, before);
  f.emit('mousedown', knob, { clientY: 100, preventDefault() {} }); f.app.CRT.set('pack', 'bvm20');
  f.emit('window:mousemove', knob, { clientY: 0 }); assert.equal(f.app.CRT.studioState().phase, value);
  f.app.CRT.set('pack', 'pvm20'); f.app.openPlayerGuide();
  f.emit('mousedown', knob, { clientY: 100, preventDefault() { assert.fail('drag interdit dans le guide'); } });
  f.emit('window:mousemove', knob, { clientY: 0 }); assert.equal(f.app.CRT.studioState().phase, value);
  f.app.closePlayerGuide(); f.app.CRT.open();
  f.emit('mousedown', knob, { clientY: 100, preventDefault() { assert.fail('drag interdit sous le dialogue'); } });
  f.emit('window:mousemove', knob, { clientY: 0 }); assert.equal(f.app.CRT.studioState().phase, value);
  f.app.CRT.close(); assertSamePlayback(f, before);
});

// Photos BVM-1310 : aucune extension du DOM simulé, sélection par la vraie API CRT.
const CRT_PHOTO_PACKS = ['bvm1310', 'bvm1310slim'];
function assertPhotoVideoRect(f, pack, mode, message) {
  const expected = f.context.CrtPacks.frameRect(pack, mode, f.context.innerWidth, f.context.innerHeight);
  const r = f.video.getBoundingClientRect();
  assert.deepEqual({ left: r.left, top: r.top, width: r.width, height: r.height },
    { left: expected.left, top: expected.top, width: expected.width, height: expected.height }, message);
  assert.ok(r.left >= -.00001 && r.top >= -.00001
    && r.right <= f.context.innerWidth + .00001 && r.bottom <= f.context.innerHeight + .00001, message + ' bornes');
  assert.ok(Math.abs(r.width / r.height - (mode === 'classic' ? 4 / 3 : 16 / 9)) < .00001, message + ' ratio');
  assert.equal(f.nodes.crteffects.style.left, r.left + 'px');
  assert.equal(f.nodes.crteffects.style.top, r.top + 'px');
  assert.equal(f.nodes.crteffects.style.width, r.width + 'px');
  assert.equal(f.nodes.crteffects.style.height, r.height + 'px');
  return r;
}

test('CRT Photo : deux sélections à 25 %/2 px/4:3, réglages habituels et persistance à sept clés sans toucher BVM', () => {
  for (const pack of CRT_PHOTO_PACKS) {
    const f = crtFixture({ bvm: false }); Object.assign(f.video.style, CRT_NATIVE);
    const savedBvm = f.storage.get('mkt.bvm'); f.app.play('b', true); const before = playbackSnapshot(f);
    f.app.CRT.set('pack', 'off');
    for (const [key, value] of Object.entries({ mode: 'wide', intensity: 9, pitch: 3, mask: 'off' })) f.app.CRT.set(key, value);
    f.app.CRT.set('pack', pack);
    const defaults = { pack, mode: 'classic', intensity: 25, pitch: 2, mask: 'aperture', input: 'SDI 1', tone: true };
    assert.deepEqual(plain(f.app.CRT.state()), defaults, pack + ' défauts de sélection');
    assert.deepEqual(JSON.parse(f.storage.get('mkt.crtPacks')), defaults);
    assert.equal(f.nodes.crtintensity.textContent, '25 %'); assert.equal(f.nodes.crtmodelabel.textContent, '4:3');
    assert.equal(f.nodes.crteffects.style['--crt-pitch'], '2px'); assert.equal(f.nodes.crteffects.style['--crt-opacity'], '0.25');
    assert.equal(f.video.style.filter, CRT_NATIVE.filter, pack + ' aucun profil couleur inventé');
    f.crtOpeners[1].focus(); f.click(f.crtOpeners[1]); assert.equal(f.app.CRT.isOpen(), true);
    for (const action of ['less', 'more', 'pitch2', 'pitch3', 'mask', 'tone']) assert.equal(crtButton(f, 'action', action).disabled, false, action);
    f.click(crtButton(f, 'action', 'more')); assert.equal(f.app.CRT.state().intensity, 26);
    f.click(crtButton(f, 'action', 'less')); assert.equal(f.app.CRT.state().intensity, 25);
    f.click(crtButton(f, 'action', 'pitch3')); assert.equal(f.app.CRT.state().pitch, 3);
    f.click(crtButton(f, 'mode', 'wide')); assert.equal(f.app.CRT.state().mode, 'wide');
    f.click(crtButton(f, 'action', 'mask')); assert.equal(f.app.CRT.state().mask, 'shadow');
    f.click(crtButton(f, 'action', 'tone')); assert.equal(f.app.CRT.state().tone, false);
    f.app.CRT.set('input', 'RGB');
    const custom = { pack, mode: 'wide', intensity: 25, pitch: 3, mask: 'shadow', input: 'RGB', tone: false };
    assert.deepEqual(plain(f.app.CRT.state()), custom); assert.deepEqual(JSON.parse(f.storage.get('mkt.crtPacks')), custom);
    const saved = f.storage.get('mkt.crtPacks'), copy = f.app.CRT.state(); copy.pack = 'off'; copy.intensity = 0;
    assert.deepEqual(plain(f.app.CRT.state()), custom);
    for (const key of ['photo', 'src', 'phase', 'unknown']) f.app.CRT.set(key, 'invalid');
    f.app.CRT.set('pack', 'not-a-pack'); assert.equal(f.storage.get('mkt.crtPacks'), saved);
    for (let repeat = 0; repeat < 3; repeat++) { f.app.applyBvm(); f.resize(); assert.equal(f.video.style.filter, CRT_NATIVE.filter); }
    f.key('Green'); assert.equal(f.app.CRT.isOpen(), false); assert.equal(f.doc.activeElement, f.crtOpeners[1]);
    assert.equal(f.storage.get('mkt.bvm'), savedBvm); assertSamePlayback(f, before, pack);
    const fresh = crtFixture({ bvm: false, stored: { 'mkt.crtPacks': saved, 'mkt.bvm': savedBvm } });
    assert.deepEqual(plain(fresh.app.CRT.state()), custom); assert.equal(fresh.storage.get('mkt.bvm'), savedBvm);
    Object.assign(fresh.video.style, CRT_NATIVE); fresh.app.play('b', true); assertPhotoVideoRect(fresh, pack, 'wide', pack + ' rechargé');
    fresh.app.CRT.set('pack', 'off'); assertNativeCrt(fresh);
  }
});

test('CRT Photo : une seule vidéo MP4/HLS/DASH, viewports portrait/8K et aperçu guide borné aux deux ratios', () => {
  for (const suffix of ['mp4', 'm3u8', 'mpd']) {
    const f = crtFixture({ bvm: false, urls: ['a.' + suffix, 'b.' + suffix, 'c.' + suffix] });
    if (suffix === 'mpd') f.installDash();
    Object.assign(f.video.style, CRT_NATIVE); f.doc.fullscreenElement = f.doc.documentElement; f.app.play('b', true);
    const before = playbackSnapshot(f), video = f.video, queue = f.app.S.zapQueue, savedBvm = f.storage.get('mkt.bvm');
    for (const [width, height] of [[1280, 720], [1920, 1080], [390, 844], [844, 390], [7680, 4320]]) {
      f.context.innerWidth = width; f.context.innerHeight = height;
      f.nodes.pl.rect = { left: 0, top: 0, right: width, bottom: height, width, height };
      for (const pack of CRT_PHOTO_PACKS) for (const mode of ['classic', 'wide']) {
        f.app.CRT.set('pack', pack); f.app.CRT.set('mode', mode); f.resize();
        assertPhotoVideoRect(f, pack, mode, suffix + '/' + pack + '/' + mode + '/' + width + '×' + height);
        assert.equal(f.nodes.bvmframe.hidden, true); assert.equal(f.nodes.bvmfx.hidden, true);
        assert.equal(f.video.style.objectFit, 'contain'); assert.equal(f.video.style.transform, CRT_NATIVE.transform);
        assert.equal(f.video, video); assert.equal(f.nodes.vid, video); assert.equal(f.app.S.zapQueue, queue);
        assertSamePlayback(f, before);
      }
    }
    f.app.openPlayerGuide(); const list = f.nodes.pglist, markup = f.nodes.plguidebody.innerHTML;
    list.scrollLeft = 213; list.scrollTop = 117; f.crtOpeners[2].focus(); f.click(f.crtOpeners[2]);
    for (const pack of CRT_PHOTO_PACKS) for (const [mode, ratio] of [['classic', 4 / 3], ['wide', 16 / 9]]) {
      f.app.CRT.set('pack', pack); f.click(crtButton(f, 'mode', mode)); f.resize();
      const r = f.video.getBoundingClientRect(), air = f.nodes.pgair.getBoundingClientRect();
      assert.ok(r.left >= air.left - .00001 && r.top >= air.top - .00001
        && r.right <= air.right + .00001 && r.bottom <= air.bottom + .00001, pack + '/' + mode + ' aperçu guide borné');
      assert.ok(Math.abs(r.width / r.height - ratio) < .00001, pack + '/' + mode + ' aperçu guide sans distorsion');
      assert.equal(f.nodes.crtframe.hidden, true); assert.equal(f.nodes.bvmframe.hidden, true);
      assert.equal(f.app.S.guideOpen, true); assert.equal(f.nodes.pglist, list); assert.equal(f.nodes.plguidebody.innerHTML, markup);
      assert.equal(list.scrollLeft, 213); assert.equal(list.scrollTop, 117); assertSamePlayback(f, before);
    }
    f.key('Green'); assert.equal(f.app.CRT.isOpen(), false); assert.equal(f.app.S.guideOpen, true);
    assert.equal(f.doc.activeElement, f.crtOpeners[2]); f.app.closePlayerGuide();
    assertPhotoVideoRect(f, 'bvm1310slim', 'wide', suffix + ' sortie guide');
    assert.equal(f.storage.get('mkt.bvm'), savedBvm); assertSamePlayback(f, before);
    f.app.CRT.set('pack', 'off'); assertNativeCrt(f); assertSamePlayback(f, before);
  }
});

test('CRT Photo : OFF/legacy/guide/fermeture restaurent exactement la vidéo et les préférences BVM historiques', () => {
  const saved = { ...BVM_DEFAULTS, scan: 'on', format: '4:3', underscan: true, phase: 17, chroma: 145,
    bright: 115, contrast: 135, blue: true, mono: true, hv: true, opacity: .54, pitch: 6 };
  const serializedBvm = JSON.stringify(saved);
  for (const pack of CRT_PHOTO_PACKS) {
    const native = { ...CRT_NATIVE, borderRadius: '11px 17px / 7px 9px' };
    const f = crtFixture({ stored: { 'mkt.bvm': serializedBvm } }); Object.assign(f.video.style, native); f.app.play('b', true);
    const legacyStyles = videoStyles(f), before = playbackSnapshot(f);
    function assertBvmUntouched() { assert.deepEqual(plain(f.app.S.bvm), saved); assert.equal(f.storage.get('mkt.bvm'), serializedBvm); }
    f.app.CRT.set('pack', pack); f.app.CRT.set('mode', 'wide');
    assertPhotoVideoRect(f, pack, 'wide', pack); assert.equal(f.video.style.filter, native.filter);
    f.app.openPlayerGuide(); assert.equal(f.nodes.crtframe.hidden, true); f.app.closePlayerGuide();
    assertPhotoVideoRect(f, pack, 'wide', pack + ' retour guide'); assertBvmUntouched(); assertSamePlayback(f, before);
    f.app.CRT.set('pack', 'legacy'); assert.deepEqual(videoStyles(f), legacyStyles, pack + ' retour BVM exact');
    assert.equal(f.nodes.bvmframe.hidden, false); assert.equal(f.nodes.bvmfx.hidden, false); assertBvmUntouched(); assertSamePlayback(f, before);
    for (const target of ['off', 'legacy']) {
      f.app.CRT.set('pack', pack); f.app.openPlayerGuide(); f.app.CRT.set('pack', target); f.app.closePlayerGuide();
      if (target === 'off') assertNativeCrt(f, native, pack + ' guide → OFF');
      else { assert.deepEqual(videoStyles(f), legacyStyles, pack + ' guide → BVM exact'); assert.equal(f.nodes.bvmframe.hidden, false); }
      assertBvmUntouched(); assertSamePlayback(f, before);
    }
    f.app.CRT.set('pack', pack); f.app.CRT.set('pack', 'off'); assertNativeCrt(f, native); assertBvmUntouched(); assertSamePlayback(f, before);
    f.app.CRT.set('pack', pack); f.app.CRT.open(); f.app.closePlayer();
    assert.equal(f.app.CRT.isOpen(), false); assertNativeCrt(f, native, pack + ' fermeture'); assertBvmUntouched();
  }
});

// Nouveaux choix photo : extension locale à ces seuls scénarios, fixtures 7/10/12 intactes.
const CRT_NEW_PHOTO_CHOICES = ['bvm20f1', 'pvm2950', 'pvm2950ears', 'pvmphoto20',
  'pvmwooddark', 'pvmwood', 'nesretro', 'pvmneutral', 'bvm20mask'];
function realPhotoChoiceMarkup() {
  return Array.from(html.matchAll(/<button\b([^>]*\bdata-crt-pack="([^"]+)"[^>]*)>([\s\S]*?)<\/button>/g),
    ([, attributes, pack, label]) => ({ attributes: markupAttributes(attributes), pack, label }));
}

test('CRT Catalogue 23 : vrais boutons uniques, tous les IDs HTML uniques, une vidéo et quatre playlists historiques', () => {
  const buttons = realPhotoChoiceMarkup();
  const expected = ['legacy', 'off', 'bvm32', 'bvm24', 'regie', 'megaview', 'clean',
    'bvm20', 'pvm20', 'kv29', 'bvm1310', 'bvm1310slim', ...CRT_NEW_PHOTO_CHOICES, 'broadcast21', 'sonyrack', 'sonyrackrgbcolor', 'sonyrackrgbsalon'];
  assert.equal(buttons.length, 25);
  assert.deepEqual(buttons.map(item => item.pack), expected, '22 anciens choix préservés, ajout Sony rack seulement à la fin');
  assert.deepEqual(Array.from(new Set(buttons.map(item => item.pack))), expected);
  const rack = buttons.find(item => item.pack === 'sonyrack');
  assert.equal(rack.attributes.id, 'crt-pack-sonyrack', 'bouton rack identifiable sans modifier les anciens IDs');
  assert.equal(rack.label.split('<small>')[0].trim(), 'Sony BVM — rack fourni');
  const choicesSection = html.match(/<div\b[^>]*\bid="crtchoices"[^>]*>([\s\S]*?)<\/div>/);
  assert.ok(choicesSection, 'conteneur réel du catalogue');
  for (const button of buttons) {
    assert.ok(Object.hasOwn(button.attributes, 'data-f'), button.pack + ' accessible à la navigation');
    assert.ok((button.attributes.class || '').split(/\s+/).includes('crt-choice'));
    assert.equal(button.attributes['aria-pressed'], button.pack === 'legacy' ? 'true' : 'false');
    assert.ok(button.label.replace(/<[^>]*>/g, '').trim(), button.pack + ' nom visible non vide');
    assert.match(choicesSection[1], new RegExp('data-crt-pack="' + button.pack + '"'), button.pack + ' dans le dialogue');
  }
  // Exclure les corps de scripts (playlists et templates JS) avant d’inventorier les vrais tags HTML.
  const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  const ids = Array.from(markup.matchAll(/<[a-z][\w:-]*\b([^<>]*?)>/gi), match => markupAttributes(match[1]).id).filter(Boolean);
  assert.equal(new Set(ids).size, ids.length, 'tous les identifiants HTML statiques sont uniques');
  const videos = Array.from(markup.matchAll(/<video\b([^>]*)>/gi), match => markupAttributes(match[1]));
  assert.equal(videos.length, 1); assert.equal(videos[0].id, 'vid', 'aucun second lecteur pour un cadre');
  const playlists = Array.from(html.matchAll(/<script\b([^>]*)>[\s\S]*?<\/script>/gi), match => markupAttributes(match[1]))
    .filter(attributes => attributes.type === 'text/plain');
  assert.deepEqual(playlists.map(attributes => attributes.id), ['fr-m3u', 'us-m3u', 'ca-m3u', 'pl-m3u']);
});

test('CRT Catalogue 21 : les deux modules livrés restent analysables en JavaScript ES5', () => {
  // Acorn est fourni par l’environnement ; aucun téléchargement, aucune dépendance de production ajoutée.
  const candidates = ['acorn', path.resolve(path.dirname(process.execPath), '..', 'lib', 'node_modules', 'intelephense', 'node_modules', 'acorn'),
    '/home/ubuntu/.nvm/versions/node/v22.23.4/lib/node_modules/intelephense/node_modules/acorn'];
  let acorn;
  for (const candidate of candidates) {
    try { acorn = require(candidate); break; }
    catch (error) { if (error.code !== 'MODULE_NOT_FOUND') throw error; }
  }
  assert.ok(acorn && typeof acorn.parse === 'function', 'Acorn doit être disponible pour prouver la syntaxe ES5, sans skip silencieux');
  for (const name of ['crt-packs.js', 'crt-monitor.js', 'crt-rgb.js']) {
    const moduleSource = fs.readFileSync(path.join(root, name), 'utf8');
    assert.doesNotThrow(() => acorn.parse(moduleSource, { ecmaVersion: 5, sourceType: 'script' }), name + ' ES5');
    const includes = Array.from(html.matchAll(/<script\b([^>]*)>/gi), match => markupAttributes(match[1]).src || '')
      .filter(src => src.split('?')[0] === name);
    assert.equal(includes.length, 1, name + ' chargé une fois dans le vrai HTML');
    assert.ok(html.indexOf('src="' + name) < html.lastIndexOf('<script>'), name + ' avant le démarrage applicatif');
  }
});

test('CRT Catalogue 21 : chaque nouveau bouton sélectionne une fois son défaut puis reprend ses réglages stockés sans reconnecter', () => {
  const markup = realPhotoChoiceMarkup();
  for (const pack of CRT_NEW_PHOTO_CHOICES) {
    const f = crtFixture({ bvm: false, urls: ['a.m3u8', 'b.m3u8', 'c.m3u8'] });
    Object.assign(f.video.style, CRT_NATIVE); f.app.play('b', true);
    f.app.CRT.set('mode', 'classic');
    const before = playbackSnapshot(f), video = f.video, media = f.media[0], savedBvm = f.storage.get('mkt.bvm');
    const originalFixtureControls = [...f.crtPacks], entry = markup.find(item => item.pack === pack);
    assert.ok(entry, pack + ' vrai bouton HTML');
    // Reproduire seulement ce vrai bouton, sans changer fixture(), studioFixture() ni leurs comptes.
    const button = f.element('new-photo-choice-' + pack, 'BUTTON', { ...entry.attributes });
    button.textContent = entry.label.replace(/<[^>]*>/g, ''); f.nodes.crtchoices.appendChild(button);
    f.app.CRT.open(); f.click(button); // Unique sélection du pack dans ce scénario.
    const mode = pack === 'bvm20f1' || pack === 'bvm20mask' ? 'wide' : 'classic';
    const expected = { pack, mode, intensity: 25, pitch: 2, mask: 'aperture', input: 'SDI 1', tone: true };
    assert.deepEqual(plain(f.app.CRT.state()), expected, pack + ' défaut de sélection');
    assert.deepEqual(JSON.parse(f.storage.get('mkt.crtPacks')), expected);
    assert.equal(button.getAttribute('aria-pressed'), 'true');
    assert.equal(f.nodes.crtmodelabel.textContent, mode === 'wide' ? '16:9' : '4:3');
    assertPhotoVideoRect(f, pack, mode, pack + ' défaut');
    assertSamePlayback(f, before, pack + ' sélection sans reconnexion');
    const custom = { ...expected, mode: mode === 'wide' ? 'classic' : 'wide', intensity: 13,
      pitch: 3, mask: 'off', input: 'RGB', tone: false };
    for (const [key, value] of Object.entries(custom).filter(([key]) => key !== 'pack')) f.app.CRT.set(key, value);
    f.app.CRT.close(); f.resize();
    assert.deepEqual(plain(f.app.CRT.state()), custom, pack + ' réglages explicites restent prioritaires');
    assertPhotoVideoRect(f, pack, custom.mode, pack + ' réglages explicites');
    assertSamePlayback(f, before, pack + ' réglages sans reconnexion');
    assert.equal(f.video, video); assert.equal(f.media[0], media); assert.equal(media.destroyed, false);
    assert.equal(f.storage.get('mkt.bvm'), savedBvm);
    assert.deepEqual(f.crtPacks, originalFixtureControls); assert.equal(f.crtPacks.length, 7);
    // Une reprise complète conserve aussi le témoin du profil déjà appliqué :
    // sa toute première migration est testée séparément dans pvmwood-mask.test.cjs.
    const stored = { 'mkt.crtPacks': f.storage.get('mkt.crtPacks'), 'mkt.bvm': savedBvm };
    if (pack === 'pvmwood') stored['mkt.pvmwoodTrinitron.v1'] = f.storage.get('mkt.pvmwoodTrinitron.v1');
    const fresh = crtFixture({ bvm: false, stored });
    assert.deepEqual(plain(fresh.app.CRT.state()), custom, pack + ' reprise, sans réappliquer defaultMode');
    assert.deepEqual(Object.keys(fresh.app.CRT.state()).sort(), ['input', 'intensity', 'mask', 'mode', 'pack', 'pitch', 'tone']);
    Object.assign(fresh.video.style, CRT_NATIVE); fresh.app.play('b', true);
    assertPhotoVideoRect(fresh, pack, custom.mode, pack + ' reprise vidéo');
    assert.equal(fresh.storage.get('mkt.bvm'), savedBvm);
  }
});
