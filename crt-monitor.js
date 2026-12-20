/* Mini Kodi TV — contrôleur indépendant des packs / BVM historique.
 * Runtime ES5 strict, aucune dépendance, aucune connexion/déconnexion média.
 *
 * Branchement : créer une instance avec le host décrit dans create(); déléguer
 * click(e.target), input(e.target) et handleKey(e) AVANT les handlers CRT/main.
 * B / Image appelle focus(). Les événements click/input NE sont PAS installés
 * ici (évite la double activation avec les délégations du lecteur).
 * CRT.layout utilise adjusted(rect). CRT.apply compose UNE FOIS filter(),
 * transform() et visibility() avec son propre profil, puis appelle apply().
 * sync()/apply() ne rappellent jamais host.refresh() et ne posent aucun style
 * filter/transform/visibility/géométrie sur la vidéo, sauf le reset temporaire
 * du transform pour mesurer une vidéo dont les dimensions ne sont pas en px.
 * getCanvasRect() est relatif au player ; les hotspots sont en % de cette toile.
 * Persistance : mkt.crtMonitor = {version:1,packs:{pack:{8 réglages}}}.
 * power/source sont transitoires : ON / live au démarrage et à chaque pack.
 * broadcast21 ajoute aperture/volume : normalize(value, true), 11 réglages
 * persistés avec bezelMask. pvmwood ajoute seulement bezelMask (9 persistés),
 * via normalize(value, false, true). Le rack RGB salon ajoute aperture seul.
 * Le masque n'est jamais une source média.
 * normalize(value) et filter(value) gardent leur contrat historique.
 * Aperture : convolution SVG locale légère, neutre à 0, sans boucle de rendu.
 * Volume : capture audio réelle sans preset ; le départ du pack ou du lecteur
 * rend le volume initial. Fermer le seul pupitre conserve le niveau choisi.
 * RESET remet aperture à 0 et volume au niveau capturé, jamais forcément 100 %.
 * Le host compose filter() sur la vidéo ; seuls ses clipPath sont copiés sur fx.
 * release() suspend l'instance ; un changement de getPack() la réactive au
 * prochain sync/getter (pas de nouvelle instance ni de DOM dupliqué).
 */
