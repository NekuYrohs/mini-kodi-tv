# Évolution du guide Mini Kodi TV

Conserver le fichier HTML unique et son hébergement GitHub Pages, les playlists intégrées et le même élément vidéo. Aucune migration, dépendance de compilation ou intégration au lecteur propriétaire Fluger.

## Présentation retenue

S’inspirer de la grille chronologique de Fluger et d’une interface de salon dans l’esprit Apple TV : fond anthracite, cartes translucides arrondies, typographie système lisible, peu de couleurs et focus clair. Aucun logo Apple ni imitation d’une application native. La vidéo reste en lecture dans une zone d’aperçu à gauche lorsque le guide est ouvert, avec les informations de programme à droite. La grille occupe la partie inférieure, avec les chaînes fixes à gauche et les horaires horizontalement.

## Fonctionnement

Ajouter les profils d’écran Ordinateur, Tablette, Téléphone et Smart TV, accessibles depuis l’interface et le guide. Le profil Smart TV agrandit les commandes et privilégie la lisibilité à distance. Le choix est sauvegardé localement ; il ne change pas de navigateur, ne convertit pas les flux et ne crée pas d’application tvOS.

Le guide sur 1 contient toutes les chaînes du filtre actif, les favoris, les catégories et une recherche. Une fenêtre de six heures affiche uniquement les programmes XMLTV existants. Cliquer un programme montre ses détails ; Regarder en direct ou le nom d’une chaîne lance le flux actuel et ferme le guide, sans prétendre lire un programme futur. Des boutons cliquables permettent le défilement vertical et horizontal ainsi que le retour à Maintenant.

Conserver les favoris, le classement sauvegardé, les files filtrées, les raccourcis 0/2 et les couleurs hors guide. Vert ferme toujours le guide avant le lecteur. Ne pas remplacer l’élément vidéo : seul son rectangle d’affichage est adapté au guide, puis rétabli à sa fermeture. Les rafraîchissements préservent le focus et le défilement.

## Fichiers

`index.html` porte l’interface et l’application ; `tests/navigation.test.cjs` contient les contrôles sans flux réseau ; `README.md` décrit les commandes et limites ; `TODO.md` suit les comportements attendus. Le dépôt existant reste la source de publication.
