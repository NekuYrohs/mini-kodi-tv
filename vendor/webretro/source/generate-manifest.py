#!/usr/bin/env python3
"""Regenerate this vendor's SHA256 manifests and provenance, without Git changes.
Added 2026-12-08. MIT, same terms as ../LICENSE.
Run from any directory: python3 /path/to/vendor/webretro/source/generate-manifest.py
"""
from pathlib import Path
import hashlib
import json

ROOT = Path(__file__).resolve().parents[1]
WEBRETRO_COMMIT = "ec294546ae4ce540c4704b009c457ced1124b4c2"
CANONICAL_BINARIES = {
    "mgba_libretro.js": "84379e2385f93b36be9617e51467cf2e908768e9bfc2c513c6e3e93414c4e714",
    "mgba_libretro.wasm": "0056acaf057cdf1ee9778a300152ba722d758f3675a6a394d55d5a6665238ba5",
    "nestopia_libretro.js": "7a4f6f0ff8d1cd183f75eaadf182a2fc198f2bc2b7378670a34de2bea3ec27e7",
    "nestopia_libretro.wasm": "db44f9d7209e0ada06280ed6ae4c808d0973d661674068007b077d02d396c28e",
}
assert set(p.name for p in (ROOT / "cores").iterdir()) == set(CANONICAL_BINARIES), "Only the four specified core files may be shipped"


def record(p):
    b = p.read_bytes()
    return {"path": p.relative_to(ROOT).as_posix(), "bytes": len(b), "sha256": hashlib.sha256(b).hexdigest()}


def source(name, repo, commit, license, patches):
    return {"component": name, "repository": "https://github.com/" + repo, "commit": commit, "archive_url": f"https://github.com/{repo}/archive/{commit}.tar.gz", "direct_archive_url": f"https://codeload.github.com/{repo}/tar.gz/{commit}", "license": license, "patches": patches}


components = [
    source("webretro frontend", "BinBashBanana/webretro", WEBRETRO_COMMIT, "MIT", ["source/patches/local-frontend.patch"]),
    source("RetroArch linked into both cores", "libretro/RetroArch", "1f3fa0a35b0b572204911b9845391df62ab22b96", "GPL-3.0", ["source/patches/retroarch.patch"]),
    source("Nestopia UE core", "libretro/nestopia", "a9e197f2583ef4f36e9e77d930a677e63a2c2f62", "GPL-2.0-or-later", ["source/patches/cores/nestopia.patch"]),
    source("mGBA core", "libretro/mgba", "5d48e0744059ebf38a4e937b256ffd5df4e0d103", "MPL-2.0", []),
    source("Emscripten 2.0.15 toolchain", "emscripten-core/emscripten", "38ef6e1737e4918784dbca07804f2a69a13b07dd", "See toolchain archive notices", ["source/patches/emscripten.patch"]),
    source("emsdk 2.0.15 toolchain installer", "emscripten-core/emsdk", "7cba2e0a92b9df42376707dfdae6e1f108f79a27", "See SDK archive notices", []),
]
licenses = {
    "licenses/webretro-MIT.txt": f"https://raw.githubusercontent.com/BinBashBanana/webretro/{WEBRETRO_COMMIT}/LICENSE",
    "licenses/RetroArch-GPL-3.0.txt": "https://raw.githubusercontent.com/libretro/RetroArch/1f3fa0a35b0b572204911b9845391df62ab22b96/COPYING",
    "licenses/Nestopia-GPL-2.0.txt": "https://raw.githubusercontent.com/libretro/nestopia/a9e197f2583ef4f36e9e77d930a677e63a2c2f62/COPYING",
    "licenses/mGBA-MPL-2.0.txt": "https://raw.githubusercontent.com/libretro/mgba/5d48e0744059ebf38a4e937b256ffd5df4e0d103/LICENSE",
    "licenses/mGBA-upstream-README.md": "https://raw.githubusercontent.com/libretro/mgba/5d48e0744059ebf38a4e937b256ffd5df4e0d103/README.md",
    "licenses/Nestopia-copyright-header.txt": "https://raw.githubusercontent.com/libretro/nestopia/a9e197f2583ef4f36e9e77d930a677e63a2c2f62/source/core/api/NstApiEmulator.cpp",
}
binaries = []
for name in sorted(CANONICAL_BINARIES):
    p = ROOT / "cores" / name
    item = record(p)
    item.update({"upstream_url": f"https://raw.githubusercontent.com/BinBashBanana/webretro/{WEBRETRO_COMMIT}/cores/{name}", "canonical_upstream_sha256": CANONICAL_BINARIES[name], "unchanged_from_upstream": item["sha256"] == CANONICAL_BINARIES[name], "linked_components": ["RetroArch", "mGBA" if name.startswith("mgba") else "Nestopia UE"]})
    assert item["unchanged_from_upstream"], "Core changed: update provenance deliberately after rebuilding"
    if p.suffix == ".wasm":
        item["wasm_memory"] = {"initial_bytes": 268435456, "maximum_bytes": 2147483648, "shared": False, "threads": "single-thread; no pthread glue"}
    binaries.append(item)
