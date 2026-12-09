# Sony HR Trinitron · Salle rétro

Nouvel écran ajouté à Mini Kodi TV à partir de la scène 16:9 et des deux gros plans du moniteur fournis par l’utilisateur le 8 décembre 2026. Broadcast21 et BVM RGB rack salon restent inchangés et sélectionnables.

## Images et restauration

La scène d’origine mesure 1024 × 576. Une restauration haute résolution par IA précède une retouche ciblée du moniteur, avec les gros plans comme références. La composition de la pièce, les consoles, la table, les enceintes et les lampes sont conservées dans le nouvel overlay. Les détails sont reconstruits : ce n’est pas une photographie 4K native.

`sony-room-overlay.png` est le maître RGBA de 2816 × 1584. Il possède une seule fenêtre transparente intérieure, suivant le verre bombé. Les bords de la scène restent opaques. La transparence est produite par la retouche d’image ; aucun damier simulé, détourage de fond par script ni texte ajouté après génération.

`sony-room-overlay-hd.png` est la version du portail, de 1920 × 1080, obtenue par réduction Lanczos et compression PNG sans perte supplémentaire. Elle pèse environ 2,4 Mo. Le navigateur ne charge cette photo qu’à la sélection du pack ; les gros plans et le maître opaque de travail ne sont pas nécessaires à la lecture et ne sont pas publiés.

## Inscriptions et marques

Les inscriptions demandées sont reprises dans l’image : **HR Trinitron**, **SONY**, **OPTION**, **OVER LOAD**, **STANDBY**, **POWER**. Les gros plans servent à la matière, au biseau, à la prise et aux libellés du bas. Les petites inscriptions ambiguës du pupitre ne certifient aucune fonction matérielle. Le nom et la diagonale exacte du modèle ne sont pas établis ; le catalogue n’en invente pas.

SONY et Trinitron restent des marques de leurs titulaires. Les photographies et le décor ont été fournis par l’utilisateur ; aucune attribution à Sony ni approbation de ce portail par la marque n’est revendiquée.

## Vidéo, pupitre et indicateurs

La scène complète utilise `contain` : même calage pour le cadre, le trou alpha, le verre noir derrière le signal et les hotspots. La vidéo et le stage RetroArch suivent le même rectangle et le même contour. Les formats 4:3 et 16:9 sont contenus dans l’ouverture, sans étirement ; les zones inutilisées restent noires. Le profil initial est 4:3, scanlines 25 %, pas de 2 px et grille Trinitron. Le masque 16:9 est un insert CSS optionnel.

Le pupitre supérieur propose quatre molettes et dix-sept zones-boutons. Les infobulles annoncent les commandes logicielles du portail, et non une transcription des libellés photographiques. Image, formats, scanlines, underscan, Blue Only, Mono, H/V Delay, mires, masque, reset, direct, RetroArch et POWER utilisent les mêmes fonctions que les pupitres existants. OPTION reste décoratif ; ce n’est pas un sélecteur USB.

Les trois indicateurs sont logiciels : POWER suit l’état du pupitre, STANDBY la veille ou l’attente du direct, OVER LOAD l’erreur de lecture du portail. Ils ne mesurent ni la charge électrique ni l’état d’un moniteur Sony réel. Les calques décoratifs et les voyants sont traversables aux événements pointeur.

## Géométrie et contrôle

`geometry.json` donne les dimensions, le contour alpha à 21 points, les positions des hotspots et les empreintes SHA-256 des deux PNG. La fenêtre du maître occupe le rectangle `[1014, 469, 806, 621]` et contient 485 798 pixels entièrement transparents. Les coordonnées runtime sont ramenées à la toile Full HD.

La suite Node vérifie catalogue, dimensions, références, rectangles, ratios, projection du contour, insert et zones bornées. Le contrôle Chromium utilise une vidéo H.264 synthétique Full HD et une mire NES CC0 exécutée par Nestopia. Il teste aussi l’import local, les états IndexedDB, mGBA et le retour au lecteur. La TV VIDAA physique et son accès USB ne sont pas testés.
