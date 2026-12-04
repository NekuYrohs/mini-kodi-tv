# Intégration du moniteur BVM

Conserver l’application HTML monofichier, GitHub Pages, les quatre playlists et un seul élément vidéo. Utiliser le code Sony fourni comme référence visuelle, avec des styles isolés de l’interface générale.

## Lecteur et guide

Ajouter un cadre fixe non bloquant et un panneau droit dont seuls les contrôles captent le pointeur. Adapter le rectangle du lecteur sans recréer la vidéo. Le guide conserve son aperçu et ses commandes ; le panneau latéral y est remplacé par des réglages rapides BVM et scanlines. Les effets suivent le rectangle vidéo, sans filtrer les textes du guide.

Conserver les boutons de format, scanlines, underscan, H/V Delay simulé, Blue Only, Mono et Power, ainsi que quatre potentiomètres accessibles au pointeur et au clavier. Power et les mires sont des modes d’affichage locaux, pas une commande de la TV. Restaurer le son et les styles lors du retour au direct ou de la désactivation.

## Qualité et commandes

La qualité vient en priorité des dimensions vidéo de la session active, puis des métadonnées explicites ou des tags du nom. Afficher « ? » si elle est inconnue. Les scanlines sont automatiques en SD, avec forçage ON/OFF, opacité et pas sauvegardés. Ne pas attribuer à la nouvelle chaîne les dimensions de l’ancienne.

Activer par défaut la composition numérique 0–9 avec un délai de 750 ms, y compris les numéros à quatre chiffres des playlists intégrées. Le numéro source reste indépendant du classement. Les raccourcis numériques historiques restent disponibles via une option, mais Guide/Favori/Rappel ont toujours des boutons visibles et des raccourcis non numériques.

## Validation et publication

Étendre les tests Node du vrai script et les mocks DOM, préserver les tests historiques dans le mode ancien explicite et ajouter les cas BVM/numérique/qualité. Effectuer un contrôle de rendu Chromium si disponible, sans prétendre tester une TV VIDAA physique. Publier en avance rapide et comparer l’empreinte SHA256 du HTML servi avant d’annoncer la mise en ligne.
