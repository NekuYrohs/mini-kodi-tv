# Guide pendant la lecture

- [x] La touche 1 ouvre et ferme un guide semi-transparent au-dessus de la vidéo sans arrêter le flux ni quitter le plein écran. Vert ou Retour ferme d’abord le guide ; hors guide, Vert ou Retour conserve la fermeture du lecteur.
- [x] Le guide présente toutes les chaînes disponibles, les favoris et les catégories, sans la limite de 60 du guide existant. Le programme en cours et le suivant apparaissent lorsque les données XMLTV existent. Les filtres, le lancement, les favoris, le classement et le défilement sont utilisables au clic du curseur.
- [x] Le classement personnalisé est sauvegardé dans ce navigateur et séparé par playlist, avec une identité de chaîne indépendante de son ID de parsing. Les boutons Monter et Descendre déplacent une chaîne parmi ses voisines du filtre actif ; l’ordre source peut être restauré. L’Accueil et le guide existant réutilisent cet ordre.
- [x] Un clic sur une chaîne du guide la lance et ferme le panneau ; la file de zapping prend la liste filtrée dans son ordre affiché. Ouvrir, fermer, filtrer ou classer le panneau ne modifie pas la file en cours. Les raccourcis de lecture ne s’exécutent pas derrière le guide ; les flèches et OK naviguent dans le panneau.
- [x] La revue en lecture seule et les 75 tests automatisés confirment ces comportements sans modifier les playlists intégrées. Les régressions du retour à l’ancien Guide et du focus après retrait d’un favori sont couvertes. La télécommande physique et les flux tiers restent à vérifier sur la TV.

La publication utilise un push Git sans réécriture de l’historique. Après le push, le fichier servi par GitHub Pages est comparé au fichier local par SHA256 ; le reçu est conservé avec la copie HTML de livraison, hors du dépôt.
