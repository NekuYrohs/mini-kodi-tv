# Assets de référence — dernière livraison Manus

Cette branche réimporte dans leurs chemins `assets/` d’origine les **55 fichiers** du ZIP `mini-kodi-tv-packs-broadcast.zip`, livraison du commit [`0823d8e`](https://github.com/NekuYrohs/mini-kodi-tv/tree/0823d8e58804d82e61d91e0718623b3b36ea7089). L’archive a été décompressée et les tailles et empreintes des fichiers ont été comparées à son manifeste. `manifest.json` contient leur inventaire SHA-256 et l’empreinte du ZIP.

La branche part du `main` récent au commit `127ae11`. **54 fichiers étaient déjà identiques ; seule la notice `sony-rack-user/README.md` est restaurée.** Il n’y a donc pas de réparation des PNG à inventer : les problèmes d’affichage signalés par l’utilisateur restent à diagnostiquer dans l’intégration HTML/CSS/JS.

## Préserver les nouveaux overlays CodeRabbit

Aucun fichier existant supplémentaire n’est supprimé, et aucun code du lecteur n’est remplacé par une ancienne version. Les quatre nouveaux assets ci-dessous restent identiques au `main` de départ :

- `assets/crt-overlays/bvm-rgb-salon/reference-salon.jpg`
- `assets/crt-overlays/bvm-rgb-salon/salon-photo-v2.jpg`
- `assets/crt-overlays/sony-rack-user/monitor-rgb-controls.svg`
- `assets/crt-overlays/sony-rack-user/monitor-rgb-dual-bkm.svg`

La note CodeRabbit de la notice remplacée est conservée ici : le pack distinct **Sony BVM RGB rack** utilise `monitor-rgb-controls.svg`, adapté du HTML fourni, et un bandeau RGB commandé séparément. Le pack `sonyrack` historique continue d’utiliser `rack.png`. Ne pas les fusionner ni remplacer l’un par l’autre.

## Repères pour le travail CodeRabbit suivant

Objectif utilisateur : **garder les nouveaux overlays CodeRabbit et remettre en état les anciens overlays Manus**, sans remplacer globalement les modules récents par les versions anciennes. Cette PR prépare les assets et leur référence ; elle ne prétend pas corriger les régressions du code.

Comparer l’intégration actuelle avec la dernière livraison fonctionnelle, notamment [index.html](https://github.com/NekuYrohs/mini-kodi-tv/blob/0823d8e58804d82e61d91e0718623b3b36ea7089/index.html), [crt-packs.js](https://github.com/NekuYrohs/mini-kodi-tv/blob/0823d8e58804d82e61d91e0718623b3b36ea7089/crt-packs.js), [crt-packs.css](https://github.com/NekuYrohs/mini-kodi-tv/blob/0823d8e58804d82e61d91e0718623b3b36ea7089/crt-packs.css), [crt-monitor.js](https://github.com/NekuYrohs/mini-kodi-tv/blob/0823d8e58804d82e61d91e0718623b3b36ea7089/crt-monitor.js) et [crt-monitor.css](https://github.com/NekuYrohs/mini-kodi-tv/blob/0823d8e58804d82e61d91e0718623b3b36ea7089/crt-monitor.css).

Préserver le premier BVM, les anciens identifiants de packs, la géométrie native des photos et ouvertures transparentes, le 4:3/16:9 sans étirement, les boutons et molettes, les deux masques optionnels, le profil Trinitron du PVM bois et du rack, les préférences séparées et le guide. Les changements d’apparence ne doivent pas reconnecter la vidéo ou altérer la navigation et le son. Garder aussi les nouveaux choix RGB/rack/salon.

Les **372 tests** et contrôles Chromium annoncés dans les notices de l’archive concernent la livraison `0823d8e`, pas une validation automatique du `main` modifié depuis. Exécuter les tests actuels et vérifier visuellement les anciens et nouveaux cadres avant de conclure à une réparation. Cette branche n’est pas fusionnée automatiquement et ne déploie pas GitHub Pages.

## Vérification de cette branche

Après réimport, `node --test tests/*.test.cjs` réussit : **381 tests, 381 réussites, 0 échec**. Les 55 fichiers du ZIP correspondent à leurs empreintes ; les quatre assets supplémentaires CodeRabbit et tous les fichiers runtime sont inchangés par rapport au `main` de départ. Aucune nouvelle inspection visuelle des régressions signalées n’est revendiquée dans cette PR d’assets.
