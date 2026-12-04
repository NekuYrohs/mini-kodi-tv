# Sony BVM-1310 fourni par l’utilisateur

Les deux PNG ci-dessous sont ceux de l’archive `Sony-BVM-1310_RetroArch_Overlay_Reloaded_v11.zip`, fournie par l’utilisateur le 4 décembre 2026. L’illustration de présentation crédite **Loony555**. Les fichiers PNG et l’archive originale sont copiés sans retouche ni réencodage ; aucun châssis CSS de remplacement n’est utilisé pour ces deux choix.

[Standard](Sony-BVM-1310_Overlay_Standard.png) et [Slimframe](Sony-BVM-1310_Overlay_Slimframe.png) sont des images RGBA 1920×1080 avec une ouverture transparente. Leur toile entière est conservée en 16:9, y compris en petit écran. La vidéo est ajustée en 4:3 ou 16:9 dans l’ouverture, avec `object-fit: contain`, sans étirement ni rognage forcé. Les coordonnées d’ouverture utilisées sont Standard `(261,65,1402,942)` et Slimframe `(261,26,1402,1019)`, déterminées sur les axes centraux transparents. Le premier cadre BVM et les autres packs restent disponibles.

Les pixels des PNG restent décoratifs et inchangés, mais des zones interactives (hotspots) superposées aux boutons et molettes photographiés sont maintenant actives : elles sont survolables, cliquables et accessibles au focus. Elles pilotent les fonctions du portail (POWER, format, scanlines, Blue Only, Mono et quatre potentiomètres) ; **Image · B** ouvre le pupitre complet. Les voyants imprimés dans l’image ne sont pas dynamiques et ne reflètent pas l’état logiciel. Les inscriptions ou prises non reliées n’ajoutent aucune commande matérielle à la TV.

Le [preset `.slangp` fourni](crt-guest-advanced-trinitron.PVM-BVM.slangp) est conservé exactement. Il référence `shaders_slang/crt/crt-guest-advanced-hd.slangp` et fixe `CP = "5.000000"` et `shadowMask = "13.000000"`. Le shader de référence n’est pas inclus dans ce preset, et le navigateur VIDAA ne l’exécute pas. Aucun équivalent numérique exact de ces paramètres n’est revendiqué pour les scanlines/grilles CSS du portail.

Les deux `.cfg` RetroArch originaux sont conservés, ainsi que l’[archive complète originale](Sony-BVM-1310_RetroArch_Overlay_Reloaded_v11.zip), qui contient également les images de présentation et les crédits. Aucun fichier exécutable de cette archive n’est lancé.

Empreintes SHA-256 des PNG originaux :

- Standard : `f05c0d7b57fc50d10495b8ce928d7c2acf97da3d2e5fae67bf893e2ff0dc86d3`.
- Slimframe : `d45f2d5cd09d0b99edec6c726aa0994d5a4e3ea22729170f839d27755aa27aea`.

L’archive ne contient pas de fichier de licence explicite. Les fichiers sont intégrés à la demande de l’utilisateur, avec crédit Loony555 ; aucune licence libre ou permission commerciale générale n’est inventée. Les marques et illustrations restent soumises aux droits de leurs auteurs.
