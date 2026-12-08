# Cadres classiques Sony et modules BKM

Conserver le premier BVM et les cinq packs fins, puis ajouter BVM-20F1E, PVM-20L5 et Trinitron KV-29 dans l’esprit du cadre original : relief, poignées, ventilation, enceintes et panneau inférieur selon le modèle. Les nouveaux choix s’ouvrent en 4:3 ; le 16:9 reste disponible sans étirer ni rogner la vidéo.

BVM : lignes à 25 % et 2 px, vignettage léger. PVM : 30 % et 3 px, grille Trinitron et halo discret ; Phase, Chroma et Brightness indépendants dans `mkt.crtStudio`. KV-29 : silhouette de verre convexe, reflets et coins arrondis, sans shader de déformation.

Rechercher les sources graphiques demandées (Duimon Retroarch-Overlays, Duimon-Mega-Bezel et OrionsAngel), vérifier la présence réelle des panneaux BKM-10R/BKM-15R et conserver provenance/licences. Ne pas prétendre trouver un module absent. Privilégier les fichiers réutilisables intacts ; si un recadrage n’est pas autorisé, présenter la référence et construire un panneau original CSS/SVG, avec voyants pilotés par les états TV, radio identifiée et attente.

Le châssis et les effets restent non bloquants ; seules les commandes sont interactives. Réserver une marge au panneau sans couvrir le flux. Préserver les sept boutons temporaires, le guide, le numérique, les couleurs et le plein écran. Tester la restauration native, les préférences et la vidéo unique, puis publier en avance rapide avec vérification des fichiers servis et ZIP complet.

## Ajout BVM-1310 — fichiers fournis

Ajouter deux packs utilisant réellement les PNG Standard/Slimframe de l’archive Loony555, sans les retoucher et sans remplacer aucun choix existant. Conserver également le preset `.slangp`, les deux configurations `.cfg` et le ZIP source complet. Ne pas prétendre exécuter un shader RetroArch dans VIDAA.

À la première intégration, les commandes photographiées étaient décoratives et les réglages réels se trouvaient dans Packs écran (historique, désormais dépassé). Les PNG restent intacts, mais leurs hotspots et potentiomètres sont maintenant interactifs et le pupitre Image · B expose les commandes. L’ajustement 16:9, les formats 4:3/16:9, le chargement à la demande et le masquage dans le guide sont conservés. La validation locale et la publication en ligne sont acquises ; les fichiers servis ont été vérifiés par leurs empreintes.

## BVM-20F1E réaliste et nouveaux cadres utilisateur — 4 décembre, seconde livraison

Ajouter sans remplacer les douze choix existants : un BVM-20F1E photoréaliste généré d’après les références et le masque, le masque BVM fourni en option propre, sept cadres photo uniques issus des nouvelles pièces jointes (le doublon NES ne produit pas deux choix). Conserver les originaux et documenter les dérivés avec ouverture alpha. Les photos PVM restent nommées PVM ; le nouveau BVM est une adaptation inspirée au format TV, pas une reproduction certifiée du matériel Sony.

Le moteur ES5 indépendant `crt-monitor.js` est réalisé : POWER logiciel (noir et muet sans déconnexion), 4:3/16:9, scanlines, underscan, H/V Delay simulé, Blue Only, Mono, mire SMPTE, TV Info et quatre potentiomètres. Les hotspots visibles et Image · B sont reliés aux commandes. Les résultats locaux acquis sont 307 tests réussis et un contrôle Chromium couvrant 110 dispositions, les interactions clavier/glisser, la restauration du son/styles et zéro réinitialisation média. Ce contrôle ne constitue pas un essai sur TV physique ni sur flux réels ; 60 FPS n’a pas été mesuré. La publication et la vérification en ligne sont terminées ; le ZIP complet contient le reçu lié au commit et les rapports de validation.

## Moniteur Sony Broadcast 21 pouces — 5 décembre

Ajouter un vingt-deuxième choix à partir du PNG utilisateur, sans refaire son châssis ni retirer le premier BVM. Ouvrir le verre en alpha selon son contour courbe, conserver la source et les pixels RGB. Projeter cette découpe sur la vidéo et les effets, avec arrondi de repli ; garder le signal proportionné et le masque aligné au changement de taille ou d’underscan.

Rendre les commandes visibles fonctionnelles avec une sémantique locale explicite pour les entrées imprimées. Donner six molettes à ce seul pack : Aperture, Bright, Chroma, Phase, Contrast et Volume réel. Préserver les anciens états et les quatre molettes des autres photos ; restaurer le volume antérieur au retour/arrêt. Tester avec un signal synthétique Full HD et capturer le vrai rendu dans le portail, puis vérifier la publication et livrer le ZIP complet.

Validation locale achevée : 328 tests réussis, 0 échec ; Chromium avec signal H.264 Full HD, 22 boutons + six molettes et vingt dispositions courbes. Les erreurs console et les réponses locales 404 sont absentes. Le volume reste choisi quand seul le pupitre se ferme et est restauré en quittant le cadre ; les styles natifs et le premier BVM sont retrouvés.

Livraison vérifiée : les fichiers servis par GitHub Pages correspondent aux empreintes du dépôt aux adresses normales et versionnées. L’archive complète contient le mockup Full HD, le guide, les rapports et le nouveau PNG source intact. Le reçu de publication et le manifeste du ZIP identifient le commit final.

## Masque BVM 16:9 adapté — demande suivante du 5 décembre

