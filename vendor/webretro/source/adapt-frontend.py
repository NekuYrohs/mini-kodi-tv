#!/usr/bin/env python3
"""Apply the mini-kodi-tv frontend adaptation to the exact upstream webretro clone.
MIT (same terms as ../LICENSE). Added 2026-12-08; no core binary is modified.
Usage: python3 source/adapt-frontend.py /path/to/webretro-at-ec294546
"""
from pathlib import Path
import difflib
import re
import subprocess
import sys

VENDOR = Path(__file__).resolve().parents[1]
UPSTREAM = Path(sys.argv[1]).resolve()
COMMIT = "ec294546ae4ce540c4704b009c457ced1124b4c2"
assert subprocess.check_output(["git", "-C", str(UPSTREAM), "rev-parse", "HEAD"], text=True).strip() == COMMIT
patches = []


def replace(text, old, new, count=1):
    assert text.count(old) == count, f"Unexpected upstream occurrence count: {old!r}"
    return text.replace(old, new)


def publish(name, text):
    original = (UPSTREAM / name).read_text()
    (VENDOR / name).write_text(text)
    patches.extend(difflib.unified_diff(original.splitlines(keepends=True), text.splitlines(keepends=True), fromfile="a/" + name, tofile="b/" + name))


js = (UPSTREAM / "assets/base.js").read_text()
js = replace(js, "// please dont use IE", "// Adaptation mini-kodi-tv, 2026-12-08: local-only NES/GBA; see source/LOCAL-CHANGES.md.\n// please dont use IE")
for name, value in [("bundleCdn", '"./"'), ("bundleCdnLatest", '"./"'), ("biosCdn", '""'), ("infoJsonUrl", '"assets/info.json"'), ("standaloneDownloadUrl", '""'), ("bioses", "{}"), ("installedCores", '["nestopia", "mgba"]'), ("appIsPwa", "false")]:
    js, n = re.subn(r"^var " + name + r" = .*;$", "var " + name + " = " + value + ";", js, flags=re.M)
    assert n == 1, name
js = replace(js, 'function getCore(name, callback, err) {\n', 'function getCore(name, callback, err) {\n\tif (!installedCores.includes(name)) {\n\t\tif (err) err(new Error("Cœur non installé : " + name));\n\t\treturn;\n\t}\n')
js = replace(js, 'function downloadStandaloneWebretro() {\n', 'function downloadStandaloneWebretro() {\n\tif (!standaloneDownloadUrl) return;\n')
js = replace(js, '\tuauth.open(type, exts.split(", "), handleWebFile);', '\t// Cloud import disabled; the DOM and genuine local FileReader import remain intact.\n\treturn;')
js = replace(js, 'function readyLaunchQueue() {\n', 'function readyLaunchQueue() {\n\tif (!appIsPwa) return;\n')
js = replace(js, '\t// ?core query\n', '\t// ?core query: reject every core not actually shipped, including autodetect.\n\tif (queries.core && !installedCores.includes(queries.core)) {\n\t\talert("Cœur indisponible. Choisissez Nestopia (NES) ou mGBA (GB/GBC/GBA).");\n\t\tshowCoreList();\n\t\treturn;\n\t}\n')
js = replace(js, '\t\ttry {\n\t\t\tif (!window.chrome) alert("Best performance on Chrome!");\n\t\t} catch (e) {\n\t\t\tconsole.warn(e);\n\t\t}\n\t\t\n', '')
for old, new in [("Getting core", "Chargement du cœur"), ("Getting assets", "Chargement des ressources"), ("Waiting for emulator", "Démarrage de l’émulateur")]:
    js = js.replace('"' + old + '"', '"' + new + '"')
publish("assets/base.js", js)

html = (UPSTREAM / "index.html").read_text()
html = replace(html, '<html lang="en">', '<html lang="fr">')
html = replace(html, '<!-- Source Code: https://github.com/BinBashBanana/webretro -->', '<!-- Source Code: https://github.com/BinBashBanana/webretro -->\n<!-- Adaptation mini-kodi-tv, 2026-12-08: see source/LOCAL-CHANGES.md. -->')
for line in ['\t\t<link rel="manifest" href="manifest.json">\n', '\t\t<link rel="dns-prefetch" href="https://cdn.jsdelivr.net/">\n', '\t\t<script type="text/javascript" src="pwa.js"></script>\n', '\t\t<script type="text/javascript" src="uauth/uauth.js"></script>\n']:
    html = replace(html, line, '')
for old, new in [('Select a Core', 'Choisir un cœur'), ('Sort by:', 'Trier par :'), ('>System</option>', '>Système</option>'), ('>Core name</option>', '>Nom du cœur</option>'), ('>Library name</option>', '>Nom de bibliothèque</option>'), ('value="Choose ROM File"', 'value="Importer un fichier ROM"'), ('value="Start"', 'value="Démarrer"'), ('>Loading</p>', '>Chargement</p>'), ('>Paused</h1>', '>En pause</h1>'), ('>Click to resume</h3>', '>Cliquer pour reprendre</h3>'), ('Back to core selection', 'Retour au choix du cœur'), ('<h2><span id="systemname"></span> Emulator</h2>', '<h2>Émulateur <span id="systemname"></span></h2>')]:
    html = replace(html, old, new)
html = replace(html, '<li><a href="?core=autodetect" class="greyer">', '<li class="local-disabled"><a href="?core=autodetect" class="greyer">')
html = replace(html, '\t\t\t\t\t<a href="info/" target="_blank">Info</a>', '\t\t\t\t\t<a href="info/" target="_blank">Info</a>\n\t\t\t\t\t<a href="source/" target="_blank">Licences et sources</a>')
html = replace(html, '\t\t\t\t\t\t\t<li><a href="https://github.com/BinBashBanana/webretro" target="_blank">GitHub</a></li>', '\t\t\t\t\t\t\t<li><a href="https://github.com/BinBashBanana/webretro" target="_blank">GitHub</a></li>\n\t\t\t\t\t\t\t<li><a href="source/" target="_blank">Licences et sources</a></li>')
publish("index.html", html)

css = (UPSTREAM / "assets/base.css").read_text()
css += '\n/* mini-kodi-tv, 2026-12-08: retain referenced DOM nodes but remove unavailable UI. */\n#googledriveupload, #dropboxupload, #onedriveupload,\n#downloadstandalonebutton, .local-disabled {\n\tdisplay: none !important;\n}\n'
publish("assets/base.css", css)
publish("pwa.js", '// mini-kodi-tv, 2026-12-08: PWA/service worker registration is intentionally disabled.\n')
publish("pwa-sw.js", '// mini-kodi-tv, 2026-12-08: inert compatibility file; no fetch handler or caching.\n')
(VENDOR / "source/patches/local-frontend.patch").write_text(''.join(patches))
print("Frontend adaptation and source/patches/local-frontend.patch written; core binaries unchanged.")
