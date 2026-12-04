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
