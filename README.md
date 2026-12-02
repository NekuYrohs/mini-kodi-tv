# Mini Kodi TV

Interface de télévision en HTML, CSS et JavaScript, conçue pour une navigation au clavier ou à la télécommande. Le fichier `index.html` conserve l’interface et les playlists d’origine ; sa navigation et son lecteur sont maintenus dans ce dépôt.

## Utilisation

Ouvrir `index.html` dans un navigateur. Pour les fonctions réseau, utiliser de préférence un serveur HTTP local ou un hébergement HTTPS. Aucun outil de compilation ni installation de dépendances n’est nécessaire.

L’interface propose un accueil, une grille de chaînes, un guide des programmes, des réglages, des favoris et un lecteur vidéo. Les réglages et préférences sont conservés dans le stockage local du navigateur.

Le site publié est accessible à l’adresse https://nekuyrohs.github.io/mini-kodi-tv/.

## Zapping et télécommande

Au lancement depuis l’Accueil, le lecteur mémorise les chaînes dans l’ordre du rendu : bandeau « Regarder », favoris, puis catégories. Une chaîne présente plusieurs fois n’est retenue qu’à sa première apparition. Les chaînes non rendues, notamment au-delà de la limite de 60 par catégorie, ne sont pas ajoutées à cette file. Le Guide utilise de la même manière l’ordre des chaînes rendues dans le filtre actif.

Pendant la lecture, **Flèche Bas** ou **Bleu** passe à la chaîne suivante et **Flèche Haut** ou **Jaune** à la précédente. La file et son ordre restent stables pendant la session, même si les favoris changent. Le zapping boucle par défaut aux extrémités ; le réglage « Zapping en boucle » permet de rester sur la chaîne courante à une borne au lieu de boucler. Une file d’une seule chaîne ne redémarre pas inutilement le flux.

Le bandeau affiche le numéro, le nom, la position dans la file et l’état de lecture. Il disparaît après 4,5 secondes ; un petit indicateur reste visible si le chargement continue. **OK** affiche ou masque les informations, et relance le flux en cas d’erreur. **0** ou **Droite** modifie les favoris. **Gauche ou Rouge**, appuyé deux fois, masque la chaîne et passe à la suivante dans la file restante.

Pendant la lecture, un appui sur **0** ajoute la chaîne aux favoris ; un nouvel appui la retire. Un message confirme l’action et les favoris sont enregistrés dans le stockage local du navigateur (`mkt.fav`). La chaîne, la file et le plein écran ne changent pas. Les répétitions automatiques signalées par `event.repeat` sont ignorées pour éviter de retirer immédiatement un favori en maintenant la touche. Le raccourci reconnaît `0`, `Digit0`, `Numpad0` et les codes 48/96 ; la touche `0` est aussi enregistrée si l’API Tizen est disponible. Il reste inactif hors lecture, dans un menu interactif ou un champ de saisie, et avec Ctrl, Alt ou Meta.

Une étoile distincte apparaît à côté du nom dans le bandeau : **étoile pleine dorée** pour une chaîne favorite, **étoile vide grise** sinon. Elle se met à jour immédiatement après un appui sur **0**, ainsi qu’à chaque changement de chaîne. Elle suit le masquage automatique du bandeau et possède un libellé d’accessibilité indiquant l’état du favori.

Pendant la lecture, **2** rappelle la dernière chaîne différente ouverte dans cette page. Les appuis suivants permettent de basculer entre les deux dernières chaînes : A → B → **2** → A → **2** → B. Rejouer la même chaîne ou relancer un flux ne remplace pas cet historique. Il est conservé après un simple retour à l’Accueil, mais remis à zéro au rechargement de la page ou au remplacement de la playlist. Une chaîne masquée ou devenue indisponible ne peut pas être rappelée. Si aucune chaîne précédente n’est disponible, un message l’indique sans relancer le flux courant.

Le rappel conserve le lecteur, le plein écran et l’ordre de la file active. Si la chaîne rappelée est encore disponible mais absente de cette file après un changement de contexte, elle est ajoutée à la fin, sans réordonner les autres chaînes. **2** reconnaît `2`, `Digit2`, `Numpad2` et les codes 50/98 ; la touche est enregistrée si l’API Tizen est disponible. Comme **0**, ce raccourci ignore les répétitions automatiques, les menus interactifs, les champs de saisie et les appuis avec Ctrl, Alt ou Meta.

