# Cadres Sony fournis — 4 décembre 2026

## Provenance et droits

Les onze fichiers sources ont été fournis par l’utilisateur. Ils sont conservés dans `originals/` sans aucune modification binaire. Aucune recherche de source ni de licence n’a été effectuée ; la présence des fichiers n’implique aucune autorisation de redistribution. Aucune licence n’est inventée.

Les deux petites photographies BVM sont uniquement des références conservées ; elles ne deviennent pas de faux cadres agrandis. Le second fichier Nintendo est archivé comme doublon et ne crée pas une neuvième option.

## Transformations réelles et limitées

Les sept dérivés photo sont des PNG RGBA aux dimensions natives. Seul leur alpha change : le verre est ouvert selon un contour arrondi, et, pour les trois premières photos de studio seulement, le blanc quasi neutre connecté aux bords peut être rendu transparent. Les composantes blanches fermées, notamment les trous de poignée, ne sont pas supprimées. Les décors bois/NES et les inscriptions d’origine restent en place. Aucun pixel RGB décodé n’est repeint, y compris sous les zones transparentes. Les sources JPEG originales sont archivées, pas réencodées dans `originals/`.

`bvm20mask.png` est une copie **octet pour octet** de `originals/BVM20MASKF.png` : le masque a déjà un trou central et un extérieur transparents. Son cadre conserve sa perspective, ses dimensions et son alpha d’origine. La zone annoncée approximativement jusqu’à y=642 atteint du cadre opaque ; la fenêtre sûre réelle est donc calculée dans son trou alpha, sans le découper davantage. Le champ `maskSource` conserve la source pour un éventuel futur BVM généré, hors de ce travail.

## Géométrie et intégration

Toutes les coordonnées sont en pixels natifs, origine en haut à gauche ; les chemins `src` du manifeste sont relatifs à la racine du projet. `opening=[x,y,width,height]` est entièrement transparent et destiné au rectangle vidéo en `contain`. Il ne faut étirer ni la vidéo, ni le cadre. Laisser le reste de la vitre ouvert sur un fond noir neutre évite de réintroduire les anciennes images hors du rectangle vidéo. Le PNG alpha est la référence exacte de la découpe.

`cutout=[x,y,width,height,radius]` décrit l’enveloppe de la découpe ; le rayon est indicatif car les vitres sont bombées/en perspective. `cutoutOutline` donne le contour polygonal initial avant anticrénelage alpha. Pour NES et bois, `edgeRefinement` décrit en plus l’union avec la composante de verre clair isolée par son joint sombre, sans dilatation ; aucun pixel de cette composante ne reste visible après traitement. Aucun masque n’est appliqué au RGB photographique.

| Identifiant | Dimensions natives | Rectangle vidéo sûr `[x,y,w,h]` |
|---|---:|---|
| `pvm2950` | 1920 × 1613 | `254,324,1412,1059` |
| `pvm2950ears` | 1920 × 1198 | `436,241,1048,786` |
| `pvmphoto20` | 1920 × 1867 | `272,374,1384,1038` |
| `pvmwooddark` | 1366 × 768 | `342,104,680,510` |
| `pvmwood` | 1920 × 1080 | `483,78,948,711` |
| `nesretro` | 1920 × 1080 | `495,178,712,534` |
| `pvmneutral` | 1920 × 1080 | `518,207,888,666` |
| `bvm20mask` | 1200 × 900 | `296,291,592,333` |

## Hotspots et limites

Les hotspots POWER/CONTROL sont limités aux coordonnées connues de la photographie. Les bandes générales ouvrent les réglages ; aucun bouton détaillé, potentiomètre, inscription ni contrôle hors champ n’a été inventé. Le dock accessible par **B** doit rester disponible pour les actions sans cible physique confirmée. Le contrôle inférieur de `pvmneutral` est volontairement limité à la bande encore visible. Le masque BVM propose seulement un accès d’interface « Pupitre Image · B » dans la marge inférieure, sans prétendre à un bouton physique.

Les contours proviennent des limites fournies et de profils numériques de couleur/luminance, sans rouvrir visuellement les images jointes avec read/file, conformément à l’interdiction. Cette méthode ne remplace pas une validation visuelle autorisée ultérieure des quelques pixels de jonction au verre. Les contrôles d’intégrité prouvent la transparence intérieure et l’absence de retouche RGB, pas une identification sémantique de chaque pixel du bord.

## Reproductibilité et validation

Le script `/home/ubuntu/prepare-sony-user-assets.py` n’écrit que dans le dossier cible choisi. Il n’utilise aucun réseau ni Git. Commandes depuis le sandbox :

```sh
python3 /home/ubuntu/prepare-sony-user-assets.py
python3 /home/ubuntu/prepare-sony-user-assets.py --validate-only
```

`manifest.json` contient les SHA-256 et tailles de tous les originaux. `validation.json` vérifie : les onze copies binaires ; les dimensions des huit dérivés ; RGB décodé intégralement conservé ; alpha nul au centre et sur l’intégralité de chaque rectangle sûr ; hotspots bornés ; masque BVM identique octet pour octet. Les photos d’origine restent PVM, jamais réétiquetées en BVM.
