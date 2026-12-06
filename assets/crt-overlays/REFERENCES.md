# Références de présentation

Le principe des bezels (châssis dans les marges, surface utile indépendante) et leur sobriété ont été consultés le 4 décembre 2026 dans les projets suivants :

- [Duimon — Retroarch-Overlays](https://github.com/Duimon/Retroarch-Overlays), qui propose des illustrations pour du matériel ne pouvant pas utiliser le shader de réflexion HSM. Le dépôt mentionne une licence CC BY-NC-ND 4.0.
- [Cosmo0 — retropie-overlays](https://github.com/cosmo0/retropie-overlays), qui privilégie des overlays subtils et distingue les illustrations des scanlines/grilles.

Aucune illustration, logo, preset ou shader de ces dépôts n’a été copié ou modifié ici. Les petites textures PNG sont originales et générées par `build-textures.py` ; les châssis sont dessinés avec les styles du portail. Les noms de moniteurs désignent des inspirations visuelles et ne constituent ni une affiliation aux fabricants ni une calibration authentifiée. Les simulations ne reprennent pas de spécifications mesurées de TVL.

## Modèles classiques — 4 décembre 2026

Le [dépôt Sony-Trinitron-PVM-BVM-Shader-Presets de Michael Prince Sharpe](https://github.com/Michael-Prince-Sharpe/Sony-Trinitron-PVM-BVM-Shader-Presets), fourni par l’utilisateur, a été consulté. Son README décrit des presets RetroArch et indique avoir retiré certaines courbures et irrégularités de grille. Le [preset PVM/BVM générique](https://raw.githubusercontent.com/Michael-Prince-Sharpe/Sony-Trinitron-PVM-BVM-Shader-Presets/main/crt-guest-advanced-trinitron%28PVM-BVM%29.slangp) référence `crt-guest-advanced-hd.slangp` avec deux paramètres. Aucun fichier `.slangp`, shader, illustration ou code de ce projet n’est importé dans Mini Kodi TV.

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:2e1d4937dc306a2a3dd126a5c536b5f9ce541a225242a3027d29e86693ba18a9 -->

Les châssis BVM-20F1E et PVM-20L5 sont des dessins CSS/SVG adaptés au portail. La version actuelle du KV-29 prend le [manuel Sony KV-29X5 (FE-1)](https://archive.org/details/kv-29-x-5x-fe-1), couverture et vue des commandes, comme référence visuelle. La façade du portail est un nouveau SVG ; aucun scan ni photo du manuel n’est incorporé.

<!-- /coderabbit-ai-generated:v1 -->

Les mentions 800–1000 TVL décrivent l’inspiration souhaitée, pas une résolution ou une mesure obtenue. Les lignes sont espacées en pixels CSS. Le rendu de verre convexe du KV-29 repose sur la silhouette arrondie, le vignettage et les reflets : il ne déforme pas géométriquement la vidéo et n’utilise pas de shader de courbure.

## Source BKM / Duimon — demande complémentaire

Le dépôt indiqué `Duimon/Mega_Bezel_Packs` n’a pas pu être ouvert. Le dépôt public correspondant est [Duimon/Duimon-Mega-Bezel](https://github.com/Duimon/Duimon-Mega-Bezel) : son README explique que `Mega_Bezel_Packs` est un dossier d’installation RetroArch, et non le nom de ce dépôt. Il annonce des sorties 4K et indique une licence **CC BY-NC-ND 4.0**, comme [Duimon/Retroarch-Overlays](https://github.com/Duimon/Retroarch-Overlays). Un recadrage de panneau destiné à une redistribution ne doit donc pas être présenté comme autorisé par cette licence. Les téléchargements ciblés sont d’abord conservés comme références privées ; le choix de réutilisation doit préciser le fichier réel, la provenance et la présence effective d’un BKM.

Les réalisations [OrionsAngel sur Libretro](https://forums.libretro.com/t/orionsangels-realistic-arcade-bezels/10604) ont également été demandées. La présence d’un BKM-10R/BKM-15R et les permissions de chaque fichier doivent être confirmées séparément ; l’existence de bezels arcade ne prouve pas celle d’un module Sony précis.

### Résultat de la recherche ciblée

Trois PNG originaux ont été téléchargés hors dépôt, soit **4 055 582 octets**, et examinés. Aucun panneau BKM-10R ou BKM-15R identifiable n’a été trouvé dans ces PNG : ils représentent des **PVM20 avec six potentiomètres**. Les arbres publics complets des deux dépôts ne comportaient pas de chemin `bkm` au moment de la recherche. Cette recherche ciblée ne prouve pas l’absence d’un BKM dans toutes les collections existantes.

Assets de **Duimon**, tous **CC BY-NC-ND 4.0**, conservés intacts dans la livraison de références avec les README/LICENSE :

- [Retroarch-Overlays — Logo/PVM_PVM20/PVM20_01.png](https://raw.githubusercontent.com/Duimon/Retroarch-Overlays/16b11e93a6e43b6b0e82bf1384f20dd6ea7da38a/Logo/PVM_PVM20/PVM20_01.png), 3840×2160 : overlay complet.
- [Duimon-Mega-Bezel — Graphics/PVM_PVM20/PVM20_01.png](https://raw.githubusercontent.com/Duimon/Duimon-Mega-Bezel/d03dabf6e6b190dbf9b692efd492d8edd21abbb9/Graphics/PVM_PVM20/PVM20_01.png), 3840×2160 : couche châssis avec une surface centrale brune, pas une ouverture écran prête à l’emploi.
- [Duimon-Mega-Bezel — Graphics/PVM/PVM20_Decal.png](https://raw.githubusercontent.com/Duimon/Duimon-Mega-Bezel/d03dabf6e6b190dbf9b692efd492d8edd21abbb9/Graphics/PVM/PVM20_Decal.png), 3920×2240 : couche de commandes et grilles, pas un BKM standalone.

Aucune extraction de panneau ou illustration Duimon modifiée n’est publiée dans le portail. La [licence CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) permet le partage non commercial de l’original avec attribution ; le partage d’une adaptation demande une permission supplémentaire. L’inspection rapprochée privée ne vaut pas permission de redistribution d’un recadrage.

Les deux fils OrionsAngel [arcade](https://forums.libretro.com/t/orionsangels-realistic-arcade-bezels/10604) et [console/game themed](https://forums.libretro.com/t/orionsangels-console-game-themed-bezels/10472?page=9) examinés ne fournissent pas de BKM identifié avec licence établie. La page RetroPie a bloqué l’extraction par une vérification de navigateur ; aucune conclusion globale n’en est tirée et aucun PNG OrionsAngel n’est utilisé.

La distinction matérielle est documentée par [CRT Database — contrôleurs BKM](https://crtdatabase.com/crts/sony/sony-bkm-controllers) et [immerhax — BKM-15R](https://immerhax.com/?p=797) : le BKM-10R est un contrôleur séparé de largeur rack ; le BKM-15R étudié possède un pavé numérique et quatre réglages rotatifs, contrairement aux six potentiomètres des PNG PVM20.

Le bandeau intégré au BVM-20 du portail est donc un **dessin CSS/SVG original et stylisé**, avec deux variantes indiquées « inspiration ». Il propose les commandes pertinentes pour ce lecteur, pas la totalité des boutons d’une façade exacte : la molette ouvre le menu, les entrées sont simulées et les trois voyants TV/radio/attente suivent les états logiciels. Il ne reproduit ni pixels, ni tracé d’illustration Duimon.

## BVM-1310 fourni ensuite par l’utilisateur

Les deux PNG Standard/Slimframe de Loony555, 1920×1080, sont intégrés réellement et sans retouche dans les deux packs BVM-1310. Le preset `.slangp`, les deux `.cfg` et le ZIP original sont conservés intacts. La [notice du dossier](sony-bvm1310/README.md) fournit les empreintes, l’origine et les limites : commandes photographiées décoratives, effets CSS indépendants, shader RetroArch non exécuté dans VIDAA. Aucun fichier de licence explicite n’est présent dans l’archive ; aucun droit commercial ou licence libre n’est inventé.