**Vert** ou **Retour** ferme d’abord le guide transparent s’il est ouvert, sans arrêter la chaîne. Sinon, il ferme le lecteur et restaure l’interface précédente sans demander de sortie du plein écran. La touche verte est reconnue via `ColorF1Green`, `Green` ou le code 404 ; les touches couleur et de chaîne sont enregistrées si l’API Samsung Tizen est disponible. Les touches dédiées **CH+ / CH−** gardent leur convention suivante / précédente. Les flèches fonctionnent aussi avec les seuls codes clavier 38 et 40.

**Jaune** est reconnu via `ColorF2Yellow`, `Yellow` ou le code 405 ; **Bleu** via `ColorF3Blue`, `Blue` ou le code 406. Ils suivent la même file, les mêmes réglages de boucle et le même OSD que les flèches. Ils ne déclenchent pas de zapping hors lecture ou lorsqu’un menu interactif est ouvert.

Hors lecture, les flèches gardent la navigation des menus. Un menu interactif visible (`data-player-menu`, `role="dialog"` ou `role="menu"`) reçoit la navigation au lieu du zapping. L’OSD et la carte d’erreur ne sont pas considérés comme des menus : changer de chaîne reste possible lorsqu’un flux échoue.

Le même élément vidéo et le même conteneur sont conservés entre chaînes. Les callbacks HLS/DASH d’une ancienne session sont invalidés au changement ou à l’arrêt. Le comportement exact des boutons couleur et de la sortie native Échap reste dépendant du navigateur de la TV.

## Profils d’écran

Les boutons **Ordinateur**, **Tablette**, **Téléphone** et **Smart TV** sont disponibles au-dessus de l’Accueil et dans le guide ouvert pendant la lecture. Ils adaptent la largeur et la densité de l’interface ; le profil **Smart TV** agrandit les commandes et la typographie pour une lecture à distance. Le profil Téléphone utilise une présentation compacte. Lors du premier lancement, un petit écran choisit Téléphone ou Tablette, et un grand écran choisit Smart TV. Le choix explicite est enregistré dans le stockage local (`mkt.screen`) et repris aux visites suivantes.

Sur un écran bas en paysage, tous les profils passent en densité compacte afin de garder la grille accessible. Sur les écrans de 360 pixels de haut ou moins, le sélecteur de profils est masqué uniquement dans le guide : il reste accessible sur l’interface principale après fermeture du guide.

Changer de profil ne recharge pas la playlist, ne reconnecte pas la vidéo et ne quitte pas le plein écran. Il s’agit de profils d’affichage dans le navigateur : le mode Smart TV et l’esthétique inspirée d’Apple TV ne créent pas une application native tvOS et ne changent pas les codecs pris en charge par la TV.

## Guide chronologique et classement

Pendant la lecture, **1** ouvre ou ferme le guide TV à panneaux sombres et arrondis. Le même élément vidéo reste en lecture dans une zone d’aperçu à gauche ; les fiches du programme sont à droite et la grille horaire en dessous. La fermeture rend à la vidéo toute sa surface initiale. Le flux et le plein écran sont conservés. **Vert**, **Retour** et le bouton **Fermer** ferment le panneau sans arrêter la chaîne ; un nouvel appui sur Vert ou Retour, une fois le panneau fermé, quitte le lecteur. Les répétitions automatiques reconnues sont ignorées pour ces fermetures et pour la bascule **1**. La touche reconnaît `1`, `Digit1`, `Numpad1` et les codes 49/97 ; elle est enregistrée avec les touches **0** et **2** si Tizen est disponible. Le raccourci reste inactif hors lecture, dans un champ de saisie ou un autre menu, et avec Ctrl, Alt ou Meta.

**Toutes**, **Favoris** et la liste déroulante **Catégorie** filtrent les chaînes. Le champ de recherche filtre leur nom, catégorie ou numéro, sans distinction de majuscules. Ce panneau contient toutes les chaînes disponibles de la playlist, sauf celles déjà masquées, sans la limite de 60 de l’Accueil ou de l’ancienne grille Guide. Les chaînes restent fixées à gauche lors du défilement horizontal. La grille montre une fenêtre de six heures débutant environ une demi-heure avant l’heure actuelle ; les programmes sont placés et dimensionnés selon leurs horaires XMLTV. Le programme en cours est surligné et un repère vertical indique l’heure actuelle. Une chaîne sans données conserve une case « Programme non disponible » et reste accessible en direct. Aucun planning n’est déduit ou inventé à partir du seul flux vidéo.

