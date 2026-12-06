# Sony HR Trinitron Multiformat — broadcast 21 pouces (photo utilisateur)

## Fidélité et périmètre

Aucun numéro de modèle n'est attribué. « broadcast 21 pouces » reprend la désignation utilisateur, non une mesure certifiée du tube. `original.png` est une copie **octet pour octet** de la source. `broadcast21.png` garde les **1672 × 941 pixels et tous les canaux RGB strictement identiques**, y compris sous transparence. Seul le canal alpha est ajouté/modifié. Aucun moniteur n'a été généré ou redessiné, aucun label n'a été ajouté à l'image.

Le dossier contient l'overlay, la source intacte, la géométrie, la validation et cette notice. Le pack `broadcast21` est enregistré dans `crt-packs.js` et son bouton dans le menu Packs écran. `crt-monitor.js` raccorde les boutons et les six molettes ; un PNG téléchargé seul reste un asset visuel, pas le logiciel de contrôle.

## Masque et ouverture

Le fond blanc/quasi blanc de luminance minimale ≥ 190 et de différence RGB ≤ 24 est supprimé **uniquement dans les composantes connectées aux bords de la toile**. Les inscriptions claires enfermées dans le moniteur sont préservées. Une rangée de transition reçoit un alpha progressif, sans retoucher son RGB.

Le verre est isolé numériquement dans la ROI `[400,95,882,625]`, par sa transition gris/noir (composante de luminance OpenCV > 65 contenant le pixel `[840,400]`). Son enveloppe convexe, simplifiée à 0,4 px puis étendue de 2 px uniquement en alpha pour retirer le liseré résiduel du verre, fournit **34 points**. Cela suit le haut/bas légèrement bombés et les angles, sans inventer un écran rectangulaire. Le masque est anti-aliasé à 4×.

- Toile native : **1672 × 941**.
- `opening` : **[403, 100, 876, 617]** (boîte englobante en pixels, pas le clip).
- `screenPathPixels` : contour natif horaire, fermé implicitement, borné par `opening`.
- `screenRadius` : `1.8% / 2.5%` (CSS de secours uniquement ; le polygone est autoritaire).
- Toutes les valeurs `x`, `y`, `width`, `height` des hotspots sont des **pourcentages de la toile entière**, avec `x/y` au coin supérieur gauche. Pour un canvas ajusté à la photo, multiplier par `canvasWidth/100` ou `canvasHeight/100`. Ne pas recadrer au boîtier.
- `rectPixels` et `centerPixels` fournissent les mêmes zones en pixels natifs pour vérification.

## Commandes : 28 rôles univoques

Détection numérique : **18 petites touches, deux rangées de 9** : les sept premières par rangée, puis deux touches à droite par rangée (deux paires). S'y ajoutent **deux petites commandes rondes RGB A / LINE B, une grande commande à gauche, six molettes et un POWER**, soit **28 hotspots**. Les touches carrées sont localisées par composantes connectées ; leurs zones de clic incluent 3 px de padding. Les six molettes sont centrées par détection circulaire (Hough), avec une zone de 43 × 43 px. Les zones ne se chevauchent pas.

Chaque hotspot contient exactement une `action` ou une `key` existante. Les rôles logiciels sont explicitement une adaptation ; les noms positionnels des touches évitent de prétendre lire des inscriptions incertaines. Les labels R/G/B de simulation ne certifient pas des inscriptions physiques : ils donnent `source-live` = DIRECT (flux courant), `source-smpte` = mire SMPTE locale et `mask` = insert BVM 16:9 ON/OFF. **Aucune vraie commutation d'entrée RGB/SDI.** Les deux touches SELECT prévues utilisent `format`, et les deux MENU `settings` ; aucune action `close` supplémentaire n'est inventée. La grande commande gauche utilise `settings`. Seul POWER utilise `power`. Les six molettes utilisent les keys `aperture`, `bright`, `chroma`, `phase`, `contrast`, `volume` de gauche à droite.

| ID / position | Zone de clic `[x,y,w,h]` px | Action ou key unique | Rôle logiciel explicite |
|---|---|---|---|
| button-upper-01 | 476, 821, 23, 25 | `source-live` | R · simulation DIRECT (flux courant) |
| button-upper-02 | 511, 821, 23, 25 | `source-smpte` | G · simulation MIRE SMPTE locale |
| button-upper-03 | 546, 821, 23, 25 | `mask` | Masque BVM 16:9 ON/OFF |
| button-upper-04 | 581, 822, 23, 24 | `wide` | Format 16:9 |
| button-upper-05 | 619, 821, 24, 25 | `classic` | Format 4:3 |
| button-upper-06 | 655, 821, 23, 25 | `scan` | Activer/désactiver les scanlines |
| button-upper-07 | 697, 821, 24, 25 | `underscan` | UNDERSCAN · simulation |
| button-upper-08 | 741, 821, 23, 25 | `format` | SELECT · basculer 4:3 / 16:9 |
| button-upper-09 | 787, 822, 36, 24 | `settings` | MENU · ouvrir le pupitre Image |
| button-lower-01 | 475, 862, 24, 25 | `hv` | H/V DELAY · simulation |
| button-lower-02 | 510, 862, 24, 25 | `blue` | BLUE ONLY · simulation |
| button-lower-03 | 546, 862, 23, 25 | `mono` | MONO · simulation |
| button-lower-04 | 581, 862, 23, 25 | `reset` | Réinitialiser les réglages du pupitre |
| button-lower-05 | 619, 862, 23, 25 | `format` | Basculer le format 4:3 / 16:9 |
| button-lower-06 | 654, 862, 24, 25 | `source-live` | DIRECT · revenir au flux courant |
| button-lower-07 | 697, 862, 24, 25 | `settings` | Ouvrir le pupitre Image |
| button-lower-08 | 741, 862, 23, 25 | `format` | SELECT · basculer 4:3 / 16:9 |
| button-lower-09 | 787, 862, 36, 25 | `settings` | MENU · ouvrir le pupitre Image |
| large-left-control | 361, 832, 45, 48 | `settings` | Grande commande gauche · ouvrir le pupitre Image |
| knob-aperture | 886, 834, 43, 43 | `aperture` | APERTURE · réglage du contrôleur |
| knob-bright | 955, 834, 43, 43 | `bright` | BRIGHT · réglage du contrôleur |
| knob-chroma | 1018, 834, 43, 43 | `chroma` | CHROMA · réglage du contrôleur |
| knob-phase | 1080, 834, 43, 43 | `phase` | PHASE · réglage du contrôleur |
| knob-contrast | 1141, 834, 43, 43 | `contrast` | CONTRAST · réglage du contrôleur |
| knob-volume | 1199, 835, 43, 43 | `volume` | VOLUME · réglage du contrôleur |
| button-power | 1289, 830, 35, 48 | `power` | POWER · couper/rétablir image et son sans déconnecter le flux |

