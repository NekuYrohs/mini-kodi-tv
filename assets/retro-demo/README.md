# Mire NES Mini Kodi TV

`mkt-mire.nes` est un programme NES NROM-128 original créé pour vérifier le rendu du véritable moteur RetroArch/Nestopia. Il affiche un motif coloré animé ; le bouton A (H avec le clavier webretro par défaut) accélère le changement de couleur. Ce n’est pas un jeu commercial.

La ROM et son assembleur minimal `build_demo.py` sont mis à disposition sous **CC0 1.0 Universal** : https://creativecommons.org/publicdomain/zero/1.0/ . Dans la mesure permise par la loi, leurs auteurs renoncent aux droits d’auteur sur ces deux fichiers. Aucune marque, ROM commerciale ou bibliothèque tierce n’y est incorporée.

Reconstruction : `python3 assets/retro-demo/build_demo.py` depuis la racine du dépôt. Le fichier iNES obtenu contient 16 Kio de programme et 8 Kio de motifs.

Le bouton « Tester la mire NES libre » du portail charge cette ROM depuis GitHub Pages, après un geste utilisateur. Le même fichier peut servir à vérifier l’import local et, séparément, l’accès à une clé USB par le navigateur réel de la TV. Un test Chromium ne garantit pas la compatibilité VIDAA.