Un clic sur une case programme affiche son titre, ses horaires et sa description disponible dans les fiches de droite. Cette consultation ne change pas la chaîne en lecture. Le bouton **Regarder en direct** lance la chaîne associée à la sélection, pas la vidéo d’un programme futur ou passé : aucun service de rattrapage n’est ajouté. Un clic sur le nom d’une chaîne la lance directement puis ferme le panneau. La nouvelle file de zapping est la liste filtrée, recherche comprise, dans l’ordre affiché. Si c’est déjà la chaîne en lecture, la file est actualisée sans reconnecter le flux. Un clic sur son étoile ajoute ou retire uniquement cette chaîne des favoris, même si une autre chaîne est en lecture.

Les boutons **Page précédente / Page suivante** font défiler les lignes de chaînes ; **Plus tôt / Plus tard** parcourent horizontalement les horaires de cette fenêtre et **Maintenant** revient au repère de l’heure actuelle. Toutes ces commandes sont cliquables pour les TV dont les flèches contrôlent le curseur. Le rafraîchissement conserve le conteneur de grille, ses défilements et le focus ; les cases horaires sont actualisées si de nouvelles données XMLTV arrivent. La fenêtre est recentrée lorsque l’heure actuelle en sort.

Ouvrir, fermer, filtrer, consulter un programme, classer le guide ou changer le profil d’écran ne change pas la file active : celle-ci n’est remplacée qu’en sélectionnant explicitement une chaîne à regarder. Les touches **0**, **2**, **Jaune**, **Bleu**, **CH+ / CH−** et le masquage ne s’exécutent pas derrière le panneau. Les flèches déplacent le focus dans ce guide si le navigateur les transmet ; **OK** active le bouton sélectionné. La liste des catégories et le champ de recherche gardent leur comportement natif de saisie. Le focus reste dans le guide pour Tab et Maj+Tab.

Clique **Classer**, puis **Monter** ou **Descendre** à côté d’une chaîne. Elle échange sa place avec la voisine dans le filtre actif, recherche comprise ; les autres chaînes conservent leur position relative. **Terminer le classement** masque ces commandes. Le premier nombre de chaque ligne est sa position dans le filtre ; le numéro fourni par la playlist n’est pas modifié. **Ordre d’origine** supprime seulement le classement de la playlist actuelle, sans retirer les favoris.

L’ordre personnalisé (`mkt.order`) est sauvegardé automatiquement dans le stockage local de ce navigateur, séparément pour chaque adresse de playlist et pour la démo. Il utilise l’identifiant TVG explicite ou le nom de la chaîne, ainsi que l’adresse du flux, jamais le seul ID automatique `c1`, `c2`, etc. Un remplacement ou un réordonnancement de la même playlist ne réattribue donc pas une position à une autre chaîne parce que son numéro de parsing a changé. Les nouvelles chaînes non classées sont ajoutées après les chaînes reconnues. Un changement d’adresse de playlist, de nom sans identifiant TVG ou d’adresse de flux peut rendre une ancienne préférence inapplicable. Le classement est aussi repris dans les rangées de l’Accueil et l’ancien Guide ; la file capturée depuis l’Accueil garde sa logique bandeau, favoris, catégories. Ces préférences ne se synchronisent pas entre navigateurs et disparaissent si leur stockage local est effacé.

## Vérifications de développement

Exécuter `node --test tests/navigation.test.cjs` avec une version récente de Node.js. Les tests utilisent un DOM et des lecteurs simulés, sans dépendance npm ni accès aux flux tiers. Ils vérifient la navigation, l’OSD, le retour, le plein écran simulé, la grille horaire, les profils d’écran, le classement et l’isolation des callbacks asynchrones. Ils ne garantissent pas la disponibilité des chaînes ni le rendu ou le comportement physique d’une télécommande donnée.

## Ressources externes et limites

Le fichier intègre des playlists M3U et des références à des flux vidéo et logos tiers. Il charge également des polices Google Fonts, des bibliothèques de lecture HLS/DASH depuis des CDN et des guides XMLTV en ligne. Une connexion Internet est nécessaire pour ces ressources ; le dépôt n’héberge pas les vidéos.

La lecture dépend de la disponibilité des flux, des codecs du navigateur, des restrictions géographiques, des protections DRM et des autorisations CORS. Un hébergement statique ne fournit aucun proxy réseau. La disponibilité des chaînes n’a pas été vérifiée lors de l’importation.

Utiliser uniquement les sources pour lesquelles vous disposez des autorisations nécessaires. Les marques, logos et contenus tiers restent soumis aux droits de leurs titulaires.

## Sécurité

Ne jamais placer de token GitHub, de mot de passe ni d’URL privée contenant des identifiants dans ce fichier ou dans un commit.
