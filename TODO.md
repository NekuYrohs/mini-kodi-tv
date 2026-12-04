# Packs Broadcast & Régie et commandes temporaires

- [x] Premier cadre BVM, panneau, potentiomètres, mires et réglages `mkt.bvm` conservés ; choix BVM original par défaut, sans remplacement.
- [x] Cinq packs ajoutés : BVM-D32E1WE, BVM-D24E1WE, Régie Trimaster/JVC, Megaview et Clean ; OFF (Natif) retire les deux systèmes.
- [x] Modules ES5 `crt-packs.js`, styles isolés `crt-packs.css` et quatre PNG originaux 64×64, soit 6 333 octets, dans `assets/crt-overlays/`.
- [x] Modes 16:9 à bordures fines et 4:3 centré avec châssis dans les marges ; vidéo non déformée ; Clean sans cadre.
- [x] Scanlines fines 2 ou 3 px, intensité initiale 22 %, grille Trinitron/Shadow Mask/OFF et profil couleur optionnel ; aucune boucle de rendu, aucun WebGL.
- [x] Menu Packs écran accessible depuis Accueil, Réglages, lecteur et guide : P, flèches, OK, Vert/Retour, focus visible, navigation au curseur et Tab confiné.
- [x] Persistance `mkt.crtPacks` ; réglages des nouveaux packs indépendants de l’Auto SD original ; entrées Régie explicitement visuelles.
- [x] Même vidéo, mêmes quatre playlists, pas de reconnexion lors des changements ; guide et horloge non filtrés ; restauration de la géométrie et des filtres sans cumul.
- [x] 226 tests automatisés réussis, dont les 169 historiques inchangés, et tests d’intégration des deux systèmes ; contrôle Chromium avec signal synthétique et résolutions TV/compactes.

La livraison doit comprendre un ZIP complet avec les modules, les textures et un guide. La publication sur `main` se fait sans force ; avant de l’annoncer, vérifier les empreintes HTML, CSS, JS et quatre PNG sur GitHub Pages, aux adresses normale et versionnée.

La barre des sept commandes se révèle aux flèches, à Tab et au mouvement du curseur, puis se masque après 4,5 secondes sans activité. Le focus d’un bouton est protégé ; les menus et la lecture restent indépendants.

## Historique conservé

Les 169 tests de la version BVM précédente ont été validés lors de sa publication `fdebbdd`. Le lecteur conserve les quatre playlists intégrées et un seul élément vidéo, sans outil de compilation ni migration. L’application complète n’est désormais plus limitée au HTML seul : les nouveaux packs nécessitent les deux modules et leurs assets.

Le premier BVM conserve format, scanlines Auto SD/ON/OFF, underscan, H/V Delay simulé, Blue Only, Mono, Power, Phase, Chroma, Brightness et Contrast. Les effets portent sur la vraie vidéo sans filtrer le guide ; les mires locales et Power restaurent le son sans reconnecter le flux. La qualité SD/HD/FHD/UHD/? utilise les dimensions actives puis les métadonnées explicites.

La composition numérique 0–9 sur 750 ms, les numéros source et les callbacks invalidés restent en place. Guide/Favori/Rappel/BVM/Image/Retour, G/R/B, le mode historique 0/1/2 optionnel, Jaune/Bleu/Vert et CH± sont préservés. Le guide chronologique, son classement, ses badges et ses profils d’écran restent disponibles.

L’aperçu autonome fourni est conservé séparément dans `sony-bvm-overlay.html`. Les tests Chromium emploient un signal synthétique : ils ne prouvent pas la disponibilité de tous les flux tiers. Une TV VIDAA physique n’a pas été testée ; 60 FPS reste un objectif, pas une mesure garantie.
