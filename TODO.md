# Packs Broadcast, Sony classiques et contrôles temporaires

- [x] Premier BVM, panneau, quatre potentiomètres, mires et réglages `mkt.bvm` conservés ; BVM original reste le choix initial.
- [x] Cinq packs fins conservés : BVM-D32E1WE, BVM-D24E1WE, Régie, Megaview et Clean ; leurs rectangles 16:9/4:3 restent identiques.
- [x] Trois Sony détaillés ajoutés : BVM-20F1E, PVM-20L5 et KV-29, avec poignées/ventilation, commandes studio ou enceintes selon le modèle ; dix choix avec original et OFF.
- [x] Nouveaux Sony en 4:3 initial, 16:9 disponible ; marges réservées au châssis/panneau, vidéo proportionnée et non rognée.
- [x] BVM-20 : 25 % / 2 px ; PVM : 30 % / 3 px et grille Trinitron ; KV-29 : 25 % / 3 px, courbure visuelle sans warp vidéo.
- [x] Phase, Chroma et Brightness PVM réglables au glisser, curseur ou pas de 5 ; RESET et stockage `mkt.crtStudio` indépendants du premier BVM. Profil couleur OFF suspend les valeurs sans les effacer.
- [x] Bandeau BKM original CSS/SVG sous le BVM-20, variantes d’inspiration 10R/15R et OFF, molette-menu, boutons CRT et entrée explicitement simulée ; stockage `mkt.bkmPanel`.
- [x] Voyants TV/radio/attente reliés à lecture, métadonnées radio explicites et états chargement/buffering/erreur ; aucune chaîne musicale classée radio par défaut. Attributs radio M3U reconnus sans changer les objets de chaînes normales.
- [x] Trois PNG PVM20 4K Duimon récupérés intacts hors dépôt, licences/provenance conservées ; aucun BKM identifié ni recadrage redistribuable trouvé dans les sources ciblées. Aucun PNG recadré ou shader tiers intégré au portail.
- [x] CSS isolé, JavaScript ES5 et quatre textures originales 64×64 totalisant 6 333 octets. Aucun WebGL, canvas animé ou boucle de rendu.
- [x] Menu à P/flèches/OK/Vert/Retour, focus visible, Tab confiné ; curseurs PVM natifs, zapping couleur/CH± conservé. Calques décoratifs traversables au pointeur.
- [x] Sept boutons temporaires conservés : visibles au curseur/flèches/Tab, masqués après 4,5 secondes, focus protégé. Guide, numéros, favoris, rappel et plein écran restent indépendants.
- [x] Guide : même vidéo dans l’aperçu, effets adaptés, châssis et panneaux masqués ; textes et horloge non filtrés. Changements d’apparence sans reconnexion ni cumul de filtres ; OFF et retour original restaurent les styles.
- [x] **365 tests automatisés réussis, 0 échec**, dont les 169 historiques, avec contrats anciens et nouveaux.
- [x] Contrôles Chromium consignés dans `controle-bvm20-interactif-chromium.json` dans le ZIP de livraison : 110 dispositions (11 photos × 2 formats × 5 tailles d’écran), 8 touches + POWER + 4 potentiomètres réellement actionnés au clavier/glisser, pupitre Image/B, mires locales silencieuses, mute antérieur respecté, réglages indépendants par cadre, zapping Jaune/Bleu/CH± depuis les ranges, premier BVM et état OFF restaurés, et **0 réinitialisation média** lors des changements d’apparence.

La publication sur `main` se fait sans force. **Publication vérifiée** : les contrôles comparent les empreintes HTML/CSS/JS et assets sur GitHub Pages, aux adresses normales et versionnées. La livraison comprend un ZIP complet, un guide et les rapports des nouveaux contrôles ; les PNG Duimon intacts et leurs licences restent dans une archive de références distincte.

L’application contient quatre playlists intégrées et un seul élément vidéo, sans build ni migration. `sony-bvm-overlay.html` conserve l’aperçu autonome initial de l’utilisateur. Les tests Chromium ne garantissent ni la disponibilité des flux tiers ni le comportement d’une télécommande VIDAA physique. Les TVL ne sont pas mesurées, le KV-29 n’applique pas de déformation géométrique et 60 FPS reste un objectif non garanti.

## BVM-1310 fourni par l’utilisateur