(ROOT / "BINARY-SHA256SUMS").write_text(''.join(f'{i["sha256"]}  {i["path"]}\n' for i in binaries))

modified = {"index.html", "assets/base.js", "assets/base.css", "pwa.js", "pwa-sw.js"}
added = {"source/BUILD.md", "source/LOCAL-CHANGES.md", "source/index.html", "source/adapt-frontend.py", "source/generate-manifest.py", "source/patches/local-frontend.patch", "BINARY-SHA256SUMS"}
files = []
for p in sorted(ROOT.rglob("*")):
    if not p.is_file() or p.name in {"provenance.json", "SHA256SUMS"}:
        continue
    item = record(p)
    rel = item["path"]
    if rel in licenses:
        item["provenance"] = {"url": licenses[rel], "mode": "first 23 original copyright header lines" if rel.endswith("copyright-header.txt") else "verbatim upstream text"}
    elif rel in added:
        item["provenance"] = {"mode": "local addition", "date": "2026-12-08"}
    else:
        original = "LICENSE" if rel == "licenses/webretro-MIT.txt" else rel
        item["provenance"] = {"url": f"https://raw.githubusercontent.com/BinBashBanana/webretro/{WEBRETRO_COMMIT}/{original}", "mode": "modified frontend; local-frontend.patch" if rel in modified else "copied upstream"}
    files.append(item)

provenance = {
    "schema_version": 1,
    "distribution": "mini-kodi-tv/vendor/webretro",
    "adaptation_date": "2026-12-08",
    "upstream_version": "webretro 6.5",
    "upstream_commit": WEBRETRO_COMMIT,
    "binary_policy": "Unmodified upstream binary/glue pairs, only Nestopia and mGBA",
    "source_commit_evidence": f"https://github.com/BinBashBanana/webretro/blob/{WEBRETRO_COMMIT}/source/readme.md",
    "source_availability": "Free exact-commit archives with local patches and BUILD.md; distributor must preserve availability. No bit-identical rebuild performed.",
    "source_archive_head_verification": {"date": "2026-12-08", "result": "HTTP 200 from codeload for webretro, RetroArch, Nestopia and mGBA"},
    "components": components,
    "runtime_configuration": {"installedCores": ["nestopia", "mgba"], "queryCoreAllowlist": ["nestopia", "mgba"], "bundleCdn": "./", "bundleCdnLatest": "./", "infoJsonUrl": "assets/info.json", "biosCdn": "", "bioses": {}, "bundle_included": False, "required_wrapper_query": "nobundle", "recommended_wrapper_query": "noautorefocus", "cloud_imports": "hidden and disabled; uauth archived but not loaded", "pwa_serviceworker": "disabled; files inert; launch queue disabled", "commercial_roms_included": False},
    "runtime_risks": ["256 MiB initial linear memory per module; up to 2 GiB growth declared", "Single-thread/GLES2 WebGL does not guarantee VIDAA support", "USB input works only when the TV file picker exposes the USB volume", "No browser/TV execution test by vendor subtask; parent owns runtime tests", "No RetroArch asset bundle shipped; graphical menus/assets/shaders may be unavailable"],
    "binaries": binaries,
    "binary_total_bytes": sum(i["bytes"] for i in binaries),
    "files": files,
    "manifest_scope": "provenance.json does not hash itself or SHA256SUMS; SHA256SUMS hashes provenance.json and every other delivered file except itself",
}
(ROOT / "provenance.json").write_text(json.dumps(provenance, indent=2, ensure_ascii=False) + "\n")
all_files = [record(p) for p in sorted(ROOT.rglob("*")) if p.is_file() and p.name != "SHA256SUMS"]
(ROOT / "SHA256SUMS").write_text(''.join(f'{i["sha256"]}  {i["path"]}\n' for i in all_files))
print(f"Wrote provenance.json, BINARY-SHA256SUMS (4 files) and SHA256SUMS ({len(all_files)} files).")
