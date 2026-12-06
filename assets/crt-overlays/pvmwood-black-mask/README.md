# Insert noir 16:9 — Sony PVM sur table en bois

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:8d57c773a57a0fa0b48c47eb4374f531e3225eeb280052dfbc188914f3de2706 -->

Le PNG RGBA `mask-16x9.png` (1920×1080) et le maître `generated-master.png` documentent la première livraison de l’insert. Le rendu actuel dessine le biseau en CSS, à partir du même trou 16:9. La photo Sony, son décor en bois et son pupitre sont conservés.

<!-- /coderabbit-ai-generated:v1 -->

## Création et ajustement

Le matériau noir mat et le biseau ont été réellement générés par **seedream-5.5**, avec le cadre PVM comme référence de style et une demande explicite d’alpha transparent à l’intérieur et à l’extérieur de l’insert. Aucun logo, bouton, châssis ou décor supplémentaire n’est ajouté. Le maître est ensuite adapté géométriquement aux coordonnées de la photo : remappage du matériau existant, interpolation bilinéaire et exclusion des franges natives aux contours. La photographie n’est ni recolorée ni réencodée.

`geometry.json` consigne les empreintes du maître, du dérivé et de la photo inchangée, la méthode, les contours et les contrôles d’alpha. La toile extérieure reste identique à celle de la photo. L’insert est entièrement situé dans l’ouverture transparente **[483,78,948,711]**. Son trou est **[507,180.375,900,506.25]**, soit un 16:9 exact, centré en **[957,433.5]**, avec coins de rayon 8 px natifs. La transparence est réelle ; aucun fond à damier n’est peint dans l’image.

## Utilisation

Dans **Packs écran → Sony PVM — photo sur table en bois → Image · B**, activer **MASQUE · ON**. Le bouton remplace TV INFO sur ce pupitre ; les quatre potentiomètres sont conservés. Pour une vidéo 16:9, choisir **FORMAT · 16:9**. Le 4:3 reste disponible en contain avec bandes latérales, et underscan réduit la vidéo sans déplacer l’insert. OFF restitue exactement l’ancien cadrage du PVM.

L’état du masque est mémorisé pour `pvmwood` dans `mkt.crtMonitor`, séparément de `broadcast21`. RESET remet le masque sur OFF. Le guide le cache temporairement ; fermer seulement le pupitre le conserve. ON/OFF ne change ni source, flux, POWER, volume ou mute. Il n’y a pas de molettes Aperture/Volume ajoutées à ce PVM.

Le profil **Trinitron** de ce cadre utilise les scanlines CSS horizontales à **25 % / 2 px** et une discrète grille verticale RGB `aperture`. Une migration ciblée applique ce profil une seule fois à un PVM bois déjà actif ; le témoin `mkt.pvmwoodTrinitron.v1` conserve ensuite les réglages manuels, y compris SCANLINES OFF. Aucun réglage des autres cadres n’est migré. Ce rendu est une simulation CSS, pas un shader RetroArch ou une calibration électronique Sony ; les pas sont en pixels CSS, sans mesure de TVL ni garantie 60 FPS.