- [x] À cette première livraison, deux choix supplémentaires Standard/Slimframe utilisaient les PNG originaux 1920×1080, identiques octet pour octet ; le catalogue comptait alors douze choix. (Historique : le catalogue actuel en compte 22.)
- [x] Toile du cadre conservée en 16:9 ; vidéo proportionnée dans l’ouverture transparente, 4:3 initial ou 16:9, sans rognage forcé. Chargement du PNG à la demande, calque décoratif traversable.
- [x] Preset `.slangp`, `.cfg` et archive ZIP originale complets conservés avec crédit Loony555 et notice ; shader RetroArch non exécuté sur VIDAA, pas de fausse conversion CP/shadowMask.
- [x] Première intégration : les boutons photographiés étaient décoratifs. État actuel : hotspots et potentiomètres sont actifs et reliés aux effets du portail, avec pupitre complet Image · B ; pixels PNG intacts et voyants imprimés figés.

Les contrôles de publication doivent également comparer les nouveaux PNG et fichiers fournis, pas uniquement le HTML, les modules et les quatre textures originales.

## BVM généré et nouveaux fichiers fournis

- [x] Conservation des douze choix précédents ; ajout séparé d’un BVM-20F1E photoréaliste généré, du masque fourni et de sept cadres photo uniques : 21 choix au total.
- [x] Photographies PVM correctement nommées, originaux conservés, doublon NES dédupliqué au catalogue.
- [x] Validation locale des ouvertures alpha, hotspots et réglages indépendants par cadre dans les contrôles automatisés et Chromium.
- [x] Validation locale de POWER/son, mires, potentiomètres, pupitre, zapping et restauration sans reconnexion ; les mires de démonstration sont silencieuses et respectent le mute antérieur.
- [ ] Essai sur TV physique et contrôle avec flux réels (non réalisés) ; 60 FPS non mesuré.
- [x] Modules et nouveaux assets publiés sur GitHub Pages et vérifiés par leurs empreintes aux URL normales/versionnées ; ZIP complet régénéré avec guide, reçu et rapports.

## Moniteur Sony Broadcast 21 pouces fourni — 5 décembre

- [x] PNG utilisateur ajouté sans remplacer les 21 anciens choix ; source intacte et dérivé alpha à écran courbe.
- [x] 28 zones photographiées alignées ; six molettes et pupitre, Aperture et Volume actifs seulement pour ce pack. Le volume reste choisi après fermeture du seul pupitre.
- [x] Test Chromium Full HD réussi : 22 zones de boutons, six molettes, vingt dispositions (deux formats, cinq tailles, underscan ON/OFF), guide, couleurs, restauration et zéro reset média.
- [x] Publication GitHub Pages vérifiée par 98 réponses conformes ; ZIP complet actualisé avec mockup Full HD, source intacte, overlay transparent et rapport Chromium.

## Masque BVM adapté au Sony 21 pouces — 5 décembre

- [x] Source BVM20MASKF et cadre source conservés ; masque 16:9 local transparent adapté dans le verre seulement.
- [x] Bouton Masque ON/OFF à la place de TV INFO dans le seul pupitre broadcast21, deux hotspots photo raccordés, état indépendant et RESET OFF.
- [x] Vidéo proportionnée, contour d’ouverture projeté, son/source/POWER inchangés ; guide, autres cadres et six molettes préservés.
- [x] Tests automatisés du masque et de non-régression exécutés ; captures et rapport Chromium joints à la livraison.

La clôture de livraison utilise le reçu de publication et le manifeste du ZIP, qui identifient le commit contrôlé.

## Masque noir généré pour le PVM bois — 5 décembre

- [x] Cible `pvmwood` identifiée ; photo claire sur bois, pupitre, anciens cadres et 46 assets antérieurs conservés octet pour octet.
- [x] Insert noir mat réellement généré par IA, optimisé en PNG RGBA 1920×1080 ; maître et provenance conservés séparément.
- [x] Trou 16:9 exact, angles doux, clipping et effets alignés ; OFF restitue la géométrie antérieure, 4:3 et underscan préservés.
- [x] Bouton MASQUE ON/OFF remplaçant TV INFO sur ce seul PVM ; quatre molettes conservées et neuf réglages persistés indépendamment du Sony 21 pouces.
- [x] Profil Trinitron 25 % / 2 px / aperture RGB, nommé dans Packs ; migration unique ciblée, réglages manuels ultérieurs et autres préférences conservés.
- [x] 365 tests automatisés réussis, 0 échec ; Chromium PVM 40 dispositions, audio, guide, persistance, télécommande et zéro reset média/erreur/404.
- [x] Contrôle Sony 21 pouces à six molettes et ancien masque rejoué avec succès, 40 dispositions et zéro reset média/erreur/404.

La publication et l’archive complètes sont contrôlées par le reçu et le manifeste liés au commit final. Les essais TV physique et 60 FPS restent non réalisés.