Réutiliser la texture du BVM20MASKF fourni pour former un insert interne au Sony 21 pouces, avec trou 16:9 et angles doux. Ne pas superposer un deuxième châssis. Remplacer TV INFO par un interrupteur Masque sur le pupitre de ce seul cadre, sans modifier les premiers BVM. Sauvegarder cet état indépendamment, cadrer en contain, conserver guide/son/zapping et tester ON/OFF au clavier avec un signal Full HD. Fournir le PNG adapté, la démo capturée et le portail complet après vérification des empreintes GitHub Pages.

## Masque noir PVM bois et Trinitron — demande suivante du 5 décembre

Le cadre cible est `pvmwood`, photo claire sur table en bois. Génération réelle d’un insert noir mat à biseau doux, puis remappage du matériau vers une toile RGBA 1920×1080 et une fenêtre 16:9 [507,180.375,900,506.25]. Le maître et la provenance sont archivés ; la photo et tous les assets antérieurs sont conservés octet pour octet.

La capacité masque est séparée de la capacité six molettes : PVM bois garde quatre potentiomètres et ajoute seulement `bezelMask` aux huit réglages persistés ; broadcast21 conserve ses onze réglages et son ancien masque. Le bouton TV INFO devient MASQUE uniquement sur ces deux pupitres. Clipping, contain, guide et restauration restent cohérents ; ON/OFF ne modifie pas le média ou le son.

Profil Trinitron à 25 % / 2 px et aperture RGB. Une migration versionnée ciblée sur le seul PVM bois l’applique une fois, même lorsqu’il était déjà actif ; elle conserve le format et n’écrase pas les prochains ajustements manuels. Les autres préférences ne sont pas migrées.

Validation locale terminée : **365 tests réussis, 0 échec** ; Chromium Full HD avec audio, 20 dispositions sans insert et 20 avec, quatre molettes clavier/glisser, ON/OFF télécommande, guide, persistance, couleurs/CH±, ancienne option Sony 21 pouces et premier BVM. Le contrôle Sony 21 pouces à six molettes a été rejoué avec succès (40 dispositions). Les deux contrôles enregistrent zéro reset média durant les effets, zéro erreur JavaScript et zéro 404. Publication sans force et livraison ZIP complète liées au reçu GitHub Pages vérifié ; aucun essai sur TV physique ni garantie 60 FPS.

## Sony BVM — rack fourni — 6 décembre

Ajout du JPEG utilisateur comme vingt-troisième choix `sonyrack`, sans remplacer les anciens. Copie source identique et PNG RGBA 1376×768 : seuls les alpha de l’écran, de l’extérieur et de huit évents changent, tous les RGB sont conservés. Le modèle exact n’est pas certifié. Le contour natif de 35 points est projeté sur la vidéo et les effets en contain, en 16:9 initial ou 4:3, avec underscan.

Les 16 touches, quatre molettes Phase/Chroma/Luminosité/Contraste et l’afficheur ouvrant Image/B sont actifs. Le rack conserve TV INFO locale, huit préférences indépendantes et aucune option de masque supplémentaire ; Aperture/Volume restent propres au Sony 21 pouces. Profil Trinitron 25 % / 2 px / aperture RGB, tally virtuel TV/radio/attente, sans WebGL ou boucle de rendu. Les 50 assets antérieurs, les deux masques et le premier BVM sont préservés.

Validation locale terminée : **372 tests réussis, 0 échec**, contrôle Chromium du rack avec 20 dispositions, 17 zones de touches/afficheur réellement cliquées, quatre molettes clavier/glisser, sources locales silencieuses, son, guide, persistance, zapping et zéro reset média/erreur/404. Les contrôles des anciens masques PVM bois et Sony 21 pouces ont été rejoués, 40 dispositions chacun. Les captures montrent le profil Trinitron actif sur un signal synthétique Full HD H.264/AAC. Publier sans force puis comparer les empreintes GitHub Pages normales/versionnées ; régénérer le ZIP complet lié au même commit. Aucun test VIDAA physique ni mesure 60 FPS n’est revendiqué.

## Demande prioritaire du 8 décembre 2026 — deux écrans et RetroArch

L’utilisateur précise : « Garder les deux : BVM RGB rack salon et Sony Broadcast 21″ HR Trinitron ; supprimer les autres ». Cela remplace les contraintes antérieures « conserver / ajouter sans remplacer ». Le catalogue réduit contient ces deux modèles et OFF natif ; les anciennes préférences sont migrées et les setters des modèles retirés sont refusés. Les assets originaux restent archivés, hors catalogue.

Les marques SONY, HR Trinitron et Multiformat du salon sont nettes, vectorielles et documentées ; la géométrie 687×491, l’ouverture, les molettes, les RGB et les décors restaurés par CodeRabbit restent inchangés. Le wrapper mkt-retro.js/css ouvre les vrais binaires RetroArch/Nestopia et RetroArch/mGBA dans une iframe webretro locale, chargée à la demande et détruite au retour. Le bouton RetroArch est intégré à chacun des deux pupitres et remplace l’ancien BVM dans les sept commandes du lecteur.

Le jeu copie la fenêtre/clipping CRT, suspend la chaîne sans changer URL/file, bloque les raccourcis IPTV et restaure les états au retour. Import USB uniquement par le vrai sélecteur du navigateur, sauvegardes IndexedDB/export : aucune garantie USB VIDAA ni installation native. Tests locaux du core avec une ROM NES CC0 originale reconstructible, import input file, initialisation mGBA, géométrie des deux cadres et retour lecteur. Les notices et sources/licences distinguent effets CRT CSS/SVG et émulation Wasm/WebGL à 256 Mio initiaux.
