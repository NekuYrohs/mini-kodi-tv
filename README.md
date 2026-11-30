# Mini Kodi TV

Interface de télévision en HTML, CSS et JavaScript, conçue pour une navigation au clavier ou à la télécommande. Le fichier `index.html` est celui fourni par le propriétaire du dépôt, sans modification.

## Utilisation

Ouvrir `index.html` dans un navigateur. Pour les fonctions réseau, utiliser de préférence un serveur HTTP local ou un hébergement HTTPS. Aucun outil de compilation ni installation de dépendances n’est nécessaire.

L’interface propose un accueil, une grille de chaînes, un guide des programmes, des réglages, des favoris et un lecteur vidéo. Les réglages et préférences sont conservés dans le stockage local du navigateur.

## Ressources externes et limites

Le fichier intègre des playlists M3U et des références à des flux vidéo et logos tiers. Il charge également des polices Google Fonts, des bibliothèques de lecture HLS/DASH depuis des CDN et des guides XMLTV en ligne. Une connexion Internet est nécessaire pour ces ressources ; le dépôt n’héberge pas les vidéos.

La lecture dépend de la disponibilité des flux, des codecs du navigateur, des restrictions géographiques, des protections DRM et des autorisations CORS. Un hébergement statique ne fournit aucun proxy réseau. La disponibilité des chaînes n’a pas été vérifiée lors de l’importation.

Utiliser uniquement les sources pour lesquelles vous disposez des autorisations nécessaires. Les marques, logos et contenus tiers restent soumis aux droits de leurs titulaires.

## Sécurité

Ne jamais placer de token GitHub, de mot de passe ni d’URL privée contenant des identifiants dans ce fichier ou dans un commit.
