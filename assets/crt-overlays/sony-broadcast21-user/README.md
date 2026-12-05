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

## Insert optionnel adapté à partir du BVM20MASKF

Dans **Packs écran → Sony Broadcast · 21″ HR Trinitron → Image · B**, le bouton **MASQUE · OFF / ON** remplace **TV INFO · DÉMO** pour ce seul pack. Il ajoute le biseau du fichier **BVM20MASKF.png** fourni dans le dépôt, adapté uniquement à l’intérieur du verre. Les deux anciennes zones TV INFO sur la photo (troisième touche haute et LINE B) commandent aussi ce masque. Le premier BVM, les autres pupitres et le choix séparé BVM20MASKF restent inchangés.

Le masque est un PNG local transparent, pas une source vidéo ni la grille de phosphores du menu Packs. ON/OFF conserve la chaîne, le son, les six molettes, POWER et la source courante. Son état `bezelMask` est mémorisé uniquement pour `broadcast21` dans `mkt.crtMonitor` ; RESET le remet sur OFF. Le guide le cache sans effacer la préférence, et il revient à la fermeture du guide.

`mask-16x9.png` utilise la même toile 1672×941 que le cadre. Le trou est **[425,175,832,468]**, soit 16:9 exact, avec rayon de coin 8 px natifs. La vidéo et ses effets sont projetés dans cette ouverture, en contain ; 4:3 garde des bandes latérales et underscan réduit l’image sans déplacer le biseau. Le format choisi n’est pas changé par l’interrupteur. Pour une chaîne HD 16:9, choisir **FORMAT · 16:9**.

Le masque a été ouvert en vision GPT, puis adapté par reprojection des textures du biseau source, sans générer ni repeindre un moniteur. Les fragments extérieurs du fichier source sont exclus. `mask-geometry.json` documente alpha, géométrie et empreintes. Les sources et le cadre restent inchangés. Il s’agit d’une adaptation d’un autre biseau BVM, pas d’une pièce calibrée propre au modèle Sony 21 pouces ; les proportions de la texture sont ajustées. Aucun warp vidéo, WebGL ou filtre de rendu supplémentaire.

Le rapport `controle-broadcast21-masque-chromium.json` et les captures de démo Full HD accompagnent le ZIP. Le signal de démo est synthétique, pas BFM2 ni une chaîne tierce.