(function (root) {
  'use strict';
  var STORAGE = 'mkt.crtMonitor';
  var NUMBERS = {phase: [-45, 45, 0], chroma: [0, 200, 100], bright: [40, 160, 100], contrast: [40, 160, 100], aperture: [0, 100, 0], volume: [0, 100, 100]};
  var FLAGS = ['underscan', 'hv', 'blue', 'mono'];
  var KEYS = ['phase', 'chroma', 'bright', 'contrast', 'underscan', 'hv', 'blue', 'mono'];
  var EXTRAS = ['aperture', 'volume'], serial = 0;
  var NAMES = {phase: 'Phase', chroma: 'Chroma', bright: 'Luminosité', contrast: 'Contraste', aperture: 'Aperture', volume: 'Volume'};
  var ACTIONS = ['settings', 'close', 'format', 'wide', 'classic', 'scan', 'underscan', 'hv', 'blue', 'mono', 'power', 'source-smpte', 'source-info', 'source-live', 'mask', 'retro', 'reset'];
  var LABELS = {format: 'FORMAT', wide: '16:9', classic: '4:3', scan: 'SCANLINES', underscan: 'UNDERSCAN', hv: 'H/V DELAY', blue: 'BLUE ONLY', mono: 'MONO', power: 'POWER', 'source-smpte': 'MIRE SMPTE', 'source-info': 'TV INFO · DÉMO', 'source-live': 'DIRECT', reset: 'RESET POTARS', settings: 'IMAGE · B', close: 'FERMER · VERT', mask: 'MASQUE', retro: 'RETROARCH · JEUX / USB'};
  function own(value, key) { return Object.prototype.hasOwnProperty.call(value, key); }
  function finite(value, fallback) {
    if ((typeof value !== 'number' && typeof value !== 'string') || (typeof value === 'string' && !value.replace(/\s/g, ''))) return fallback;
    var n = Number(value);
    return isFinite(n) ? n : fallback;
  }
  function clamp(value, min, max, fallback) { return Math.max(min, Math.min(max, finite(value, fallback))); }
  function extendedPack(p) { return p === 'broadcast21'; }
  function apertureOnlyPack(p) { return p === 'sonyrackrgbsalon'; }
  function aperturePack(p) { return extendedPack(p) || apertureOnlyPack(p); }
  function numberKey(k, extended, apertureOnly) { return own(NUMBERS, k) && (extended || (apertureOnly && k === 'aperture') || EXTRAS.indexOf(k) < 0); }
  function normalize(value, extended, masked, apertureOnly) {
    var x = value && typeof value === 'object' ? value : {}, out = {}, i, k, r;
    for (k in NUMBERS) if (numberKey(k, extended === true, apertureOnly === true)) { r = NUMBERS[k]; out[k] = clamp(x[k], r[0], r[1], r[2]); }
    for (i = 0; i < FLAGS.length; i++) out[FLAGS[i]] = x[FLAGS[i]] === true;
    if (extended === true || masked === true) out.bezelMask = x.bezelMask === true;
    out.power = x.power !== false;
    out.source = x.source === 'smpte' || x.source === 'info' ? x.source : 'live';
    return out;
  }
  function copy(value) { var out = {}, k; for (k in value) if (own(value, k)) out[k] = value[k]; return out; }
  function savedState(value, extended, masked, apertureOnly) {
    var clean = normalize(value, extended, masked, apertureOnly), out = {}, keys = extended ? KEYS.concat(EXTRAS) : apertureOnly ? KEYS.concat(['aperture']) : KEYS, i;
    if (extended === true || masked === true) keys = keys.concat(['bezelMask']);
    for (i = 0; i < keys.length; i++) out[keys[i]] = clean[keys[i]];
    /* Un ancien preset sans volume ne doit pas devenir artificiellement 100 %. */
    if (extended && (!value || !own(value, 'volume') || finite(value.volume, null) === null)) delete out.volume;
    return out;
  }
  function adjustRect(rect, value) {
    var out = copy(rect || {}), s = normalize(value);
    if (s.underscan) {
      out.left = rect.left + rect.width * 0.06;
      out.top = rect.top + rect.height * 0.06;
      out.width = rect.width * 0.88;
      out.height = rect.height * 0.88;
    }
    return out;
  }
  function filter(value) {
    var s = normalize(value), f = 'hue-rotate(' + s.phase + 'deg) saturate(' + s.chroma / 100 + ') brightness(' + s.bright / 100 + ') contrast(' + s.contrast / 100 + ')';
    if (s.mono) f += ' grayscale(1)';
    if (s.blue) f += ' url("#bvm-blue")';
    return f;
  }
  function hvTransform(s) { return s.hv ? 'translate(3%, 4%) scale(.92)' : ''; }
  function pretty(k, n) { return n + (k === 'phase' ? '°' : ' %'); }

  function create(host) {
    var doc = host.doc || root.document, player = host.getPlayer();
    var stored = host.load(STORAGE, {}), bank = Object.create(null), currentPack = null, cfg = normalize(null);
    var opened = false, released = false, previousFocus = null, drag = null, savedMuted = null, savedVolume = null, volumeSuspended = false, listeners = [];
    var hotspotSignature = null, message = '', messageTimer = null, uid = 0;
    var built = false, maskLayer, maskImage, maskAperture, sourceButton;
    var fx, demo, black, info, dock, badge, hotspots, status, signalText, knobs, rgbControls, knobsExtended = null, convolution, filterId = 'crtmonitor-aperture-' + (++serial), signalLeds = {}, allControls = [], hotspotControls = [];
    var k, packValues = stored && typeof stored === 'object' && stored.packs && typeof stored.packs === 'object' ? stored.packs : {};
    for (k in packValues) if (own(packValues, k) && safePack(k)) bank[k] = savedState(packValues[k], extendedPack(k), maskedPack(k), apertureOnlyPack(k));

    function safePack(p) { return typeof p === 'string' && p.length > 0 && p.length <= 100 && p !== '__proto__' && p !== 'constructor' && p !== 'prototype'; }
    function pack() { var p = host.getPack(); return typeof p === 'string' ? p : ''; }
    function guide() { return !!host.guideOpen(); }
    function menu() { return !!(host.menuOpen && host.menuOpen()); }
    function cancel() { if (host.cancelNumber) host.cancelNumber(); }
    function supported(p) { return safePack(p) && !!host.supported(p); }
    function maskedPack(p) { return host.hasMask ? host.hasMask(p) : p === 'broadcast21' || p === 'pvmwood'; }
    function restoreMuted() {
      if (savedMuted) { savedMuted.video.muted = savedMuted.value; savedMuted = null; }
    }
    function restoreVolume() {
      if (savedVolume) { savedVolume.video.volume = savedVolume.value; savedVolume = null; }
    }
    function initialVolume() {
      var video = host.getVideo();
      return clamp(video && video.volume, 0, 1, 1) * 100;
    }
    function clearDrag() {
      if (drag && drag.el && drag.el.removeAttribute) drag.el.removeAttribute('data-dragging');
      drag = null;
    }
    function hideDock() {
      opened = false;
      if (dock) { dock.hidden = true; dock.setAttribute('aria-hidden', 'true'); }
      clearDrag();
    }
    function ensurePack() {
      var p = pack();
      if (currentPack === p) return;
      restoreMuted(); restoreVolume(); hideDock(); previousFocus = null;
      currentPack = p; cfg = normalize(own(bank, p) ? bank[p] : null, extendedPack(p), maskedPack(p), apertureOnlyPack(p));
      if (extendedPack(p) && (!own(bank, p) || !own(bank[p], 'volume'))) cfg.volume = initialVolume();
      volumeSuspended = false;
      released = false;
      cfg.power = true; cfg.source = 'live'; hotspotSignature = null;
      rebuildKnobs(extendedPack(p), apertureOnlyPack(p));
      if (sourceButton) attr(sourceButton, 'data-crt-monitor-action', maskedPack(p) ? 'mask' : 'source-info');
      if (built && !listeners.length) startListeners();
    }
    function active() { ensurePack(); return !released && !!host.playerOpen() && supported(currentPack); }
    function interactive() { return active() && !guide() && !menu(); }
    function maskEnabled() { ensurePack(); return !released && !!host.playerOpen() && maskedPack(currentPack) && cfg.bezelMask; }
    function maskInfo() { return host.getMaskInfo ? host.getMaskInfo() : null; }
    function maskLabel() { return currentPack === 'sonyroom' ? 'Insert BVM ' + (host.getMode() === 'classic' ? '4:3' : '16:9') : 'Masque 16:9'; }
    function state() { ensurePack(); return normalize(cfg, extendedPack(currentPack), maskedPack(currentPack), apertureOnlyPack(currentPack)); }
    function persist() {
      var out = {version: 1, packs: {}}, p;
      if (!safePack(currentPack)) return;
      bank[currentPack] = savedState(cfg, extendedPack(currentPack), maskedPack(currentPack), apertureOnlyPack(currentPack));
      for (p in bank) if (own(bank, p) && safePack(p)) out.packs[p] = savedState(bank[p], extendedPack(p), maskedPack(p), apertureOnlyPack(p));
      host.save(STORAGE, out);
    }
    function make(tag, className, parent, text) {
      var el = doc.createElement(tag);
      if (className) el.className = className;
      if (text !== undefined) el.textContent = text;
      if (parent) parent.appendChild(el);
      return el;
    }
    function listen(el, type, fn, options) {
      if (!el || !el.addEventListener) return;
      el.addEventListener(type, fn, options || false);
      listeners.push({el: el, type: type, fn: fn, options: options || false});
    }
    function attr(el, key, value) { el.setAttribute(key, String(value)); }
    function focusElement(el) { if (el && el.focus) { el.focus({preventScroll: true}); if ((currentPack === 'sonyrackrgbsalon' || currentPack === 'sonyrackrgbcolor') && contains(dock, el) && el.scrollIntoView) el.scrollIntoView({block: 'nearest', inline: 'nearest'}); } }
    function contains(parent, el) { return !!(parent && el && parent.contains(el)); }
    function control(target) {
      var el = target;
      while (el && el !== player) {
        if (el.getAttribute && (el.hasAttribute('data-crt-monitor-action') || el.hasAttribute('data-crt-monitor-range') || (contains(dock, el) && (el.hasAttribute('data-crt-rgb-mode') || el.hasAttribute('data-crt-rgb-color') || el.hasAttribute('data-crt-rgb-speed')))) && (contains(dock, el) || contains(hotspots, el) || el === badge)) return el;
        el = el.parentNode;
      }
      return null;
    }
    function button(a, parent, label) {
      var el = make('button', 'crt-monitor-button', parent, label || LABELS[a]);
      el.type = 'button'; attr(el, 'data-f', ''); attr(el, 'data-crt-monitor-action', a);
      allControls.push(el); return el;
    }
    function range(key, parent, className) {
      var r = NUMBERS[key], el = make('input', className, parent);
      el.type = 'range'; el.min = r[0]; el.max = r[1]; el.step = 1; el.value = r[2];
      el.id = 'crtmonitor-' + key + '-' + (++uid);
      attr(el, 'data-f', ''); attr(el, 'data-crt-monitor-range', key); attr(el, 'aria-label', NAMES[key]);
      allControls.push(el); return el;
    }
    function rebuildKnobs(extended, apertureOnly) {
      var kind = extended ? 'extended' : apertureOnly ? 'aperture' : 'basic';
      if (!knobs || knobsExtended === kind) return;
      allControls = allControls.filter(function (el) { return !contains(knobs, el); });
      while (knobs.firstChild) knobs.removeChild(knobs.firstChild);
      knobsExtended = kind; attr(dock, 'data-crt-monitor-extended', !!(extended || apertureOnly));
      var keys = extended ? ['aperture', 'bright', 'chroma', 'phase', 'contrast', 'volume'] : apertureOnly ? ['aperture', 'phase', 'chroma', 'bright', 'contrast'] : ['phase', 'chroma', 'bright', 'contrast'];
      keys.forEach(function (name) {
        var unit = make('div', 'crt-monitor-unit', knobs), label = make('label', 'crt-monitor-name', unit, NAMES[name]);
        var face = make('span', 'crt-monitor-knob', unit);
        attr(face, 'data-crt-monitor-knob', name); attr(face, 'aria-hidden', 'true');
        make('i', '', face);
        var el = range(name, unit, 'crt-monitor-range'); label.htmlFor = el.id;
        var value = make('output', 'crt-monitor-value', unit); attr(value, 'data-crt-monitor-value', name); attr(value, 'for', el.id);
      });
    }
    function monitorFilter() {
      var base = filter(cfg), amount;
      if (!aperturePack(currentPack)) return base;
      if (!convolution) {
        var ns = 'http://www.w3.org/2000/svg';
        function svgNode(tag, parent) {
          var el = doc.createElementNS(ns, tag); if (parent) parent.appendChild(el); return el;
        }
        var svg = svgNode('svg', player), defs = svgNode('defs', svg), local = svgNode('filter', defs);
        attr(svg, 'class', 'crt-monitor-filter-defs'); attr(svg, 'width', 0); attr(svg, 'height', 0);
        attr(svg, 'aria-hidden', 'true'); attr(svg, 'focusable', 'false');
        attr(local, 'id', filterId); attr(local, 'x', '0%'); attr(local, 'y', '0%');
        attr(local, 'width', '100%'); attr(local, 'height', '100%'); attr(local, 'color-interpolation-filters', 'sRGB');
        convolution = svgNode('feConvolveMatrix', local);
        attr(convolution, 'in', 'SourceGraphic'); attr(convolution, 'order', 3);
        attr(convolution, 'divisor', 1); attr(convolution, 'bias', 0);
        attr(convolution, 'edgeMode', 'duplicate'); attr(convolution, 'preserveAlpha', 'true');
      }
      /* Noyau à somme 1 : renforce les contours sans assombrir les aplats.
         Maximum modéré (a=.2), alpha conservé ; à zéro, filtre non appliqué. */
      amount = clamp(cfg.aperture, 0, 100, 0) / 500;
      attr(convolution, 'kernelMatrix', [0, -amount, 0, -amount, 1 + 4 * amount, -amount, 0, -amount, 0].join(' '));
      return base + (amount > 0 ? ' url("#' + filterId + '")' : '');
    }
    function build() {
      fx = make('div', 'crt-monitor-fx', player); fx.id = 'crtmonitorfx'; fx.hidden = true; attr(fx, 'aria-hidden', 'true');
      demo = make('div', 'crt-monitor-demo', fx); demo.hidden = true;
      info = make('p', '', demo, 'TV INFO · DÉMONSTRATION');
      make('small', '', info, 'Mire locale du moniteur · aucune actualité diffusée');
      black = make('div', 'crt-monitor-black', fx); black.hidden = true;
      maskLayer = make('div', 'crt-monitor-mask', player); maskLayer.id = 'crtmonitormask'; maskLayer.hidden = true;
      attr(maskLayer, 'aria-hidden', 'true');
      maskImage = make('img', '', maskLayer); maskImage.alt = ''; attr(maskImage, 'draggable', 'false');
      maskAperture = make('div', 'crt-monitor-mask-aperture', maskLayer); maskAperture.hidden = true;
      hotspots = make('div', 'crt-monitor-hotspots', player); hotspots.id = 'crtmonitorhotspots'; hotspots.hidden = true;
      attr(hotspots, 'role', 'group'); attr(hotspots, 'aria-label', 'Commandes sur le châssis du moniteur');
      dock = make('section', 'crt-monitor-controls', player); dock.id = 'crtmonitorcontrols'; dock.hidden = true;
      attr(dock, 'role', 'group'); attr(dock, 'aria-label', 'Image · pupitre du moniteur'); attr(dock, 'aria-hidden', 'true');
      var header = make('div', 'crt-monitor-head', dock), title = make('div', 'crt-monitor-title', header);
      make('small', '', title, 'BROADCAST MONITOR · IMAGE');
      make('strong', '', title, 'PUPITRE DE RÉGLAGE');
      var signal = make('div', 'crt-monitor-signal', header), i, key;
      for (i = 0; i < 3; i++) {
        key = ['tv', 'radio', 'standby'][i];
        signalLeds[key] = make('span', 'crt-monitor-led', signal, {tv: 'TV', radio: 'RADIO', standby: 'ATTENTE'}[key]);
        attr(signalLeds[key], 'data-signal', key);
      }
      signalText = make('span', 'crt-monitor-signal-label', signal);
      button('close', header);
      var keys = make('div', 'crt-monitor-keyrow', dock);
      ['power', 'format', 'scan', 'underscan', 'hv', 'blue', 'mono'].forEach(function (a) { button(a, keys); });
      knobs = make('div', 'crt-monitor-knobs', dock); rebuildKnobs(false);
      rgbControls = make('div', 'crt-monitor-rgb', dock); rgbControls.hidden = true;
      make('strong', 'crt-monitor-rgb-title', rgbControls, 'BANDEAUX RGB · HAUT ET BAS');
      function rgbRow(title, items, kind) {
        var row = make('div', 'crt-monitor-rgb-row', rgbControls);
        make('span', 'crt-monitor-rgb-label', row, title);
        items.forEach(function (item) {
          var el = make('button', 'crt-monitor-button', row, item[1]);
          el.type = 'button'; attr(el, 'data-f', ''); attr(el, 'data-crt-rgb-' + kind, item[0]); allControls.push(el);
        });
      }
      rgbRow('Effets', [['off', 'Éteint'], ['slide', 'RGB'], ['pulse', 'Pulsation'], ['strobe', 'Stroboscope'], ['hue', 'Cycle'], ['mic', 'Micro']], 'mode');
      rgbRow('Couleurs fixes', [['red', 'Rouge'], ['orange', 'Orange'], ['yellow', 'Jaune'], ['green', 'Vert'], ['cyan', 'Cyan'], ['blue', 'Bleu'], ['purple', 'Violet'], ['white', 'Blanc']], 'color');
      rgbRow('Vitesse', [['-1', 'Vitesse +'], ['1', 'Vitesse −']], 'speed');
      var rgbSpeed = make('output', 'crt-monitor-rgb-speed', rgbControls); attr(rgbSpeed, 'data-crt-rgb-speed-display', '');
      var rgbStatus = make('output', 'crt-monitor-rgb-status', rgbControls); attr(rgbStatus, 'data-crt-rgb-status', ''); attr(rgbStatus, 'aria-live', 'polite');
      var sources = make('div', 'crt-monitor-keyrow crt-monitor-sources', dock);
      ['source-live', 'source-smpte', 'source-info', 'retro', 'reset'].forEach(function (a) {
        var el = button(a, sources); if (a === 'source-info') sourceButton = el;
      });
      status = make('output', 'crt-monitor-status', dock, 'Flèches : naviguer · ← / → : régler · Vert / Retour : fermer');
      attr(status, 'role', 'status'); attr(status, 'aria-live', 'polite'); attr(status, 'aria-atomic', 'true');
      make('p', 'crt-monitor-note', dock, 'Power coupe l’image et le son sans déconnecter le flux. Mires locales, non diffusées.');
      badge = button('settings', player); badge.id = 'crtmonitorbadge'; badge.className = 'crt-monitor-badge';
      attr(badge, 'aria-controls', dock.id); attr(badge, 'aria-expanded', 'false'); badge.hidden = true;
    }
    function ownControls() { return allControls.concat(hotspotControls); }
    function clearHotspots() {
      while (hotspots.firstChild) hotspots.removeChild(hotspots.firstChild);
      hotspotControls = [];
    }
    function rebuildHotspots() {
      var list = host.getHotspots ? host.getHotspots() : [], clean = [], i, h, a, key, sig, old, oldIndex;
      list = Array.isArray(list) ? list : [];
      for (i = 0; i < list.length; i++) {
        h = list[i]; if (!h || typeof h !== 'object') continue;
        key = numberKey(h.key, extendedPack(currentPack), apertureOnlyPack(currentPack)) ? h.key : '';
        a = ACTIONS.indexOf(h.action) >= 0 ? h.action : '';
        if (!key && !a) continue;
        var x = finite(h.x, -1), y = finite(h.y, -1), w = finite(h.width, -1), ht = finite(h.height, -1);
        if (x < 0 || y < 0 || x >= 100 || y >= 100 || w <= 0 || ht <= 0) continue;
        clean.push({key: key, action: a, label: typeof h.label === 'string' && h.label ? h.label : key ? NAMES[key] : LABELS[a], x: x, y: y, width: Math.min(w, 100 - x), height: Math.min(ht, 100 - y)});
      }
      sig = currentPack + ':' + JSON.stringify(clean);
      if (sig === hotspotSignature) return;
      old = doc.activeElement; oldIndex = hotspotControls.indexOf(old);
      clearDrag(); clearHotspots(); hotspotSignature = sig;
      for (i = 0; i < clean.length; i++) {
        h = clean[i];
        var slot = make('div', 'crt-monitor-hotspot-slot' + (h.key ? ' crt-monitor-hotspot-knob' : ''), hotspots), el;
        slot.style.left = h.x + '%'; slot.style.top = h.y + '%'; slot.style.width = h.width + '%'; slot.style.height = h.height + '%';
        if (h.key) {
          el = range(h.key, slot, 'crt-monitor-hotspot crt-monitor-hotspot-range');
          allControls.pop();
          attr(el, 'data-crt-monitor-knob', h.key);
        } else {
          el = button(h.action, slot, h.label); allControls.pop(); el.textContent = ''; el.className = 'crt-monitor-hotspot';
        }
        attr(el, 'aria-label', h.label); attr(el, 'data-crt-monitor-label', h.label);
        if (h.action === 'power' && !h.key) {
          var led = make('span', 'crt-monitor-hotspot-led', slot); attr(led, 'aria-hidden', 'true');
        }
        var tip = make('span', 'crt-monitor-tooltip', slot, h.label); attr(tip, 'aria-hidden', 'true');
        hotspotControls.push(el);
      }
      if (oldIndex >= 0 && interactive()) focusElement(hotspotControls[oldIndex] || badge);
    }
    function updateUI(enabled) {
      var controls = ownControls(), i, el, key, a, on, label, n;
      rgbControls.hidden = currentPack !== 'sonyrackrgbsalon';
      if (host.syncRgb) host.syncRgb();
      for (i = 0; i < controls.length; i++) {
        el = controls[i]; el.disabled = !enabled;
        key = el.getAttribute('data-crt-monitor-range'); a = el.getAttribute('data-crt-monitor-action');
        if (key && own(NUMBERS, key)) {
          n = cfg[key]; el.value = n;
          attr(el, 'aria-valuemin', NUMBERS[key][0]); attr(el, 'aria-valuemax', NUMBERS[key][1]);
          attr(el, 'aria-valuenow', n); attr(el, 'aria-valuetext', pretty(key, n));
          label = (el.getAttribute('data-crt-monitor-label') || NAMES[key]) + ' · ' + pretty(key, n);
          el.title = label;
          if (contains(hotspots, el) && el.parentNode.lastChild) el.parentNode.lastChild.textContent = label;
        } else if (a) {
          on = a === 'mask' ? cfg.bezelMask === true : a === 'format' || a === 'wide' ? host.getMode() === 'wide' : a === 'classic' ? host.getMode() === 'classic' : a === 'scan' ? host.getIntensity() > 0 : a === 'settings' ? opened : a === 'power' ? cfg.power : a.indexOf('source-') === 0 ? cfg.source === a.substring(7) : FLAGS.indexOf(a) >= 0 ? cfg[a] : false;
          if (a !== 'reset' && a !== 'close' && a !== 'settings' && a !== 'retro') attr(el, 'aria-pressed', on);
          el.classList.toggle('is-on', on);
          if (a === 'settings') { attr(el, 'aria-expanded', opened); attr(el, 'aria-controls', dock.id); }
          if (a === 'mask') { attr(el, 'data-crt-monitor-label', maskLabel()); attr(el, 'aria-label', maskLabel() + ' · ' + (cfg.bezelMask ? 'ON' : 'OFF')); }
          label = a === 'mask' ? maskLabel().toUpperCase() + ' · ' + (cfg.bezelMask ? 'ON' : 'OFF') : a === 'power' ? 'POWER · ' + (cfg.power ? 'ON' : 'OFF') : a === 'format' ? 'FORMAT · ' + (host.getMode() === 'classic' ? '4:3' : '16:9') : LABELS[a];
          if (!contains(hotspots, el)) el.textContent = label;
          else if (el.parentNode.lastChild) el.parentNode.lastChild.textContent = (el.getAttribute('data-crt-monitor-label') || label) + (a === 'settings' || a === 'close' || a === 'reset' ? '' : ' · ' + (on ? 'ON' : 'OFF'));
          if (contains(hotspots, el)) attr(el, 'title', el.parentNode.lastChild.textContent);
        }
      }
      var outputs = dock.querySelectorAll('[data-crt-monitor-value]');
      for (i = 0; i < outputs.length; i++) { key = outputs[i].getAttribute('data-crt-monitor-value'); outputs[i].textContent = pretty(key, cfg[key]); }
      var knobs = dock.querySelectorAll('[data-crt-monitor-knob]');
      for (i = 0; i < knobs.length; i++) {
        key = knobs[i].getAttribute('data-crt-monitor-knob');
        if (knobs[i].firstChild) knobs[i].firstChild.style.transform = 'rotate(' + ((cfg[key] - NUMBERS[key][0]) / (NUMBERS[key][1] - NUMBERS[key][0]) * 270 - 135) + 'deg)';
      }
      var signal = !active() || !cfg.power || host.getPlayback() !== 'playing' ? 'standby' : host.getMediaKind() === 'radio' ? 'radio' : 'tv';
      for (key in signalLeds) if (own(signalLeds, key)) { signalLeds[key].classList.toggle('is-on', key === signal); attr(signalLeds[key], 'aria-label', ({tv: 'TV', radio: 'Radio', standby: 'Attente'}[key]) + ' : ' + (key === signal ? 'actif' : 'inactif')); }
      var physicalLeds = hotspots.querySelectorAll('.crt-monitor-hotspot-led');
      for (i = 0; i < physicalLeds.length; i++) attr(physicalLeds[i], 'data-signal', signal);
      signalText.textContent = !cfg.power ? 'MONITEUR ÉTEINT' : cfg.source !== 'live' ? 'SOURCE LOCALE · SON COUPÉ' : signal === 'radio' ? 'RADIO EN COURS' : signal === 'tv' ? 'TV EN COURS' : 'SIGNAL EN ATTENTE';
      status.textContent = message || 'Flèches : naviguer · ← / → : régler · Vert / Retour : fermer';
    }
    function position(el, rect) {
      ['left', 'top', 'width', 'height'].forEach(function (name) { el.style[name] = finite(rect[name], 0) + 'px'; });
    }
    function videoRect(video) {
      var s = video.style || {}, names = ['left', 'top', 'width', 'height'], r = {}, i, valid = true, text;
      /* CRT et le guide posent des px relatifs au player. Pas de lecture du
         boundingClientRect transformé, sinon H/V décale le noir et la mire. */
      for (i = 0; i < names.length; i++) {
        text = s[names[i]] || '';
        if (!/^-?(?:\d+\.?\d*|\.\d+)px$/.test(text)) { valid = false; break; }
        r[names[i]] = parseFloat(text);
      }
      if (valid && r.width > 0 && r.height > 0) return r;
      var previous = s.transform, bounds, parent;
      try { s.transform = 'none'; bounds = video.getBoundingClientRect(); parent = player.getBoundingClientRect(); }
      finally { s.transform = previous; }
      return {left: bounds.left - parent.left + (player.scrollLeft || 0) - (player.clientLeft || 0), top: bounds.top - parent.top + (player.scrollTop || 0) - (player.clientTop || 0), width: bounds.width, height: bounds.height};
    }
    function syncMuted(on, video) {
      if (savedMuted && (savedMuted.video !== video || !on)) restoreMuted();
      if (on && video) {
        if (!savedMuted) savedMuted = {video: video, value: !!video.muted};
        video.muted = true;
      }
    }
    function syncVolume(on, video) {
      if (savedVolume && (savedVolume.video !== video || !on)) restoreVolume();
      if (on && video) {
        if (!savedVolume) savedVolume = {video: video, value: clamp(video.volume, 0, 1, 1)};
        video.volume = clamp(cfg.volume, 0, 100, 100) / 100;
      }
    }
    function sync() {
      var on = active(), controlsOn = on && !guide() && !menu(), video = host.getVideo(), canvas;
      if (!controlsOn) { hideDock(); previousFocus = null; }
      syncVolume(on && extendedPack(currentPack) && !volumeSuspended, video);
      syncMuted(on && (!cfg.power || cfg.source !== 'live'), video);
      fx.hidden = !on || !video || (cfg.power && cfg.source === 'live');
      if (on && video) {
        position(fx, videoRect(video)); fx.style.borderRadius = video.style.borderRadius || '';
        fx.style.clipPath = video.style.clipPath || '';
        fx.style.WebkitClipPath = video.style.WebkitClipPath || '';
        fx.style.webkitClipPath = video.style.webkitClipPath || '';
        demo.hidden = !cfg.power || cfg.source === 'live'; black.hidden = cfg.power;
        demo.className = 'crt-monitor-demo crt-monitor-demo-' + cfg.source; info.hidden = cfg.source !== 'info';
        demo.style.filter = monitorFilter(); demo.style.transform = hvTransform(cfg);
      }
      if (controlsOn) rebuildHotspots();
      hotspots.hidden = !controlsOn || !hotspotControls.length;
      if (controlsOn) {
        canvas = host.getCanvasRect ? host.getCanvasRect() : {left: 0, top: 0, width: player.clientWidth || player.getBoundingClientRect().width, height: player.clientHeight || player.getBoundingClientRect().height};
        if (canvas) position(hotspots, canvas);
      }
      var mi = maskInfo(), synthetic = mi && mi.render === 'css';
      var maskOn = maskEnabled() && !guide() && mi && (synthetic || mi.src);
      maskLayer.hidden = !maskOn;
      if (maskOn) {
        canvas = host.getMaskCanvasRect ? host.getMaskCanvasRect() : host.getCanvasRect ? host.getCanvasRect() : null;
        if (canvas) position(maskLayer, canvas);
        attr(maskLayer, 'data-mask-pack', currentPack);
        maskImage.hidden = !!synthetic;
        maskAperture.hidden = !synthetic;
        var clip = '';
        if (synthetic) {
          var aperture = host.getMaskRect && host.getMaskRect('wide');
          clip = canvas && host.getMaskClip ? host.getMaskClip(canvas) : '';
          maskLayer.hidden = !canvas || !aperture || !clip;
          if (!maskLayer.hidden) {
            position(maskAperture, {left: aperture.left - canvas.left, top: aperture.top - canvas.top,
              width: aperture.width, height: aperture.height});
            maskAperture.style.borderRadius = (mi.apertureRadius ? mi.apertureRadius * aperture.width / mi.aperturePixels[2] : 0) + 'px';
          }
        } else {
          if (maskImage.getAttribute('src') !== mi.src) attr(maskImage, 'src', mi.src);
          if (mi.clipToGlass) clip = canvas && host.getMaskClip ? host.getMaskClip(canvas) : '';
        }
        maskLayer.style.clipPath = clip;
        maskLayer.style.webkitClipPath = clip;
      }
      badge.hidden = !controlsOn || opened;
      dock.hidden = !controlsOn || !opened; attr(dock, 'aria-hidden', dock.hidden);
      updateUI(controlsOn);
    }
    function announce(text) {
      message = text;
      if (messageTimer !== null) root.clearTimeout(messageTimer);
      if (root.setTimeout) messageTimer = root.setTimeout(function () { message = ''; messageTimer = null; if (!released) updateUI(interactive()); }, 2200);
    }
    function changed(text, permanent) {
      cancel(); if (permanent) persist(); announce(text);
      host.refresh(); sync();
    }
    function set(key, value) {
      ensurePack();
      if (released || (!supported(currentPack) && !(key === 'bezelMask' && maskedPack(currentPack))) || (!numberKey(key, extendedPack(currentPack), apertureOnlyPack(currentPack)) && FLAGS.indexOf(key) < 0 && key !== 'power' && key !== 'source' && !(key === 'bezelMask' && maskedPack(currentPack)))) return false;
      var out = state(); out[key] = value; out = normalize(out, extendedPack(currentPack), maskedPack(currentPack), apertureOnlyPack(currentPack));
      if (key === 'volume') volumeSuspended = false;
      if (out[key] === cfg[key]) { if (key === 'volume') sync(); return true; }
      cfg = out;
      changed(own(NUMBERS, key) ? NAMES[key] + ' · ' + pretty(key, cfg[key]) : key === 'source' ? 'Source · ' + cfg.source.toUpperCase() : (key === 'bezelMask' ? maskLabel() : LABELS[key] || key) + ' · ' + (cfg[key] ? 'ON' : 'OFF'), KEYS.indexOf(key) >= 0 || EXTRAS.indexOf(key) >= 0 || key === 'bezelMask');
      return true;
    }
    function action(a) {
      if (ACTIONS.indexOf(a) < 0 || !interactive()) return false;
      if (a === 'retro') { if (!host.openRetro) return false; close(); host.openRetro(); return true; }
      if (a === 'mask') return maskedPack(currentPack) ? set('bezelMask', !cfg.bezelMask) : false;
      if (a === 'settings') return focus();
      if (a === 'close') { close(); return true; }
      if (a === 'format' || a === 'wide' || a === 'classic') {
        var mode = a === 'format' ? host.getMode() === 'classic' ? 'wide' : 'classic' : a;
        cancel(); host.setMode(mode); announce('Format · ' + (mode === 'classic' ? '4:3' : '16:9')); host.refresh(); sync(); return true;
      }
      if (a === 'scan') {
        cancel(); host.setIntensity(host.getIntensity() > 0 ? 0 : 25); announce('Scanlines · ' + host.getIntensity() + ' %'); host.refresh(); sync(); return true;
      }
      if (a === 'reset') {
        var volume = savedVolume ? savedVolume.value * 100 : initialVolume();
        cfg = normalize(null, extendedPack(currentPack), maskedPack(currentPack), apertureOnlyPack(currentPack));
        if (extendedPack(currentPack)) cfg.volume = volume;
        changed('Réglages réinitialisés · POWER ON · DIRECT', true); return true;
      }
      if (a.indexOf('source-') === 0) {
        cfg.power = true; cfg.source = a.substring(7); changed('Source · ' + (cfg.source === 'live' ? 'DIRECT · son restauré' : cfg.source.toUpperCase() + ' · démo locale'), false); return true;
      }
      return set(a, !cfg[a]);
    }
    function visibleFocus(el) {
      if (!el || el.disabled || !doc.body || !contains(doc.body, el)) return false;
      var p = el;
      while (p) { if (p.hidden) return false; p = p.parentNode; }
      return true;
    }
    function focus() {
      if (!interactive()) return false;
      cancel(); clearDrag();
      if (!opened) previousFocus = doc.activeElement;
      volumeSuspended = false;
      opened = true; sync();
      var buttons = dock.querySelectorAll('[data-f]');
      focusElement(buttons.length ? buttons[0] : dock); return true;
    }
    function close() {
      var wasOpen = opened, target = previousFocus;
      hideDock(); previousFocus = null; cancel(); sync();
      if (wasOpen && !guide() && !menu()) focusElement(visibleFocus(target) ? target : host.getPlayer());
    }
    function click(target) {
      var el = control(target);
      if (!el) return false;
      if (el.hasAttribute('data-crt-rgb-mode') || el.hasAttribute('data-crt-rgb-color') || el.hasAttribute('data-crt-rgb-speed')) {
        var kind = el.hasAttribute('data-crt-rgb-mode') ? 'mode' : el.hasAttribute('data-crt-rgb-color') ? 'color' : 'speed';
        if (!el.disabled && interactive() && opened && currentPack === 'sonyrackrgbsalon' && host.setRgb) host.setRgb(kind, el.getAttribute('data-crt-rgb-' + kind));
        return true;
      }
      if (!el.hasAttribute('data-crt-monitor-action')) return false;
      if (!el.disabled && interactive()) action(el.getAttribute('data-crt-monitor-action'));
      return true;
    }
    function input(target) {
      var el = control(target);
      if (!el || !el.hasAttribute('data-crt-monitor-range')) return false;
      if (!el.disabled && interactive()) set(el.getAttribute('data-crt-monitor-range'), el.value);
      return true;
    }
    function consume(e) { if (host.consumeKey) host.consumeKey(e); else { e.preventDefault(); e.stopPropagation(); } }
    function zapKey(e, name) {
      return /^(ColorF2Yellow|ColorF3Blue|Yellow|Blue|ChannelUp|ChannelDown|PageUp|PageDown|CH\+|CH-)$/.test(name) || [405, 406, 427, 428, 33, 34].indexOf(e.keyCode) >= 0;
    }
    function handleKey(e) {
      if (!interactive()) return false;
      var key = host.keyName ? host.keyName(e) : e.key, el = control(doc.activeElement), inDock = opened && !dock.hidden;
      if (el && !visibleFocus(el)) el = null;
      /* Zap couleur/CH traverse toujours, même avec un input sélectionné. */
      if (zapKey(e, key) || e.ctrlKey || e.altKey || e.metaKey) return false;
      if ((key === 'b' || key === 'B') && !(doc.activeElement && (/^(INPUT|TEXTAREA|SELECT)$/.test(doc.activeElement.tagName) || doc.activeElement.isContentEditable))) {
        consume(e); if (!e.repeat) focus(); return true;
      }
      if (!inDock && !el) return false;
      if ((host.isBack && host.isBack(e)) || key === 'Escape' || (inDock && host.isGreen && host.isGreen(e))) {
        consume(e); if (!e.repeat) { if (inDock) close(); else { cancel(); focusElement(player); } } return true;
      }
      if (key === 'Tab') {
        if (!inDock) { cancel(); return false; }
        consume(e); cancel();
        var items = Array.prototype.slice.call(dock.querySelectorAll('[data-f]')).filter(visibleFocus), at = items.indexOf(doc.activeElement);
        if (items.length) focusElement(items[at < 0 ? e.shiftKey ? items.length - 1 : 0 : (at + (e.shiftKey ? -1 : 1) + items.length) % items.length]);
        return true;
      }
      var dir = {ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down'}[key];
      if (dir) {
        consume(e); cancel();
        if (el && el.hasAttribute('data-crt-monitor-range') && (dir === 'left' || dir === 'right')) {
          var name = el.getAttribute('data-crt-monitor-range');
          set(name, cfg[name] + (dir === 'left' ? -1 : 1) * (e.shiftKey ? 5 : 1));
        } else if (host.move) host.move(dir, inDock ? dock : player);
        return true;
      }
      if (key === 'Enter' || key === ' ' || key === 'Spacebar') {
        consume(e); cancel(); if (!e.repeat && el && el.tagName === 'BUTTON') click(el); return true;
      }
      if (el && el.hasAttribute('data-crt-monitor-range') && /^(Home|End)$/.test(key)) {
        consume(e); cancel(); var field = el.getAttribute('data-crt-monitor-range');
        set(field, NUMBERS[field][key === 'Home' ? 0 : 1]); return true;
      }
      /* Pas de numéro composé ni de raccourci 0/1/2 derrière le pupitre. */
      if (/^[0-9]$/.test(key) || e.keyCode >= 48 && e.keyCode <= 57 || e.keyCode >= 96 && e.keyCode <= 105) { consume(e); cancel(); return true; }
      return false;
    }
    function knobAt(target) {
      var el = target;
      while (el && el !== player) {
        if (el.getAttribute && el.hasAttribute('data-crt-monitor-knob') && (contains(dock, el) || contains(hotspots, el))) return el;
        el = el.parentNode;
      }
      return null;
    }
    function startDrag(e) {
      var knob = knobAt(e.target), touch = e.touches && e.touches[0], y = touch ? touch.clientY : e.clientY;
      if (!knob || !interactive() || (e.button !== undefined && e.button !== 0) || (e.touches && e.touches.length !== 1)) return;
      e.preventDefault(); clearDrag(); cancel();
      var name = knob.getAttribute('data-crt-monitor-knob'), field = knob.tagName === 'INPUT' ? knob : dock.querySelector('[data-crt-monitor-range="' + name + '"]');
      if (!numberKey(name, extendedPack(currentPack), apertureOnlyPack(currentPack)) || !visibleFocus(field)) return;
      focusElement(field);
      attr(knob, 'data-dragging', 'true');
      drag = {el: knob, key: name, y: y, value: cfg[name], touchId: touch ? touch.identifier : null};
    }
    function moveDrag(e) {
      if (!drag) return;
      if (!interactive() || !drag) { clearDrag(); return; }
      var y = e.clientY, i, point = null;
      if (drag.touchId !== null) {
        if (!e.touches) return;
        for (i = 0; i < e.touches.length; i++) if (e.touches[i].identifier === drag.touchId) point = e.touches[i];
        if (!point) { clearDrag(); return; } y = point.clientY;
      }
      if (typeof y !== 'number') return;
      e.preventDefault(); set(drag.key, Math.round(drag.value + (drag.y - y) * 0.7));
    }
    function release() {
      if (released) return;
      released = true; clearDrag(); hideDock(); restoreMuted(); restoreVolume();
      fx.hidden = true; maskLayer.hidden = true; hotspots.hidden = true; badge.hidden = true;
      var i;
      for (i = 0; i < listeners.length; i++) listeners[i].el.removeEventListener(listeners[i].type, listeners[i].fn, listeners[i].options);
      listeners = []; if (messageTimer !== null) root.clearTimeout(messageTimer); messageTimer = null;
      if (control(doc.activeElement)) focusElement(player);
      updateUI(false);
    }
    function startListeners() {
      listen(player, 'mousedown', startDrag);
      listen(player, 'touchstart', startDrag, {passive: false});
      listen(doc, 'mousemove', moveDrag);
      listen(doc, 'touchmove', moveDrag, {passive: false});
      listen(doc, 'mouseup', clearDrag); listen(doc, 'touchend', clearDrag); listen(doc, 'touchcancel', clearDrag);
      listen(root, 'blur', clearDrag);
      listen(player, 'focusin', function (e) { if (control(e.target)) cancel(); });
    }
    build(); ensurePack(); built = true; startListeners();
    sync();
    return {
      state: state, action: action, set: set, sync: sync, apply: sync,
      maskEnabled: maskEnabled,
      adjusted: function (rect) {
        var masked = maskEnabled() && host.getMaskRect ? host.getMaskRect() : null;
        return active() ? adjustRect(masked || rect, cfg) : copy(masked || rect);
      },
      filter: function () { return active() ? monitorFilter() : ''; },
      transform: function () { return active() ? hvTransform(cfg) : ''; },
      visibility: function () { return !active() || cfg.power && cfg.source === 'live' ? 'visible' : 'hidden'; },
      click: click, input: input, handleKey: handleKey, focus: focus, close: close,
      isOpen: function () { return interactive() && opened; }, release: release
    };
  }
  root.CrtMonitor = {create: create, normalize: normalize, adjustRect: adjustRect, filter: filter};
})(window);
