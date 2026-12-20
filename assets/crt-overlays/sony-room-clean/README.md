# Sony HR Trinitron · Salle rétro — deux consoles

Mise à jour du 20 décembre 2026 de la scène utilisateur archivée dans `../sony-room-user/`. Seules la Nintendo Super Famicom japonaise et la SNK Neo Geo AES restent sur la table, avec leurs manettes. Les autres consoles et le matériel sous le bureau sont retirés. Les lampes, enceintes, mobilier et moniteur sont conservés.

## Fichiers utilisés

- `sony-room-overlay.png` : maître RGBA, 2560 × 1440.
- `sony-room-overlay-hd.png` : version de lecture, 1920 × 1080, environ 2,1 Mo.
- `bvm-insert-4x3.png` et `bvm-insert-16x9.png` : deux pièces de cadrage générées, à véritables ouvertures alpha. Le portail ne charge que la variante active.
- `geometry.json` : mesures des fenêtres alpha natives, contours et projection des inserts dans la toile du moniteur.

La retouche et les fenêtres transparentes proviennent de la génération d’images. Le réencodage réduit la résolution et normalise à 255 les pixels quasi opaques de la pièce (alpha initial ≥ 230) ; aucun trou n’est créé par détourage programmatique. Les ouvertures des inserts sont mesurées puis mises aux proportions demandées pour leur utilisation fonctionnelle. Les contours sont projetés sur le signal vidéo sans l’étirer. Les deux centres d’ouverture sont identiques dans les coordonnées de la photo.

Le rendu d’insert utilise une vraie texture de matière et de biseau, pas le simple aplat CSS précédent. Il est limité au verre et ne recouvre ni le châssis ni les commandes. Le bouton Insert BVM reste optionnel et sa préférence locale est conservée. Changer 4:3/16:9 sélectionne automatiquement l’image correspondante.

## Références visuelles et marques

La forme du moniteur et ses inscriptions reposent sur les photos fournies par l’utilisateur. Pour les consoles, des photographies de l’AES originale et d’une étiquette Nintendo SUPER FAMICOM ont servi de références de forme et de marque, sans publication des photographies de travail.

Référence Neo Geo complémentaire : [Evan-Amos, Neo-Geo-AES-Console-Set, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Neo-Geo-AES-Console-Set.jpg), publiée sous [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). La nouvelle scène est une interprétation générative modifiée, pas une copie photographique ni une image approuvée par l’auteur. Pour la réutilisation de cette interprétation visuelle, conserver cette attribution et CC BY-SA 3.0.

La forme des pièces de cadrage s’inspire des photographies de masques amovibles de moniteurs Sony BVM, notamment le [masque BVM 20 pouces de Retro Upgrades](https://www.retroupgrades.co.uk/product/sony-bvm-20-169-mask-bezel/). Les pièces générées sont des adaptations pour le portail : aucune référence commerciale exacte, mesure industrielle ou authenticité Sony n’est revendiquée.

Nintendo, Super Famicom, SNK, Neo Geo, Sony et Trinitron restent les marques de leurs titulaires. Les logos sont repris dans le visuel généré ; les petits libellés reconstruits ne constituent pas une reproduction industrielle certifiée. La présence du décor ne signifie pas que les consoles sont émulées par les moteurs proposés.

## Commandes et publication

Les commandes logicielles et voyants conservent leur fonctionnement via le pupitre existant. OPTION reste une prise décorative et n’est pas un accès USB. Les deux autres cadres du catalogue ne changent pas de visuel.

Conformément à la demande de publication directe, la batterie de tests finale Node/Chromium n’est pas relancée pour cette mise à jour. Les mesures alpha ci-dessus sont des données d’intégration, pas une campagne de validation du portail ou un essai sur TV VIDAA.