| button-rgb-a | 440, 824, 20, 20 | `source-live` | RGB A · simulation DIRECT (flux courant, pas une vraie entrée) |
| button-line-b | 440, 864, 20, 20 | `mask` | LINE B · Masque BVM 16:9 ON/OFF |

Les petites commandes rondes RGB A et LINE B sont respectivement adaptées à DIRECT et Masque ON/OFF, sans prétendre commuter une entrée physique. Une inspection unique du dérivé a permis de compléter ces deux commandes.

## Vérifications

`validation.json` contient les empreintes SHA-256 et les assertions automatiques : source octet-exacte, RGB égal à chaque pixel, dimensions conservées, PNG RGBA, fond extérieur blanc connecté entièrement transparent, quatre bords de toile transparents, centre de verre ouvert, contour convexe de 24–80 points, géométries bornées, 28 rôles supportés et centres de contrôles opaques. Les positions estimées des commandes rondes restent une approximation au pixel près, non un relevé métrologique.

SHA-256 source : `23ac9673f01917c576e5c5e990bc5fd9025e7ffd7d9e93c03db6fa8d656d87a8`.

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:59059dfe7d1cb8ef667e3d12fcb6eff6f9cd40ff89cee22443cce2e9be614619 -->

## Insert graphite 16:9

Dans **Image · B**, **MASQUE · OFF / ON** active le même insert que la troisième touche de la rangée haute et la touche **LINE B** sur la façade. Le biseau graphite est dessiné en CSS et découpé au contour du verre. Le fichier `mask-16x9.png`, dérivé de **BVM20MASKF**, reste la référence géométrique.

L’ouverture reste **832 × 468 px natifs**, à **[425, 175]** sur la toile **1672 × 941**, avec des coins de rayon **8 px natifs**. L’insert ne change pas le format : **FORMAT · 16:9** remplit l’ouverture si le signal est en 16:9 ; le 4:3 conserve ses bandes latérales. L’underscan réduit seulement le signal.

Le réglage `bezelMask` est propre à ce Sony et mémorisé dans `mkt.crtMonitor`. Le guide masque l’insert temporairement et **RESET** le désactive. Le bouton ne change ni la source, ni le son, ni le flux.

<!-- /coderabbit-ai-generated:v1 -->

Le rapport `controle-broadcast21-masque-chromium.json` et les captures de démo Full HD accompagnent le ZIP. Le signal de démo est synthétique, pas BFM2 ni une chaîne tierce.

## Studio rétro et calage du tube

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:d5cc6e4887b8e2fb0a1eced7a6a261e101e47e2db9b61d58d3d599de2950dc2f -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:8c78f43ec4f88c6d1c04edb2833a1b2540d7eaca1ab47ee68a882f74ae659927 -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:e34a092c1dc74c76f86c3b3747f97db819109a5ad20d2fe4251c666dede529f4 -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:3347791edff6be1bb79b2c9376888f2e206466037325cff357298dfa06ae7d48 -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:eb681ef4d22d1e5751c99ac9492e36e2f3b1dfef76b57e2ca9570c64916a5777 -->

Le décor `retro-studio.svg` est une scène 1920 × 1080 avec une table dégagée et un éclairage discret.

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 --> La photo, le verre, l’insert optionnel et les commandes gardent la même projection uniforme. Un fond noir, découpé au contour d’origine, empêche le décor de traverser le verre en 16:9, en underscan ou à l’arrêt. Le cadrage 4:3 est le réglage initial ; le 16:9, la mire SMPTE et les six molettes restent disponibles.

Le calage porte sur la boîte du verre **876 × 617** de la photo. Sur une dalle 55 pouces 16:9 utilisée en plein écran sans surbalayage, le facteur uniforme est `hypot(largeurÉcran, hauteurÉcran) × (20 / 55) / hypot(876, 617)`. En Full HD, le verre mesure **654,91 × 461,28 px**, soit **801,06 px** de diagonale ; en 4K UHD, ces valeurs doublent. Hors 16:9, la scène est contenue et centrée, avec un calage relatif à cette scène.

<!-- /coderabbit-ai-generated:v1 -->
