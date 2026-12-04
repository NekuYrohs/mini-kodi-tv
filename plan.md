# Ajout des packs Broadcast & Régie 55 pouces

Le premier cadre BVM reste disponible, avec tous ses boutons et réglages ; il demeure le choix initial lorsque l’utilisateur n’a pas choisi de pack. Ajouter cinq nouvelles variantes et OFF (Natif), sans empiler deux filtres ni retirer l’ancienne implémentation.

Les nouvelles variantes partagent un contrôleur ES5 dans `crt-packs.js`, des styles isolés dans `crt-packs.css` et quatre petites textures PNG originales dans `assets/crt-overlays/`. L’inspiration Duimon/Cosmo0 porte sur la présentation des bezels, pas sur la reprise de leurs illustrations ou de shaders. Pas de WebGL.

Deux géométries : 16:9 avec côtés fins de 25 à 40 pixels CSS maximum (adaptés aux petits écrans), et 4:3 centré avec châssis dans les marges. Le pack Clean ne possède aucun cadre. Les effets sont des simulations CSS/SVG, sans prétendre reproduire une calibration matérielle ni garantir 60 FPS sur VIDAA.

Le sélecteur doit être accessible depuis Réglages, le lecteur et le guide. Navigation complète aux flèches et OK dans un dialogue dédié, boutons pour l’intensité, le pas, la grille et le cadrage ; persistance locale du choix. Les touches numériques/couleur n’agissent pas derrière ce dialogue. Le même élément vidéo et les files de zapping sont conservés.

Valider les tests historiques et les nouveaux cas, contrôler les rectangles 1080p/4K et les profils compacts dans Chromium, puis publier en avance rapide. Vérifier par empreintes le HTML, les deux modules et les assets servis sur GitHub Pages. L’application complète devient un petit dossier statique ; livrer un ZIP avec les fichiers liés, plutôt qu’un HTML isolé incomplet.
