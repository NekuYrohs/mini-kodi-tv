# Sony BVM — rack fourni

Ce cadre correspond au JPEG `1796444295039.jpg` fourni par l’utilisateur. Il est ajouté au catalogue sous `sonyrack`, sans remplacer les 22 choix antérieurs. Le modèle exact n’est pas certifié d’après l’inscription de faible résolution ; le nom du catalogue reste **Sony BVM — rack fourni**.

`original.jpg` est une copie identique du fichier fourni. `rack.png` est un dérivé RGBA de mêmes dimensions **1376×768**. Les pixels RGB du JPEG décodé sont tous conservés ; seule la couche alpha est ajoutée. Le damier imprimé est retiré dans l’ouverture vidéo, autour du rack et dans huit évents, par segmentation de régions bornées.

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:a93353e7eef82cc0c99851868eb4417c68692a24d922278f3365109ee7cbb576 -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:1ee0f7e89c0c4bd7865d6c0a98df4279b4061d6f103397c63c1008a44bb45059 -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:d1bb4e266f338d0f0029adaea3f00afc1ee4e47e9740ed598962cbea975ebd1b -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:e0e96657c3a6320b89d688e6d74ce90bf6d0f513776bdd0ff7a8bc0908e9223b -->

Le pack distinct **Sony BVM RGB rack** utilise `monitor-rgb-controls.svg`, adapté du HTML fourni, et un bandeau RGB commandé séparément. Le pack `sonyrack` décrit ici continue d’utiliser le PNG.

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->

`geometry.json` documente le contour de 35 points et les commandes ; `validation.json` consigne les empreintes, la conservation des RGB et l’absence de damier résiduel dans les régions extraites.

## Affichage et réglages

Dans **Packs écran → Sony BVM — rack fourni**, le cadrage initial est **16:9**. Le **4:3** et **UNDERSCAN** restent disponibles. La vidéo et ses effets suivent le contour natif de l’écran, en contain : aucune image n’est étirée ou rognée pour remplir les coins. Une bordure noire peut donc rester dans le tube lorsque le ratio du signal diffère de son ouverture.

Le profil **Trinitron** démarre à **25 % / 2 px**, avec une grille verticale RGB `aperture`. Les réglages manuels restent accessibles dans Packs écran. Aucun shader RetroArch, WebGL ou déformation géométrique de la vidéo n’est ajouté ; les pas sont des pixels CSS, pas des TVL mesurées.

Les **16 petites touches** et le **petit afficheur** sont cliquables et accessibles au focus. Les **quatre molettes** règlent Phase, Chroma, Luminosité et Contraste au clavier ou par glisser vertical. **Image · B** ouvre le pupitre complet, avec TV INFO et mire SMPTE locales silencieuses. Toutes les affectations sont des simulations du portail : elles ne commutent pas de prises physiques, et les infobulles précisent le rôle attribué. POWER masque l’image et met en muet sans arrêter le flux. Le voyant tally superposé au centre du témoin rouge indique TV (vert), radio (ambre) ou attente/POWER OFF/source locale (rouge).

Les huit réglages image de `sonyrack` sont sauvegardés séparément dans `mkt.crtMonitor`. Ce cadre n’ajoute ni molettes Aperture/Volume ni masque interne optionnel ; ces fonctions des autres cadres restent inchangées. POWER et la source sont transitoires et reviennent à ON/DIRECT au démarrage. Le guide cache le châssis et les commandes, puis restitue le cadre en sortie ; les couleurs de zapping, CH±, chiffres, favoris, rappel et premier BVM sont préservés.

## Validation

Les essais Chromium utilisent un signal synthétique Full HD H.264 1920×1080 avec audio AAC, pas une chaîne tierce. Le rapport `controle-sony-rack-chromium.json` de la livraison couvre les 21 zones, les quatre molettes, vingt dispositions (deux ratios, cinq tailles, underscan ON/OFF), les sources locales, le son, le guide, la persistance, les anciens cadres et zéro reset média pendant les effets. Les démonstrations et le pupitre sont inclus dans le ZIP complet. Aucun essai sur TV VIDAA physique ou garantie 60 FPS n’est revendiqué.
