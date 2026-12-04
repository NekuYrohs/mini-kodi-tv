# Moniteur BVM, qualité et numéros directs

- [x] Application toujours monofichier, mêmes quatre playlists et un seul élément vidéo ; aucun outil de compilation ni migration.
- [x] Cadre fixe à centre non bloquant, panneau Sony avec format, scanlines, underscan, H/V Delay simulé, Blue Only, Mono et Power ; quatre potentiomètres au glisser, curseur et clavier.
- [x] Filtres appliqués à la vraie vidéo, sans filtrer le guide ; Power et mires locales restaurent le son précédent et ne reconnectent pas le flux. Mire SMPTE et TV Info explicitement fictive disponibles.
- [x] Scanlines et légère grille CRT, mode Auto SD / Toujours ON / Toujours OFF, opacité et pas sauvegardés. Aucun effet automatique en qualité inconnue.
- [x] Qualité SD/HD/FHD/UHD/? à partir des dimensions actives, puis des métadonnées ou tags explicites ; callbacks invalidés au changement de flux et mesures réinitialisées.
- [x] Chiffres 0–9, Digit/Numpad et codes clavier, composition 750 ms et validation OK ; numéros source dont 4001, doublons déterministes, inconnu et chaîne courante sans reconnexion. Tampon annulé aux changements de contexte.
- [x] Boutons permanents Guide/Favori/Rappel/BVM/Image/Retour ; G/R/B au clavier ; mode historique 0/1/2 optionnel et non imposé. Jaune/Bleu/Vert et CH± préservés, y compris couleurs/CH depuis un potentiomètre.
- [x] Guide : aperçu avec effets, BVM/scanlines rapides, numéros télécommande et badges hors du texte tronqué ; aucun redémarrage de flux lors d’un réglage ou d’un changement de profil.
- [x] Tests automatisés historiques et nouveaux cas BVM/numérique/qualité, revue ciblée en lecture seule, contrôle Chromium des grands écrans et replis compacts. Le rendu VIDAA physique et les flux tiers restent à vérifier sur la TV.
- [x] Publication en avance rapide et HTML servi confirmé par SHA256, adresses normale et versionnée concordantes ; fichiers de livraison actualisés. Les 169 tests passent.

L’aperçu autonome d’origine est conservé séparément dans `sony-bvm-overlay.html`. Les améliorations du guide chronologique, du classement et des quatre profils d’écran restent en place.
