# Reconstruire les deux binaires livrés

Les versions proviennent du fichier upstream [readme.md](readme.md), conservé intégralement depuis webretro `ec294546ae4ce540c4704b009c457ced1124b4c2`. Les binaires redistribués ne sont pas reconstruits dans cette adaptation. Ces commandes reproduisent le processus documenté ; elles ne constituent pas une affirmation de reproduction bit à bit vérifiée.

Les téléchargements de sources sont gratuits, sans compte, et épinglés aux commits, jamais à `master`. Les [liens directs de toutes les sources et licences](index.html) restent disponibles à côté du frontend. Conserver ces sources et leurs notices lors de toute redistribution ; le distributeur doit assurer leur disponibilité, y compris si l’hébergement amont disparaît.

## Outils

Sur Linux ou WSL2, prévoir Git, Python 3, Bash, GNU Make et `patch`. Le compilateur historique est **Emscripten 2.0.15**, et non la dernière version. Son commit de tag est `38ef6e1737e4918784dbca07804f2a69a13b07dd`. Le SDK au tag 2.0.15 est le commit `7cba2e0a92b9df42376707dfdae6e1f108f79a27` ; ces deux identifiants ont été vérifiés par `git ls-remote` le 8 décembre 2026.

Dans les commandes suivantes, définir `VENDOR` au chemin absolu de cette copie et travailler dans un nouveau dossier de build hors de cette copie :

```sh
VENDOR=/chemin/vers/vendor/webretro
mkdir webretro-build
cd webretro-build
WORK="$PWD"

git clone -n https://github.com/emscripten-core/emsdk.git
cd emsdk
git checkout 7cba2e0a92b9df42376707dfdae6e1f108f79a27
./emsdk install 2.0.15
./emsdk activate 2.0.15
patch -u -p0 -i "$VENDOR/source/patches/emscripten.patch"
. ./emsdk_env.sh
cd "$WORK"
```

Le patch Emscripten modifie `upstream/emscripten/src/library_webgl.js` pour le correctif WebGL expliqué dans le readme upstream. Il ne réduit pas les exigences WebGL ou mémoire de la TV.

## Compiler les cores

Nestopia UE utilise le commit `a9e197f2583ef4f36e9e77d930a677e63a2c2f62`, avec le patch `cores/nestopia.patch` et le makefile `libretro/Makefile`. mGBA utilise le commit `5d48e0744059ebf38a4e937b256ffd5df4e0d103`, sans patch core, avec `Makefile.libretro`.

```sh
git clone -n https://github.com/libretro/nestopia.git
cd nestopia
git checkout a9e197f2583ef4f36e9e77d930a677e63a2c2f62
git apply "$VENDOR/source/patches/cores/nestopia.patch"
cd libretro
emmake make -f Makefile platform=emscripten
cd "$WORK"

git clone -n https://github.com/libretro/mgba.git
cd mgba
git checkout 5d48e0744059ebf38a4e937b256ffd5df4e0d103
emmake make -f Makefile.libretro platform=emscripten
cd "$WORK"
```

## Lier chaque core avec RetroArch

RetroArch utilise le commit `1f3fa0a35b0b572204911b9845391df62ab22b96` et le patch `retroarch.patch`. Les deux cores ont les réglages GLES2/default, sans pthreads ni Asyncify spécifique. Le patch de `dist-cores.sh` fixe la heap initiale à `268435456` et la pile à `8388608` pour ces cores. Ne pas ajouter un réglage mémoire au frontend en prétendant modifier le binaire.

```sh
git clone -n https://github.com/libretro/RetroArch.git
cd RetroArch
git checkout 1f3fa0a35b0b572204911b9845391df62ab22b96
git apply "$VENDOR/source/patches/retroarch.patch"
cp "$WORK/nestopia/libretro/nestopia_libretro_emscripten.bc" dist-scripts/
cp "$WORK/mgba/mgba_libretro_emscripten.bc" dist-scripts/
cd dist-scripts
emmake ./dist-cores.sh emscripten
cd "$WORK"
```

Les sorties attendues sont `RetroArch/pkg/emscripten/nestopia_libretro.js`, `nestopia_libretro.wasm`, `mgba_libretro.js`, `mgba_libretro.wasm`. Avant remplacement, vérifier la mémoire, l’absence de pthreads et le vrai démarrage avec une ROM libre sur navigateur puis sur la TV, et mettre à jour SHA256/provenance. Le readme upstream contient les autres étapes et réglages de référence ; les patches des autres cores sont conservés pour ne pas tronquer cette documentation, mais leurs binaires ne sont pas distribués.

## Reproduire les seuls changements frontend

Depuis une copie propre de webretro au commit `ec294546ae4ce540c4704b009c457ced1124b4c2`, appliquer `source/patches/local-frontend.patch` avec `git apply`. Ce patch ne modifie que `index.html`, `assets/base.js`, `assets/base.css`, `pwa.js`, `pwa-sw.js`. La version vendorizée inclut en outre cette documentation, les licences et les manifestes ; aucun patch binaire local n’existe.

Pour régénérer ce patch et ces cinq fichiers dans le vendor actuel, utiliser :

```sh
python3 source/adapt-frontend.py /chemin/vers/clone-webretro-au-commit-exact
python3 source/generate-manifest.py
sha256sum -c SHA256SUMS
```

Le helper d’adaptation vérifie le commit du clone et n’exécute ni commit ni push. Le contrôle SHA256 vérifie les fichiers, pas leur fonctionnement sur VIDAA.
