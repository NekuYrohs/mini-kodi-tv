# Mini Kodi TV

Portail statique français pour IPTV, radio, guide et jeux rétro, utilisable au curseur, au clavier ou à la télécommande. Site : [Mini Kodi TV](https://nekuyrohs.github.io/mini-kodi-tv/).

## Trois écrans, plus l’affichage natif

Le catalogue contient **Sony Broadcast · 21″ HR Trinitron**, **BVM RGB rack salon** et **Sony HR Trinitron · Salle rétro**, ajouté à partir de la nouvelle scène fournie le 8 décembre 2026. **OFF (Natif)** désactive le cadre et les effets ; ce n’est pas un modèle. Les anciens cadres retirés restent hors catalogue. Leurs assets et l’historique Git sont conservés comme archives.

Le Broadcast est le choix initial en 4:3. Le rack salon démarre en 16:9 ; la nouvelle salle rétro en 4:3. Le signal reste proportionné, sans étirement ; les ouvertures, coins, décors et hotspots sont conservés. Les anciennes préférences de cadre sont migrées vers Broadcast en conservant les réglages valides. Un ancien identifiant ne peut plus réactiver un modèle supprimé.

Le salon conserve ses deux bandeaux RGB, les effets/couleurs/vitesse et le mode micro facultatif, avec permission et arrêt du microphone à la sortie. Ses inscriptions HR Trinitron et Multiformat sont vectorielles ; SONY utilise le wordmark original sourcé, sans téléchargement ni police externe. Voir [provenance des marques](assets/crt-logos/README.md). Le modèle exact de ce dessin n’est pas certifié par Sony.

La salle rétro conserve la table, les enceintes et les lampes, avec uniquement la **Nintendo Super Famicom** à gauche et la **SNK Neo Geo AES** à droite, accompagnées de leurs manettes. Les consoles supplémentaires et les piles sous le bureau ont été retirées le 20 décembre 2026. Les marques sont reprises à partir de références photographiques ; les détails reconstruits par IA ne constituent pas une reproduction industrielle certifiée. Le [PNG maître avec alpha](assets/crt-overlays/sony-room-clean/sony-room-overlay.png) mesure 2560 × 1440 ; le portail charge une réduction 1920 × 1080. Voir [la provenance et la géométrie actuelles](assets/crt-overlays/sony-room-clean/README.md). La version précédente reste archivée.

La vidéo et RetroArch passent dans une vraie fenêtre transparente courbe. La pièce entière reste contenue en 16:9, sans recadrage ; un écran portrait affiche des marges. Le pupitre supérieur propose des zones actives et quatre molettes. Leurs infobulles annoncent les commandes logicielles : les petits libellés photographiques ne servent pas à identifier un modèle ou des fonctions matérielles. OPTION reste décoratif. Les trois voyants suivent l’activité du portail, pas un diagnostic du vrai moniteur.

Le bouton **Insert BVM** active désormais une pièce photographique à fenêtre alpha, inspirée d’un accessoire de cadrage BVM. Les boutons de format sélectionnent automatiquement sa variante **4:3** ou **16:9** ; l’ouverture est centrée dans le tube et le signal reste proportionné. Les deux autres cadres conservent leurs masques existants.

## Pupitres et réglages CRT

**Image · B** ouvre le pupitre adapté : six molettes sur le Broadcast (Aperture, Bright, Chroma, Phase, Contrast, Volume réel), cinq sur le rack salon (Aperture, Phase, Chroma, Luminosité, Contraste) et quatre dans la nouvelle salle rétro (Phase, Chroma, Luminosité, Contraste). Les boutons et molettes du châssis ouvrent ou règlent ces mêmes commandes.

POWER, format 16:9/4:3, scanlines, underscan, H/V Delay simulé, Blue Only, Mono, mire SMPTE, direct, masque optionnel et reset restent disponibles. Les réglages image et RGB sont sauvegardés localement. POWER et les mires sont logiciels : ils ne commutent pas une entrée matérielle de la TV. Les effets CRT utilisent CSS/SVG ; aucun shader WebGL n’est nécessaire pour regarder la télévision.

Le bouton **RETROARCH · JEUX / USB** est présent dans chaque pupitre. Il ouvre un moteur séparé, pas une nouvelle source IPTV ou un simple filtre.

## RetroArch Web et fichiers USB

Le bouton **RetroArch · Jeux** de l’accueil, le bouton du lecteur et les trois pupitres ouvrent la même interface. Choisir NES ou Game Boy/Color/Advance charge une seule iframe locale [webretro](https://github.com/BinBashBanana/webretro), avec le vrai RetroArch et le core compilés en WebAssembly. Le frontend et les deux couples JS/Wasm sont servis par ce dépôt : aucun site d’émulation externe, import cloud ni BIOS propriétaire automatique.

Utiliser **Importer jeu · USB** puis sélectionner son fichier `.nes`, `.gb`, `.gbc` ou `.gba`. Le sélecteur est celui du navigateur, pas celui du lecteur multimédia de la TV. **Une clé USB n’est accessible que si le navigateur VIDAA l’affiche et accepte ce type de fichier.** Le site ne scanne pas la clé, n’ouvre pas `/mnt/usb` et ne peut pas contourner un sélecteur absent. Voir [le guide complet USB/manette/sauvegardes](GUIDE-RETROARCH-USB.md).

**Tester la mire NES libre** lance une ROM originale CC0 fournie avec son [assembleur minimal](assets/retro-demo/build_demo.py), sans jeu commercial. Elle permet de séparer le test du moteur du test de l’accès USB. NES/FDS et les systèmes exigeant un BIOS ne sont pas proposés.

Pendant le jeu, la chaîne est temporairement mise en pause et muette, sans changer son URL ni sa file. Le jeu utilise la fenêtre du CRT, avec le même cadrage/clipping. **Vert / Échap** quitte même depuis l’iframe, détruit le moteur et rend le lecteur ; un départ depuis l’accueil revient à l’accueil. Les chiffres/couleurs/CH± ne zappent pas derrière les jeux. **Tab** rend le focus à la barre ; **Jouer** le rend au moteur.

Les touches clavier webretro par défaut sont flèches, **H/G**, Entrée et Espace. Une manette USB/Bluetooth est recommandée si le navigateur expose Gamepad API. Les sauvegardes/états et leur export/import utilisent le menu webretro et IndexedDB : pas d’écriture automatique sur la clé USB. Exporter les sauvegardes importantes avant de quitter ou de changer de jeu.

### Compatibilité réelle

Les effets CRT restent légers ; **l’émulation est différente et utilise WebGL, WebAssembly et Web Audio**. Chaque core livré déclare **256 Mio de mémoire initiale** (plafond 2 Gio), en single-thread sans SharedArrayBuffer. GitHub Pages n’a pas besoin de COOP/COEP pour ces builds. Leur présence ne garantit ni leur exécution ni leur vitesse sur VIDAA. Aucun test sur TV physique ou engagement 60 FPS n’est revendiqué.

Si la mire fonctionne mais que le sélecteur n’affiche pas la clé, le moteur est compatible mais l’import USB ne l’est pas. Si la mire échoue aussi, essayer un navigateur récent PC/Android ou RetroArch natif sur un appareil externe branché en HDMI.

## Télécommande, IPTV et guide

**Jaune** : chaîne précédente. **Bleu** : suivante. **CH−/CH+** : précédente/suivante. Les flèches restent disponibles pour le curseur et les menus ; sur les navigateurs qui transmettent Haut/Bas à la page en lecture sans menu, ils zappent aussi. Aucun zapping derrière un guide, un menu ou RetroArch.

**0–9** compose le numéro de la playlist avec délai de **750 ms**, ou validation **OK**. Les numéros à plusieurs chiffres sont conservés, ainsi que le pavé numérique et les codes télécommande reconnus. Les raccourcis historiques 0 Favori / 1 Guide / 2 Rappel restent une option dans Réglages → Touches numériques.

**G** : guide. **R** : rappel A↔B. **B** : image. **P** : Écrans. **F** : plein écran. **Vert** ferme d’abord le menu/guide, sinon le lecteur. **Rouge deux fois** masque une chaîne. Les favoris et la file active restent indépendants : le lecteur conserve l’ordre affiché lors du lancement depuis l’accueil ou le guide.

Les sept boutons virtuels **Guide / Favori / Rappel / RetroArch / Image / Écrans / Retour Vert** apparaissent au lancement, au curseur/flèches/Tab, puis disparaissent après 4,5 secondes d’inactivité, sauf si un bouton garde le focus. RetroArch remplace le bouton de l’ancien BVM supprimé ; aucun nouveau raccourci numérique n’est imposé.

Les quatre playlists restent dans `index.html`. Réglages permet d’indiquer M3U, XMLTV et proxy. Le classement du guide, les favoris, profils ordinateur/tablette/téléphone/Smart TV et l’horloge sont conservés. Les badges SD/HD/FHD/UHD reflètent les métadonnées ou la résolution du flux en cours ; « ? » signifie inconnue. Un navigateur TV peut refuser certains codecs, CORS ou flux : le portail ne les transforme pas en codecs compatibles.

Le guide allégé retire les séparateurs superflus et les barres permanentes secondaires. L’aperçu vidéo est agrandi, les numéros et noms des chaînes restent visibles, et les profils d’écran, réglages d’image, jeux et aides sont regroupés sous **Options**. La recherche, les catégories, les favoris et le classement restent accessibles.

## Fichiers, sources et validation

Conserver `index.html`, `crt-packs.js/css`, `crt-monitor.js/css`, `crt-rgb.js`, **`mkt-retro.js/css`**, `assets/` et **`vendor/webretro/`** ensemble. Pas de build ni serveur applicatif nécessaire ; utiliser HTTPS ou, pour tester, `python3 -m http.server 8765`. Ne pas ouvrir le portail en `file://` pour l’émulation.

Tests : `node --test tests/*.test.cjs`. Les tests des modèles retirés sont remplacés par les contrats du catalogue limité et de migration. Les tests communs IPTV, guide, favoris, rappel et télécommande restent actifs. Le contrôle Chromium de livraison utilise un signal H.264 synthétique et la ROM CC0 ; ce n’est pas un test de chaînes réseau commerciales ni d’une TV physique.

Pour la mise à jour du 20 décembre, la batterie de tests finale n’est pas relancée, conformément à la demande de publication directe. Les mesures alpha servent uniquement à intégrer les nouvelles images ; les validations historiques ne sont pas présentées comme une validation de cette mise à jour.

Licences distinctes : frontend webretro MIT, RetroArch GPLv3, Nestopia GPLv2, mGBA MPL2.0. Consulter [les licences intégrales et les sources aux commits exacts](vendor/webretro/source/index.html), les [instructions de compilation et patches](vendor/webretro/source/BUILD.md) et le [manifeste des binaires](vendor/webretro/BINARY-SHA256SUMS). Les quatre binaires upstream sont intacts. La licence du frontend ne remplace pas celle des moteurs.
