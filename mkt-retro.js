/* Mini Kodi TV — vrai RetroArch Web via webretro local.
 * Aucun moteur chargé avant un choix explicite. Pas de scan USB ni de ROM payante.
 * Le seul import est le sélecteur FileReader/FS natif de webretro, même origine.
 * Une iframe à la fois ; quitter la détruit et restitue le lecteur sans changer URL.
 */
(function (root) {
  'use strict';
  var CORES = {nestopia: 'NES · Nestopia', mgba: 'Game Boy / Color / Advance · mGBA'};
  var GAMES = {
    nova: {core: 'nestopia', file: 'nova.nes', label: 'Nova the Squirrel · plateforme · NES'},
    thwaite: {core: 'nestopia', file: 'thwaite.nes', label: 'Thwaite · défense anti-missiles · NES'},
    ucity: {core: 'mgba', file: 'ucity.gbc', label: 'µCity · construis ta ville · Game Boy Color'}
  };
  function create(host) {
    var doc = host.doc || root.document, menu, toolbar, stage, frame = null;
    var opened = false, ownedPlayer = false, snapshot = null, previousFocus = null, timer = null;
    var selected = host.load ? host.load('mkt.retroCore', 'nestopia') : 'nestopia';
    if (!Object.prototype.hasOwnProperty.call(CORES, selected)) selected = 'nestopia';
    function make(tag, cls, parent, text) {
      var el = doc.createElement(tag); if (cls) el.className = cls;
      if (text !== undefined) el.textContent = text;
      if (parent) parent.appendChild(el); return el;
    }
    function button(parent, action, label) {
      var el = make('button', 'retro-button', parent, label); el.type = 'button';
      el.setAttribute('data-f', ''); el.setAttribute('data-retro-action', action); return el;
    }
    function focus(el) { if (el && el.focus) el.focus({preventScroll: true}); }
    function message(text) { doc.getElementById('retrostatus').textContent = text; }
    function isBack(e) {
      return (host.isGreen && host.isGreen(e)) || (host.isBack && host.isBack(e)) ||
        /^(Escape|BrowserBack|GoBack|ColorF1Green|Green)$/.test(e.key || '') || e.keyCode === 404;
    }
    /* Manette lue par le jeu : la TV peut envoyer en plus des touches (flèches, OK, retour).
       On les ignore pour éviter les doublons et les sorties involontaires. Vert quitte toujours. */
    function padActive() {
      try {
        var nav = frame && frame.contentWindow.navigator, pads = nav && nav.getGamepads && nav.getGamepads(), i;
        for (i = 0; pads && i < pads.length; i++) if (pads[i] && pads[i].connected !== false) return true;
      } catch (e) {}
      return false;
    }
    function isPadEcho(e) {
      if ((host.isGreen && host.isGreen(e)) || e.keyCode === 404) return false;
      return /^(Arrow(Up|Down|Left|Right)|Enter| |Escape|Backspace|BrowserBack|GoBack)$/.test(e.key || '') ||
        [8, 13, 27, 32, 37, 38, 39, 40, 461, 10009].indexOf(e.keyCode) !== -1;
    }
    function consume(e) { if (host.consumeKey) host.consumeKey(e); else { e.preventDefault(); e.stopPropagation(); } }
    function build() {
      menu = make('section', 'retro-menu', doc.body); menu.id = 'retromenu'; menu.hidden = true;
      menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-modal', 'true');
      menu.setAttribute('aria-labelledby', 'retrotitle'); menu.setAttribute('aria-hidden', 'true');
      var card = make('div', 'retro-card', menu), head = make('div', 'retro-head', card);
      var title = make('div', '', head); make('small', 'retro-eyebrow', title, 'JEUX · MOTEUR LOCAL');
      make('h2', '', title, 'RetroArch Web').id = 'retrotitle';
      button(head, 'close', 'Retour · Vert');
      make('p', 'retro-intro', card, 'Choisis une console, puis importe ton fichier de jeu. Le moteur RetroArch et son core sont téléchargés uniquement à ce moment-là.');
      make('h3', '', card, 'Mes jeux · sans clé USB');
      var shelf = make('div', 'retro-choices', card);
      Object.keys(GAMES).forEach(function (id) { button(shelf, 'game-' + id, GAMES[id].label); });
      var credits = make('a', '', card, 'Auteurs et licences des jeux');
      credits.href = 'jeux/LICENCES.md'; credits.target = '_blank'; credits.rel = 'noopener';
      var choices = make('div', 'retro-choices', card);
      button(choices, 'core-nestopia', 'NES · fichier .nes');
      button(choices, 'core-mgba', 'Game Boy / Color / Advance · .gb / .gbc / .gba');
      button(choices, 'demo', 'Tester la mire NES libre · sans clé USB');
      var help = make('div', 'retro-help', card);
      make('h3', '', help, 'Charger depuis la clé USB de la TV');
      make('p', '', help, 'Branche la clé, choisis la console puis « Importer jeu · USB ». Le sélecteur du navigateur doit afficher la clé et le fichier. Pas d’accès direct au disque : si VIDAA ne propose pas l’USB, le site ne peut pas le débloquer.');
      make('p', '', help, 'Clavier par défaut : flèches, H / G, Entrée et Espace. Une manette USB/Bluetooth est recommandée si le navigateur la reconnaît. Vert / Échap quitte le jeu ; Tab revient à la barre des commandes. Les touches de zapping sont bloquées pendant les jeux.');
      make('p', '', help, 'Sauvegardes : mémoire du navigateur (IndexedDB), pas écriture automatique sur la clé. Exporte les sauvegardes dans le menu webretro avant de quitter. Aucun jeu commercial ni BIOS propriétaire fourni.');
      make('p', 'retro-warning', help, 'Compatibilité VIDAA non garantie : WebAssembly, WebGL, Web Audio et au moins 256 Mio de mémoire par moteur sont nécessaires. En cas d’écran noir, quitte puis utilise un appareil compatible.');
      var link = make('a', '', help, 'Licences, versions et sources correspondantes');
      link.href = 'vendor/webretro/source/index.html'; link.target = '_blank'; link.rel = 'noopener';
      toolbar = make('section', 'retro-toolbar', doc.body); toolbar.id = 'retrotoolbar'; toolbar.hidden = true;
      toolbar.setAttribute('role', 'group'); toolbar.setAttribute('aria-label', 'Commandes RetroArch');
      make('strong', 'retro-core', toolbar).id = 'retrocore';
      button(toolbar, 'play', 'Jouer · focus manette');
      button(toolbar, 'upload', 'Importer jeu · USB');
      button(toolbar, 'native-menu', 'Menu · sauvegardes');
      button(toolbar, 'consoles', 'Consoles / aide');
      button(toolbar, 'close', 'Quitter · Vert');
      var status = make('output', 'retro-status', toolbar); status.id = 'retrostatus'; status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
      stage = make('div', 'retro-stage', host.getPlayer()); stage.id = 'retrostage'; stage.hidden = true;
    }
    function child() { try { return frame && frame.contentDocument; } catch (e) { return null; } }
    function childClick(id) {
      var d = child(), el = d && d.getElementById(id);
      if (!el || el.disabled || el.classList.contains('disabled')) { message('Le moteur charge encore. Le bouton d’import sera disponible dans sa fenêtre.'); return false; }
      el.click(); return true;
    }
    function clearFrame() {
      if (timer !== null) { root.clearTimeout(timer); timer = null; }
      if (frame) { frame.onload = null; frame.src = 'about:blank'; if (frame.parentNode) frame.parentNode.removeChild(frame); frame = null; }
      stage.hidden = true;
    }
    function pauseVideo() {
      var v = host.getVideo(); if (v && snapshot) { v.muted = true; if (!v.paused) v.pause(); }
    }
    function layout() {
      if (!frame) return;
      var v = host.getVideo(), s = v && v.style, r, p;
      if (!v) return;
      if (s && /^\d+(?:\.\d+)?px$/.test(s.width) && /^\d+(?:\.\d+)?px$/.test(s.height)) {
        ['left', 'top', 'width', 'height'].forEach(function (k) { stage.style[k] = s[k]; });
      } else {
        r = v.getBoundingClientRect(); p = host.getPlayer().getBoundingClientRect();
        stage.style.left = (r.left - p.left) + 'px'; stage.style.top = (r.top - p.top) + 'px';
        stage.style.width = r.width + 'px'; stage.style.height = r.height + 'px';
      }
      stage.style.borderRadius = s.borderRadius || ''; stage.style.clipPath = s.clipPath || '';
      stage.style.webkitClipPath = s.webkitClipPath || s.WebkitClipPath || '';
    }
    function open() {
      if (!opened && !frame) previousFocus = doc.activeElement;
      if (host.prepareMenu) host.prepareMenu();
      opened = true; menu.hidden = false; menu.setAttribute('aria-hidden', 'false');
      var target = menu.querySelector('[data-retro-action="core-' + selected + '"]'); focus(target);
      var d = child(); if (d && !d.body.classList.contains('paused')) childClick('pause');
      return true;
    }
    function start(core, demo, rom) {
      if (!Object.prototype.hasOwnProperty.call(CORES, core)) return false;
      if (!root.WebAssembly || !root.FileReader || !root.fetch) {
        var note = menu.querySelector('.retro-warning'); note.textContent = 'Ce navigateur ne fournit pas WebAssembly, FileReader ou fetch. RetroArch Web ne peut pas démarrer ici. Utilise un navigateur récent sur PC/Android ou un boîtier externe.'; return false;
      }
      selected = core; if (host.save) host.save('mkt.retroCore', core);
      clearFrame();
      if (!snapshot) {
        ownedPlayer = !host.playerOpen(); if (host.begin) host.begin(ownedPlayer);
        var v = host.getVideo(); snapshot = v ? {video: v, paused: !!v.paused, muted: !!v.muted} : {};
        if (v && v.addEventListener) v.addEventListener('play', pauseVideo);
      }
      pauseVideo(); doc.body.classList.add('retro-running');
      opened = false; menu.hidden = true; menu.setAttribute('aria-hidden', 'true'); toolbar.hidden = false; stage.hidden = false;
      doc.getElementById('retrocore').textContent = CORES[core]; message('Chargement du vrai moteur RetroArch…');
      frame = make('iframe', 'retro-frame', stage); frame.title = 'RetroArch · ' + CORES[core];
      frame.setAttribute('allow', 'autoplay; fullscreen; gamepad'); frame.setAttribute('allowfullscreen', '');
      frame.onload = function () {
        var d = child(); if (!d || !d.getElementById('upload')) { message('Le moteur n’a pas pu être chargé. Quitte puis réessaie sur un navigateur compatible.'); return; }
        if (timer !== null) { root.clearTimeout(timer); timer = null; }
        var css = make('style', '', d.head);
        css.textContent = 'html,body{background:#080a0c!important}#webretrotitle,#footer,#updatenotice{display:none!important}#uploadarea{font-size:16px}#uploadarea input,#startbutton{font-size:16px;padding:12px}#googledriveupload,#dropboxupload,#onedriveupload{display:none!important}#menubar{font-size:13px}#canvas{outline:none}';
        ['keydown', 'keypress', 'keyup'].forEach(function (type) {
          frame.contentWindow.addEventListener(type, function (e) {
            if (isPadEcho(e) && padActive()) { consume(e); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); }
          }, true);
        });
        d.addEventListener('keydown', function (e) {
          if (isBack(e)) { consume(e); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); if (!e.repeat) close(); }
          else if (e.key === 'Tab' || e.keyCode === 9) { consume(e); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); focus(toolbar.querySelector('[data-retro-action="play"]')); }
        }, true);
        frame.contentWindow.addEventListener('error', function () { message('Erreur du moteur. Vérifie la ROM et la compatibilité du navigateur, puis quitte si nécessaire.'); });
        message(rom ? 'Appuie sur Démarrer dans l’écran. Menu : sauvegardes et états.' : 'Importe un fichier local / USB, puis choisis Jouer. Menu : sauvegardes et états.');
        focus(frame);
      };
      var url = 'vendor/webretro/index.html?core=' + core + '&noautorefocus&nobundle';
      if (demo) rom = 'assets/retro-demo/mkt-mire.nes';
      if (rom) url += '&forcestartbutton&rom=' + encodeURIComponent(new URL(rom, root.location.href).href);
      frame.src = url;
      timer = root.setTimeout(function () { message('Chargement lent ou navigateur incompatible. Quitter · Vert reste disponible.'); }, 30000);
      layout(); focus(toolbar.querySelector('[data-retro-action="play"]')); return true;
    }
    function close(restore) {
      if (!opened && !frame && !snapshot) return false;
      clearFrame(); opened = false; menu.hidden = true; menu.setAttribute('aria-hidden', 'true'); toolbar.hidden = true;
      doc.body.classList.remove('retro-running');
      var saved = snapshot; snapshot = null;
      if (saved && saved.video) {
        saved.video.removeEventListener('play', pauseVideo); saved.video.muted = saved.muted;
      }
      if (saved && host.end) host.end(ownedPlayer);
      if (restore !== false && saved && saved.video && !saved.paused && !ownedPlayer) {
        var result = saved.video.play(); if (result && result.catch) result.catch(function () { if (host.notify) host.notify('Appuie sur OK pour reprendre la chaîne.'); });
      }
      ownedPlayer = false;
      if (restore !== false) {
        var target = previousFocus, ancestor = target;
        while (ancestor) { if (ancestor.hidden) { target = null; break; } ancestor = ancestor.parentNode; }
        focus(target && doc.body.contains(target) ? target : host.playerOpen() ? host.getPlayer() : doc.querySelector('.tabs [data-retro-action="open"]'));
      }
      previousFocus = null; return true;
    }
    function action(a) {
      if (a === 'open') return open();
      if (a === 'close') return close();
      if (a === 'core-nestopia') return start('nestopia');
      if (a === 'core-mgba') return start('mgba');
      if (a === 'demo') return start('nestopia', true);
      var game = a.indexOf('game-') === 0 && GAMES[a.slice(5)];
      if (game) return start(game.core, false, 'jeux/' + game.file);
      if (a === 'consoles') return open();
      if (!frame) return false;
      if (a === 'upload') {
        try {
          if (frame.contentWindow.mainCompleted) {
            start(selected); message('Nouveau jeu : attends le moteur puis appuie de nouveau sur Importer jeu · USB. Exporte tes sauvegardes avant de changer de jeu.'); return true;
          }
        } catch (e) { return false; }
        return childClick('upload');
      }
      if (a === 'play') {
        var d = child(); if (opened) { opened = false; menu.hidden = true; menu.setAttribute('aria-hidden', 'true'); }
        if (d && d.body.classList.contains('paused')) childClick('pause');
        focus(frame); if (d) focus(d.getElementById('canvas')); return true;
      }
      if (a === 'native-menu') {
        var n = child(), bar = n && n.getElementById('menubar');
        if (n && !n.body.classList.contains('paused')) childClick('pause');
        if (bar) { bar.classList.add('show'); var h = n.getElementById('menuhider'); if (h) h.checked = true; }
        focus(frame); message('Menu webretro dans l’écran : états rapides et export / import des sauvegardes.'); return true;
      }
      return false;
    }
    function click(target) {
      var el = target;
      while (el && el !== doc.body) { if (el.getAttribute && el.hasAttribute('data-retro-action')) { action(el.getAttribute('data-retro-action')); return true; } el = el.parentNode; }
      return opened || !!frame;
    }
    function handleKey(e) {
      if (!opened && !frame) return false;
      if (!opened && isPadEcho(e) && padActive()) { consume(e); return true; }
      var k = host.keyName ? host.keyName(e) : e.key;
      if (isBack(e)) { consume(e); if (!e.repeat) close(); return true; }
      /* L’iframe gère ses flèches. Ces événements ne sortent pas de son document.
         Toute touche reçue dans le parent reste dans la barre/menu, jamais IPTV. */
      consume(e);
      var group = opened ? menu : toolbar, dir = {ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down'}[k];
      if (dir && host.move) host.move(dir, group);
      else if (k === 'Tab') {
        var items = Array.prototype.slice.call(group.querySelectorAll('button')), at = items.indexOf(doc.activeElement);
        if (items.length) focus(items[(at + (e.shiftKey ? -1 : 1) + items.length) % items.length]);
      } else if ((k === 'Enter' || k === ' ') && !e.repeat && group.contains(doc.activeElement)) click(doc.activeElement);
      return true;
    }
    build();
    return {open: open, close: close, click: click, handleKey: handleKey, layout: layout, isOpen: function () { return opened || !!frame; }, isRunning: function () { return !!frame; }, start: start};
  }
  root.MktRetro = {create: create, cores: function () { return ['nestopia', 'mgba']; }};
}(typeof window !== 'undefined' ? window : this));
