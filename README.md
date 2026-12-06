# Mini Kodi TV

Interface de télévision en HTML, CSS et JavaScript, conçue pour une navigation au curseur, au clavier ou à la télécommande. Le fichier `index.html` contient l’application et ses quatre playlists intégrées.

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:8edf91d11ffb5c83a420c6d5a77504e146673620e73f71f890b7db234ad60a2e -->

Les packs utilisent `crt-packs.css`, `crt-packs.js`, `crt-monitor.css`, `crt-monitor.js`, `crt-rgb.js` et le dossier `assets/crt-overlays/` ; conserver ces fichiers à côté du HTML.

<!-- /coderabbit-ai-generated:v1 -->

Aucun outil de compilation ni installation de dépendances n’est nécessaire.

Le portail est publié en HTTPS sur https://nekuyrohs.github.io/mini-kodi-tv/ . Les empreintes des modules et assets ont été vérifiées aux adresses normales et versionnées ; le reçu du ZIP de livraison identifie le commit contrôlé. Pour les fonctions réseau, utiliser de préférence un hébergement HTTPS ou un serveur HTTP local. Les vidéos, logos, guides et bibliothèques externes nécessitent Internet.

## Télécommande et zapping

**Jaune** passe à la chaîne précédente et **Bleu** à la suivante. **CH+ / CH−** gardent la convention suivante / précédente. Les flèches Haut / Bas fonctionnent aussi si le navigateur les transmet à la page ; sur certaines TV elles commandent plutôt le curseur. Les couleurs restent utilisables lorsqu’un potentiomètre BVM a le focus, tandis que ses flèches gardent leur réglage natif. Aucun zapping ne s’exécute derrière un guide ou un autre menu interactif ouvert.

**Vert** ferme d’abord le menu Packs écran s’il est ouvert, puis le guide, sans interrompre la chaîne. Sinon il ferme le lecteur et restaure l’interface précédente, sans demander de sortie du plein écran. Le bouton **Retour · Vert** fait de même pour quitter le lecteur. Retour/Échap depuis les commandes du panneau rend d’abord le focus au lecteur ; Vert reste le retour direct. Le comportement de la sortie native Échap dépend du navigateur.

### Numéros directs : nouveau comportement par défaut

Pendant la lecture, composer **0–9** pour choisir le numéro fourni par la playlist. Un délai de **750 ms après le dernier chiffre** laisse composer `1`, `12`, `105`, mais aussi `4001`, comme dans la playlist France. **OK** valide sans attendre. Le pavé numérique, `Digit0`–`Digit9`, `Numpad0`–`Numpad9` et les codes clavier correspondants sont reconnus. Jusqu’à six chiffres peuvent être composés. Un numéro absent affiche un message et conserve la chaîne ; en cas de doublon, la première chaîne de ce numéro dans la playlist est retenue.

Le petit OSD en haut à gauche indique le numéro composé, la chaîne correspondante lorsqu’elle existe, sa qualité et le mode scanlines. Il affiche sinon « Composer le numéro… ». Le numéro source ne change pas lorsqu’on classe le guide. Choisir une chaîne déjà en lecture ne reconnecte pas le flux. Une chaîne absente de la file active y est ajoutée à la fin, sans déplacer les autres.

La saisie numérique reste inactive hors lecture, dans le guide, un champ de saisie, un élément éditable ou avec Ctrl/Alt/Meta/Maj. Les répétitions automatiques reconnues sont ignorées. Le tampon est annulé lors d’un autre zapping, de l’ouverture/fermeture du guide, de la fermeture du lecteur, d’un changement de playlist, du focus d’un champ ou de la mise en arrière-plan. Si un autre menu apparaît, la validation différée n’y déclenche pas de chaîne.

**0, 1 et 2 ne sont donc plus les raccourcis Favori/Guide/Rappel par défaut.** Les sept boutons virtuels du lecteur donnent accès à **Guide**, **Favori ★**, **Rappel A↔B**, **BVM original**, **Image**, **Packs écran** et **Retour**. Au clavier, **G** ouvre/ferme le guide, **R** rappelle la dernière chaîne et **B** ouvre les réglages adaptés au cadre sélectionné. La touche Guide/TVGuide est reconnue si le navigateur la transmet. **F** bascule le plein écran. **P** ouvre le menu Packs écran, également accessible par ses boutons dans l’interface, le lecteur, les réglages et le guide.

Dans **Réglages → Touches numériques**, il est possible de revenir aux anciens raccourcis : **0** pour les favoris, **1** pour le guide et **2** pour le rappel. Ce mode désactive alors la composition de numéros. Le choix est enregistré dans `mkt.numeric`.

### Sept boutons virtuels à affichage temporaire

La barre **Guide / Favori / Rappel / BVM original / Image / Packs écran / Retour Vert** apparaît au lancement de la lecture, quand les flèches sont reçues par la page ou quand le curseur se déplace (événements souris ou pointeur). Elle se masque après **4,5 secondes sans nouvelle activité**. Un mouvement ou une nouvelle flèche renouvelle ce délai. Tab permet également de la rendre accessible. Aucune touche de zapping n’est réaffectée et un déplacement du pointeur ne change ni la chaîne ni le focus.

Un bouton sélectionné au clavier reste visible pour ne pas interrompre son utilisation ; le délai reprend lorsque le focus quitte la barre. Dans le guide ou le menu Packs écran, les mouvements n’affichent pas les boutons par-dessus le menu. Au retour du guide, le bouton précédent est de nouveau accessible. La barre masquée ne capte ni le pointeur ni la navigation et son délai est annulé à la fermeture du lecteur ou quand la page passe en arrière-plan. Cette visibilité est indépendante du bandeau d’informations de la chaîne.

### File, favoris et rappel

Au lancement depuis l’Accueil, le lecteur mémorise l’ordre rendu : bandeau « Regarder », favoris, puis catégories, sans doublons. Les chaînes non rendues, notamment au-delà de 60 par catégorie, n’y sont pas ajoutées. Le Guide principal utilise de la même manière son filtre actif. La file reste stable pendant la session, même si les favoris changent. Le réglage **Zapping en boucle** permet de boucler aux extrémités ou de rester à une borne. Une file d’une seule chaîne ne redémarre pas inutilement le flux.

Le bandeau indique la chaîne, sa position dans la file et son état. Il disparaît après 4,5 secondes, avec l’OSD broadcast ; une composition numérique reste visible jusqu’à sa validation. Un indicateur de chargement reste présent si nécessaire. **OK** affiche/masque les informations et réessaie un flux en erreur. **Rouge**, appuyé deux fois, masque la chaîne puis passe à la suivante disponible. Hors des commandes à l’écran, Gauche conserve aussi le masquage et Droite les favoris.

Le bouton **Favori ★** ajoute ou retire la chaîne. L’étoile du bandeau est pleine et dorée si elle est favorite, vide sinon. Les favoris sont sauvegardés dans `mkt.fav`, sans changer de chaîne, de file ou de plein écran.

**Rappel A↔B** rappelle la dernière chaîne différente et permet de basculer entre les deux dernières. Rejouer la même chaîne ne remplace pas cet historique. Celui-ci est conservé après un retour à l’Accueil, mais remis à zéro au rechargement ou au remplacement de la playlist. Une chaîne masquée n’est plus rappelée. Si elle manque seulement à la file actuelle, elle est ajoutée en fin sans réordonner celle-ci.

Jaune, Bleu et Vert sont reconnus via les noms de touches couleur usuels et les codes 405, 406 et 404. Les couleurs, CH± et les dix chiffres sont enregistrés si l’API Samsung Tizen est disponible. Cela ne transforme pas le portail en application Tizen ou VIDAA native.

## Premier moniteur Sony BVM / Trinitron — conservé

Le cadre et le panneau s’inspirent du fichier fourni par l’utilisateur. Ils restent actifs par défaut pendant la lecture lorsque le choix **BVM original** est sélectionné, sauf préférence BVM OFF déjà enregistrée. Aucun nouveau pack ne remplace ce premier cadre. Le cadre fixe, les effets et l’espace vide du panneau ne captent pas le pointeur : seuls les boutons, curseurs et potentiomètres sont interactifs. La vidéo utilise l’espace central restant. **BVM · OFF** retire le cadre et tous ses effets et rend sa surface initiale à la vidéo ; le bouton permanent permet de le réactiver.

Les commandes agissent sur le même élément vidéo, sans changer son URL ni le reconnecter :

- **16:9 / 4:3** change le format de la fenêtre ; la vidéo conserve ses proportions à l’intérieur, sans étirement forcé. **UNDERSCAN** réduit cette fenêtre.
- **SCANLINES** parcourt **Auto SD → Toujours ON → Toujours OFF → Auto SD**. Les réglages **Opacité** et **Pas des lignes** ajustent l’effet CSS, avec une légère grille RGB. Les lignes et la grille sont désactivées lorsque BVM ou POWER est OFF.
- **H/V DELAY** simule un décalage de l’image, sans flou. **BLUE ONLY** conserve le canal bleu via un filtre SVG ; **MONO** applique des niveaux de gris. Ce sont des simulations visuelles, pas les circuits d’un moniteur de calibration.
- Les quatre potentiomètres **Phase**, **Chroma**, **Brightness** et **Contrast** se règlent au glisser vertical sur le bouton rond, au pointeur sur leur curseur, ou au clavier une fois le curseur sélectionné. **RESET POTARS** rétablit les réglages d’image et le format, puis le direct ; il conserve le mode, l’opacité et le pas des scanlines.
- **MIRE SMPTE** et **TV INFO · démo** affichent des mires locales en coupant temporairement le son. TV Info ne contient aucune actualité réelle. **DIRECT** retrouve la vidéo et l’état sonore précédent. Le flux reste connecté pendant ces aperçus.
- **POWER · OFF** masque l’image et coupe temporairement le son, sans éteindre la TV ni déconnecter le flux. POWER ON, DIRECT, la désactivation BVM ou la fermeture du lecteur restaurent le son antérieur, y compris s’il était déjà coupé.

Les paramètres d’affichage sont validés et sauvegardés dans `mkt.bvm`. Power et la mire sélectionnée restent temporaires : fermer le lecteur les remet au direct avec Power ON. En petit écran, certains réglages secondaires des scanlines sont masqués pour garder les contrôles principaux accessibles.

### Détection de qualité

La qualité est d’abord calculée à partir de `videoWidth` et `videoHeight` de la session active. Elle est réévaluée lors de l’arrivée des métadonnées et des changements de dimensions, notamment si un flux adaptatif change de résolution. Une nouvelle lecture remet la mesure courante à zéro ; les callbacks d’une ancienne session ne peuvent pas lui attribuer les dimensions de l’ancienne chaîne.

À défaut de mesure, l’application utilise les métadonnées explicites : `resolution`, `isSd: true`, `quality`, puis les tags isolés du nom, comme SD, HD, FHD ou UHD/4K. Pour une playlist M3U, les attributs `resolution` / `tvg-resolution`, `quality` / `tvg-quality`, `isSd` / `is-sd` / `tvg-sd` sont reconnus. Exemple :

```m3u
#EXTINF:-1 tvg-chno="105" resolution="720x576" quality="SD",Chaîne exemple
https://exemple.invalid/chaine.m3u8
```

Les badges indiquent **SD**, **HD**, **FHD**, **UHD**, ou **?** si aucune information défendable n’est disponible. Le mode **Auto SD** du BVM original active les lignes seulement si la qualité est SD, notamment jusqu’à 576 lignes. Il reste désactivé en HD/FHD/UHD et pour une qualité inconnue. Les badges des autres chaînes reflètent leurs métadonnées ou une mesure déjà obtenue pendant cette session, pas une vérification simultanée de tous leurs flux. Ils ne sont pas sauvegardés comme une résolution garantie.

Les scanlines sont une **simulation CSS inspirée de RetroArch**, pas un shader RetroArch ni une amélioration de définition. Les filtres vidéo, notamment BLUE ONLY, et leur coût de rendu dépendent du navigateur et du décodage matériel de la TV. Si l’image ralentit ou si un effet est mal pris en charge, désactiver l’effet ou BVM. Aucun test sur un écran VIDAA physique de 55 pouces n’est revendiqué.

Le fichier `sony-bvm-overlay.html` conserve séparément l’aperçu autonome original fourni : mire, TV Info fictive et contrôles de démonstration. Il ne contient pas le portail ni sa détection de flux ; l’intégration réelle est dans `index.html`.

## Packs additionnels Broadcast & Régie 55 pouces

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:1aaabe9ab2454e1bc4382d82965530019acb70e9725d055e5b5c30ae20a0d80b -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:7cad9314e99408683d61a5c4e38f3428c806d489b4fcee3b9008af05744cf96f -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:c908cec12271b4a05d3966b2ba5c1a022b382e949678b548a408658170ee9963 -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:e0c1d7db824260013c590ac06e6bebb0190ee1afa95de7d59b8a69389193f4ba -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:2f03ddb40ce9597ef21e1b98d17276e243663de6ea005f6832a4be0ad8be5ed8 -->

Le menu **Packs écran** propose 25 choix, dont 16 cadres image, notamment **Sony BVM — rack fourni**, **BVM rgb rack color** et **BVM RGB rack salon**.

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->

Les cinq packs fins et les trois Sony détaillés précédents restent disponibles. Le premier BVM et ses potentiomètres sont conservés ; leurs paramètres `mkt.bvm` ne sont pas réécrits en choisissant un pack. Revenir à **BVM original** restitue son cadre et ses réglages. Si le BVM était éteint avant le changement, son état reste éteint. Le bouton **BVM original** du lecteur permet aussi ce retour. **Image · B** ouvre les potentiomètres en mode original et un pupitre complet sur les cadres photo ; sur les anciens thèmes CSS, il ouvre le menu des packs.

Les cinq variantes sont **Sony BVM-D32E1WE / 32″ Master HD** (anthracite métallisé, HR Trinitron et indication BKM-10R), **Sony BVM-D24E1WE / 24″ Broadcast** (HD/SD-SDI et Aperture Grille), **Sony Trimaster / JVC DT-V24G1 / Régie** (masque Shadow Mask et entrée simulée), **Mitsubishi Megaview AM-4201R / 42″** (tonalités Diamondtron lumineuses) et **Clean Scanlines 55″ Pro** (sans châssis). Les voyants Tally sont verts quand le lecteur joue et rouges en attente. Les différences sont des choix de textures, de grille et de profil couleur, pas une reproduction authentifiée des circuits de ces appareils.

**16:9 Plein Écran** conserve un châssis fin, sans panneau permanent, avec 25 à 40 pixels CSS maximum sur chaque côté aux résolutions TV testées. Les bordures se réduisent sur un petit écran. **4:3 Centré · Bezel complet** utilise une fenêtre 4:3 au centre et le châssis dans les marges 16:9. La vidéo conserve toujours ses proportions : un flux 16:9 dans une fenêtre 4:3 peut avoir des bandes noires, mais il n’est ni étiré ni rogné. **Clean** ne dessine jamais de cadre ; son mode 16:9 couvre toute la dalle et son mode 4:3 laisse seulement des marges noires. **OFF (Natif)** restaure la géométrie et retire les filtres des packs comme ceux du BVM original.

Dans le dialogue, **flèches** parcourt les boutons, **OK** choisit et **Vert / Retour** ferme seulement ce dialogue. Le curseur TV et le clic restent utilisables. **− 1 % / + 1 %** ajuste l’intensité, **Pas 2 px / Pas 3 px** règle les lignes et **Grille** alterne Trinitron, Shadow Mask et OFF. Le réglage initial est **22 % / 3 px**, dans la plage conseillée de 18–25 % pour le grand écran. Les ajustements permettent 0–35 %. **Profil couleur ON/OFF** retire ou rétablit le léger contraste/saturation propre au pack ; Clean ne modifie pas les couleurs. Les nouveaux packs appliquent volontairement leurs lignes fines aussi sur HD, sans dépendre de l’Auto SD du premier cadre. Intensité 0 retire lignes et grille.

Le pack Régie propose **SDI 1**, **SDI 2**, **HDMI** et **RGB**. Cette sélection change l’indication visuelle, pas l’entrée réelle de la TV ni l’URL du flux IPTV. Elle n’est pas une commande HDMI-CEC ou un convertisseur de signal.

Les préférences pack, cadrage, intensité, pas, grille, entrée et profil couleur sont validées puis sauvegardées dans `mkt.crtPacks`. Sans choix précédent, **BVM original** reste sélectionné. Les chiffres, couleurs de zapping et CH± sont bloqués derrière le dialogue ; sa fermeture retrouve le lecteur ou le guide, sans perdre le plein écran ni changer la file. Un changement de pack, mode ou intensité ne reconnecte pas la vidéo. Les deux systèmes ne superposent pas leurs filtres.

Dans le guide, **Packs écran** garde le même aperçu vidéo et sa grille ; le châssis pro et ses panneaux sont masqués pour laisser la place aux programmes, tandis que les effets suivent l’aperçu. Les textes du portail, les fiches XMLTV et l’horloge ne sont pas filtrés. Les anciens boutons BVM restent disponibles pour revenir au cadre original ; **Réglages CRT** ouvre le nouveau menu quand un pack est actif. L’Accueil reste natif et permet de choisir le pack avant le lancement d’une chaîne. Aucun décodeur radio ni comportement réseau n’est ajouté par ce module.

### Trois nouveaux Sony dans l’esprit du premier cadre

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:b71132a903cb1c1a22c3ab72c55ae06603bc2280eb94cf204c90f6057129f66c -->

**BVM-20F1E** ajoute un châssis anthracite biseauté, des poignées SVG, des vis, une ventilation et le Tally actif. Ses valeurs initiales sont 25 % et 2 px. **PVM-20L5** ajoute un châssis gris studio, un panneau inférieur avec boutons et trois potentiomètres, une grille Trinitron et un halo discret ; il démarre à 30 % et 3 px. **Trinitron KV-29** ajoute du plastique sombre, des enceintes latérales, la mention Trinitron et une silhouette de verre convexe, à 25 % et 3 px. Cette courbure est simulée par coins, reflets et vignettage, sans warp géométrique de la vidéo. **KV-29** utilise une façade vectorielle inspirée du KV-29X5, avec deux grilles latérales et une trappe basse de commandes. Le contour du verre est courbe ; la vidéo conserve son ratio.

<!-- /coderabbit-ai-generated:v1 -->

Le premier choix de chacun de ces trois packs applique **4:3** et son réglage initial ; choisir à nouveau le pack courant ne réinitialise pas les ajustements. **16:9** reste disponible. Leurs marges plus généreuses accueillent le matériel et les commandes ; les cinq packs fins gardent exactement leurs anciennes géométries. Tous les flux conservent leurs proportions à l’intérieur de la fenêtre, sans recadrage forcé.

Les potentiomètres **Phase / Chroma / Brightness** du PVM se règlent par curseur natif, glisser vertical ou pas de 5 dans le menu. **RESET PVM** les réinitialise. **Profil couleur OFF** suspend leur effet sans effacer les valeurs. Le stockage `mkt.crtStudio` est indépendant de `mkt.bvm`, et les filtres ne s’empilent pas. Les flèches du curseur gardent leur action native ; Jaune/Bleu et CH± restent des touches de zapping.

### Bandeau de contrôle inspiré BKM

Sur **BVM-20F1E**, le menu propose **Inspiration BKM-10R**, **Inspiration BKM-15R** et **Sans panneau**. Ce bandeau CSS/SVG original reste dans la marge inférieure réservée, sans rogner ni couvrir la vidéo. Les touches ajustent lignes et format, la molette ouvre les réglages CRT. SDI1/SDI2/RGB sont des sélections visuelles, sans changement de flux ni commande de l’entrée physique de la TV. Le choix est sauvegardé séparément dans `mkt.bkmPanel`. Le premier BVM et le panneau PVM ne sont pas remplacés.

Les trois voyants suivent l’état du portail : **TV vert**, **radio identifiée ambre**, **attente rouge** (chargement, buffering, erreur ou hors lecture). La radio nécessite `isRadio: true`, un type `radio` ou un groupe explicitement Radio/Radios ; les chaînes musicales ne sont pas assimilées à des radios. Le parseur M3U reconnaît `is-radio="true"`, `tvg-radio="true"`, `isRadio="true"`, `media-type="radio"` et `tvg-type="radio"`. Ces attributs ne modifient pas la lecture ou les codecs disponibles.

Trois PNG originaux 4K de Duimon ont été récupérés et examinés comme références ; ils représentent des PVM20, pas des BKM-10R/15R identifiés. Leur licence CC BY-NC-ND 4.0 ne fournit pas d’autorisation de publier un panneau recadré. Ils ne sont donc pas chargés par le portail ; les illustrations restent intactes dans la livraison de références avec leurs crédits. Aucun BKM réutilisable n’a été identifié dans la recherche OrionsAngel ciblée. Les panneaux publiés sont des interprétations originales, pas des façades Sony authentifiées. Les sources et chemins exacts sont documentés dans `assets/crt-overlays/REFERENCES.md`.

### Sony BVM-1310 : les PNG réellement fournis

Les choix **Sony BVM-1310 · Standard** et **Sony BVM-1310 · Slimframe** utilisent les deux vrais PNG 1920×1080 fournis par l’utilisateur, crédités **Loony555**, sans retouche ou remplacement par un dessin CSS. La variante Slimframe réduit les bordures haut/bas. Les dix choix précédents restent disponibles ; le premier BVM reste la préférence initiale.

La toile PNG est conservée entière en 16:9. La fenêtre vidéo est ajustée dans son ouverture transparente, en 4:3 initial ou en 16:9, sans déformer ou rogner le flux. Les PNG sont chargés seulement quand un de ces deux packs est affiché ; dans le guide, ils se masquent et les effets suivent la même vidéo. Les réglages de lignes et grille restent ceux du menu Packs écran (25 % / 2 px initialement). Les zones de commandes photographiées sont maintenant reliées aux fonctions du portail : POWER, format, scanlines, Blue Only, Mono et quatre potentiomètres. Image · B ouvre le pupitre complet. Les inscriptions ou prises non reliées n’ajoutent aucune commande matérielle à la TV.

Le preset `.slangp` et l’archive ZIP originale sont également conservés **octet pour octet** dans [assets/crt-overlays/sony-bvm1310](assets/crt-overlays/sony-bvm1310/README.md), avec les deux configurations `.cfg`. Le preset référence un shader RetroArch et fixe CP=5 / shadowMask=13 : il n’est pas exécuté par VIDAA et aucun équivalent CSS exact n’est revendiqué. L’archive ne contient pas de licence explicite ; les fichiers sont intégrés à la demande de l’utilisateur, avec leurs crédits, sans inventer de licence libre.

### BVM-20F1E réaliste, masque 16:9 et sept cadres photo

Le choix **Sony BVM-20F1E · Réalisme interactif** ajoute un châssis généré photoréaliste anthracite, guidé par les références fournies : métal, poignées, vis, fenêtre transparente et panneau inférieur. Il s’agit d’une adaptation au portail et non d’une reproduction certifiée du moniteur. Il ne remplace ni le premier BVM ni le BVM-20F1E CSS/BKM précédent. Le choix **BVM-20 · Masque fourni 16:9** utilise réellement le fichier BVM20MASKF et propose le pupitre Image ; le masque source garde ses proportions.

Les sept autres variantes utilisent les photos fournies : **PVM-2950QM**, **PVM-2950QM avec enceintes**, **PVM-20 photographique**, **PVM bois sombre**, **PVM bois clair**, **PVM fond neutre** et **Salon rétro NES**. Les deux fichiers NES identiques ne créent pas deux options. Les photos PVM restent nommées PVM. Les images originales sont conservées à l’identique dans `assets/crt-overlays/sony-user-20261204/originals/` ; les dérivés PNG ne font qu’ouvrir une fenêtre transparente pour le flux. Le décor n’est pas redessiné. Les deux petites photos BVM servent de références, pas de moniteurs à perspective faussée.

À cette livraison précédente, ces ajouts ont porté le catalogue à **21 choix au total : 12 anciens et 9 nouveaux** (BVM-20F1E réaliste, masque fourni et sept cadres photo uniques). Sur les cadres photo et les deux BVM-1310, les hotspots de commandes et les molettes sont actifs, survolables, cliquables et focusables. **Image · B** ouvre le pupitre lisible à distance, y compris quand la photo ne montre qu’une partie des commandes. Les huit touches et les quatre molettes du BVM généré sont alignées sur son panneau. Les touches de format, scanlines, underscan, H/V Delay simulé, Blue Only, Mono, mire SMPTE et retour au direct agissent sur la vidéo ou son calque local, pas sur une image statique. Les quatre réglages Phase, Chroma, Brightness et Contrast fonctionnent au curseur, aux flèches et au glisser des molettes. Les pixels des PNG restent inchangés : voyants et inscriptions imprimés dans les photos restent figés et ne signalent pas l’état logiciel.

**POWER** masque l’image et coupe le son temporairement sans déconnecter le flux. La mire SMPTE et TV Info sont des démonstrations locales silencieuses ; DIRECT rétablit le son antérieur, sans le forcer si l’utilisateur était déjà en muet. Les réglages par cadre sont indépendants dans `mkt.crtMonitor` ; POWER et la source de démonstration ne restent pas éteints au redémarrage ou au changement de pack. Le premier `mkt.bvm`, le studio PVM et les préférences des douze anciens packs sont préservés. Les effets s’arrêtent en OFF et les styles/son sont restaurés.

Les flèches parcourent les boutons ; gauche/droite règle la molette sélectionnée et haut/bas permet d’en sortir. Vert/Retour ferme d’abord le pupitre et rend le focus au lecteur. Jaune/Bleu et CH± restent le zapping hors du guide et du menu des packs. Les cadres et commandes se masquent dans le guide, tandis que les effets suivent la même vidéo d’aperçu.

### Sony Broadcast 21 pouces fourni — écran courbe et six molettes

Le nouveau choix **Sony Broadcast · 21″ HR Trinitron** utilise le PNG utilisateur, pas une image recréée. Le numéro de modèle exact n’est pas déduit de la photographie ; « 21 pouces » reprend l’indication de l’utilisateur. Le fichier source est conservé octet pour octet dans `assets/crt-overlays/sony-broadcast21-user/original.png`. Le dérivé `broadcast21.png` préserve les dimensions et pixels RGB : seul l’alpha retire le fond blanc extérieur et ouvre le verre selon son contour courbe.

Le contour de l’ouverture, y compris les angles et la légère courbure des bords haut/bas, est relevé dans `geometry.json`. La découpe CSS de la vidéo et des effets suit ce contour à chaque taille et en underscan ; un arrondi CSS sert de repli. La vidéo reste proportionnée dans la fenêtre 4:3 ou 16:9, sans étirement. Un signal HD 16:9 peut laisser des bandes noires dans ce tube plus haut : ce choix préserve toute l’image plutôt que de la rogner pour remplir le verre. Il n’y a pas de déformation géométrique des lignes vidéo ni d’émulation de l’électronique du tube.

Les commandes photographiées ont des zones cliquables/focusables avec infobulles indiquant leur fonction réelle dans le portail. Les sélections d’entrée imprimées commandent des sources locales ou des modes d’affichage documentés, pas des prises vidéo physiques. Les six molettes **APERTURE, BRIGHT, CHROMA, PHASE, CONTRAST et VOLUME** se règlent au clavier et au glisser. Aperture applique une légère accentuation locale SVG ; Volume règle le volume réel de l’élément vidéo, sans modifier le mute. Le pupitre **Image · B** affiche six molettes sur ce pack et quatre sur les anciens cadres photo.

POWER et les mires restent temporaires et ne déconnectent pas le flux. Les nouveaux réglages sont sauvegardés pour ce seul pack dans `mkt.crtMonitor`. À la sortie du pack ou à la fermeture, le volume antérieur est restauré. RESET reprend ce volume initial plutôt que de forcer 100 %. Les anciennes préférences et commandes ne sont pas remplacées. Les captures et contrôles utilisent un signal de test H.264 1920×1080 ; aucun essai TV VIDAA physique ni mesure 60 FPS n’est revendiqué. Le rapport `controle-broadcast21-chromium.json` du ZIP consigne 22 zones de boutons réellement cliquées, six molettes testées au clavier/glisser, vingt dispositions avec découpe alignée, la restitution du volume et zéro reset média lors des changements d’apparence.

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:ebb0172ec7a8e9941bc2a36a67460a82ff528f066a93ed35e5cb1a971a6bd7c3 -->

### Masque graphite 16:9 du Sony 21 pouces

Dans **Image · B**, **MASQUE · OFF / ON** active le même insert que la troisième touche de la rangée haute et la touche **LINE B** sur la façade. Le biseau graphite est dessiné en CSS et découpé au contour du verre. Le fichier `mask-16x9.png`, dérivé de **BVM20MASKF**, reste la référence géométrique.

L’ouverture reste **832 × 468 px natifs**, à **[425, 175]** sur la toile **1672 × 941**, avec des coins de rayon **8 px natifs**. L’insert ne change pas le format : **FORMAT · 16:9** remplit l’ouverture si le signal est en 16:9 ; le 4:3 conserve ses bandes latérales. L’underscan réduit seulement le signal.

Le réglage `bezelMask` est propre à ce Sony et mémorisé dans `mkt.crtMonitor`. Le guide masque l’insert temporairement et **RESET** le désactive. Le bouton ne change ni la source, ni le son, ni le flux.

<!-- /coderabbit-ai-generated:v1 -->

Le rapport `controle-broadcast21-masque-chromium.json` et les captures de démo Full HD accompagnent le ZIP. Le signal de démo est synthétique, pas BFM2 ni une chaîne tierce.

### Masque noir du PVM bois et profil Trinitron

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:388531267cbb6d19a95db3458cb9cc5f9c03d3991a822f6e84939ded1a6a3058 -->

Le PVM bois clair et le PVM bois sombre disposent d’un insert brun anthracite dessiné en CSS. Les photos d’origine sont conservées. Sur le bois clair, le maître généré et le PNG d’origine restent archivés comme références ; le calque CSS reprend la géométrie du PNG.

<!-- /coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:1f22f30334f7656dffae48840fb5946aa1ca0d00bbdc6fa54c6074dc341ed563 -->

Dans **Packs écran → Sony PVM — photo sur table en bois → Image · B**, **MASQUE · OFF / ON** remplace TV INFO. Le PVM conserve ses **quatre molettes** : Phase, Chroma, Luminosité et Contraste. Sur le PVM bois, Aperture et Volume ne sont pas proposés. Le masque est optionnel, mémorisé séparément, remis sur OFF par RESET et caché temporairement par le guide. Fermer seulement le pupitre le conserve. L’interrupteur ne change ni chaîne, flux, source, POWER, mute ou volume.

<!-- /coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:635a8ea93dcec7d3ff2868c90cb7b74008d8fdd7a7459f91fb4b39b1e9198659 -->

Sur le PVM bois clair, la fenêtre **[507,180.375,900,506.25]** reste en 16:9 exact sur la toile 1920×1080, avec rayon de coin de 8 px natifs. Le 4:3 garde ses bandes latérales ; l’underscan réduit le signal sans déplacer le biseau. **OFF** rétablit le cadrage du pack.

<!-- /coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:190b2a61f65db2a38c139d8544a1a9db361d179896e1a6b902f0d2cf0e10f190 -->

Le profil **Trinitron** est réglé à **25 % / 2 px**, avec grille verticale RGB `aperture`, et nommé dans le menu Packs. Une migration ciblée l’applique une seule fois si le PVM bois était déjà actif ; `mkt.pvmwoodTrinitron.v1` empêche toute réapplication au prochain lancement. Le format, la tonalité et les réglages des autres cadres sont préservés ; les ajustements manuels ultérieurs, y compris SCANLINES OFF, restent libres. Ce profil est une simulation CSS, pas un preset RetroArch exécuté ni une calibration physique.

### Masques 16:9 sur les autres Sony 20 et 29 pouces

**Packs écran → Masque 16:9** permet de comparer les inserts des deux BVM-20F1E, du PVM-20L5, du PVM 20 photographique, des deux PVM-2950QM, du KV-29 et des PVM bois. Les packs dotés du pupitre **Image · B** proposent aussi la commande **MASQUE · OFF / ON**. Les autres ouvrent le menu Packs avec **B**. L’insert et le format restent indépendants : choisir **16:9** pour remplir son ouverture avec un signal 16:9. **BVM20MASKF — masque fourni** reste disponible comme choix autonome.

Le [KV-29X5 redessiné](assets/crt-overlays/kv29x5/README.md) reprend la silhouette du manuel Sony ; les touches FORMAT, MASQUE et IMAGE sur sa trappe pilotent les commandes simulées du portail.

<!-- /coderabbit-ai-generated:v1 -->

Le contrôle `controle-pvmwood-masque-chromium.json` inclus dans le ZIP a réussi **40 dispositions** (20 avec masque et 20 sans), quatre molettes clavier/glisser, ON/OFF télécommande, reprise des préférences, guide, changements de cadre et zapping. Zéro reset média durant les effets, zéro erreur JavaScript et zéro réponse locale 404. Le masque du Sony 21 pouces et ses six molettes ont également été retestés. Les démonstrations montrent un signal synthétique Full HD H.264 avec audio AAC, pas un flux tiers.

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:4aa5f0c803202a7f672da296ff246f698d629c560e29bdd0e59485f7f94a9cf2 -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:6c075640948cc074cc35e83e4d44911ac972a78b2993959811d071698240989a -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:8aff1c43e975bb9c8e8574d12b1d5a39c4da01d8ef4c0c0226d0abb1155de1e5 -->

### Sony BVM — rack fourni et variantes RGB

<!-- /coderabbit-ai-generated:v1 -->

**Sony BVM — rack fourni** conserve la photo et les 16 touches, quatre molettes et afficheur de la [notice du rack](assets/crt-overlays/sony-rack-user/README.md).

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:4241a55240d63aaaebb5b25743fbd6f79568f62471f220b00f2bad5ef4b076ef -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:f74dfa1d434d3f7bcc4552e8ecce6c97bc90e4eb2db42ea887d0022ef4ff6d34 -->

**BVM rgb rack color** reprend la façade de `monitor_rgb (1).html`, avec une bande inférieure agrandie et un logo SONY vectoriel. Dans **Packs écran → Bandeau RGB**, régler l’effet, la couleur ou la vitesse. Les préférences du bandeau sont indépendantes des réglages d’image.

<!-- /coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:a49a1b2f035d293d31264f4388b2a75662e6b37397e8037f1bd37ae1ed5c366e -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:761d4efec2ebf1018db2983da17450b092785e72b1b40232e5c603976e1cbff9 -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:b9b7083bc853e6355af8b40bc576f5a0fb61ddc6b81b990121e5a60ad423b058 -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:fe720dc5db0eab62cab3e7906edb689ff49d969d161c514632362a002b7ffa38 -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:1c166aa8b13e7a5165f3fb1a7a00494978ee0178a821fe3b022d75b50f32c123 -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:4f1d7b03948a6ed3554687626a405f3f9f4461cae8d366bbfd6d0d307be8aabf -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:185556a0bdae18be82f20832fa20e4f930c66832ccf6f173887f1a9e8e5b2efe -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:109116b1f895b099eb29a2a8b26d8291373d64591a8859c9047cdbc6c12d772b -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:c95e30873f44d9ee94447f814e2d934b445e89dfd5120ebb8e2b2f1d8b2037d1 -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:156b8b5ed3a2a89bdfc04d67e66ef11162551bec5c79f1ebb5d0d4863a4e4051 -->

**BVM RGB rack salon** associe une façade noire à un meuble rack, avec le témoin central élargi, une prise casque dessinée à gauche et le pupitre BKM. La prise est décorative : elle ne modifie pas la sortie audio de l’appareil. Les 14 touches, cinq molettes et l’afficheur pilotent les fonctions simulées du lecteur ; leurs infobulles indiquent leurs rôles. Les aérations du haut et du bas sont éclairées par deux bandeaux synchronisés. Dans **Image · B**, choisir RGB, pulsation, stroboscope, cycle, micro, extinction ou une couleur fixe (rouge, orange, jaune, vert, cyan, bleu, violet, blanc), et régler la vitesse. La molette **Aperture** applique une accentuation numérique des contours ; sa valeur est mémorisée pour ce cadre. Le décor 1920 × 1080 associe une [photo des toits de Paris](https://commons.wikimedia.org/wiki/File:View_of_rooftops_in_Paris_with_brown_chimneys_(Unsplash).jpg) de Philippe Dehaye (CC0, recadrage et correction colorimétrique) à une baie, un garde-corps, un mur nu et un canapé en lin dessinés en SVG. La photo est incorporée localement. Les ombres de contact et de portée suivent le rack. Les inscriptions principales de la façade et le texte de l’afficheur sont dessinés en contours vectoriels, sans police distante. Le verre a une diagonale apparente de 32 pouces sur une dalle 55 pouces au format 16:9, si le navigateur occupe toute la dalle et sans surbalayage. Sur d’autres formats ou tailles physiques, cette mesure ne peut pas être garantie.

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:6564318c976bafd230f332f4a6e8bc867ce2239cb58aad6a1f39ca80e20ab4ba -->

**Micro** demande l’autorisation du navigateur et anime le bandeau selon le son ambiant. Il fonctionne sur un appareil compatible, en HTTPS ou sur localhost. La capture est locale, activée uniquement par ce bouton, et s’arrête en changeant de mode ou de cadre, en fermant le lecteur, en ouvrant le guide ou en quittant l’onglet. Le micro ne se réactive pas automatiquement. <!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:75b6ba271932037d9e36963234ef0295e462b72a5364f5efd0b83e043debb44d -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:4f31e3ece300d3ba39c8f8dcdce15d0fc5a42f49ab92a48cc3087abf5f1c68c6 -->

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:09f67a805ae8d0f845e02a1ac6c4845a5effdb46b07488ba40388e35e323def9 -->

Le choix **BVM rgb rack color** conserve la façade et les réglages existants. Le nouveau **BVM RGB rack salon** dispose de préférences RGB et de réglages d’image séparés, accessibles par les molettes du BKM, son afficheur et **Image · B**.

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->

<!-- /coderabbit-ai-generated:v1 -->

### Performance et fichiers

`crt-packs.css` et `crt-monitor.css` utilisent des dégradés répétitifs et radiaux ; `crt-packs.js` et `crt-monitor.js` sont écrits en JavaScript ES5. Les cadres photo sont chargés à la demande, un seul à la fois. Les quatre textures PNG originales 64×64 totalisent **6 333 octets**. Les deux PNG BVM-1310 fournis ajoutent 1 643 902 octets ; ils ne sont pas chargés en mode original ou avec un autre pack. Aucun WebGL, canvas animé, shader RetroArch ou animation de scanlines n’est ajouté. Le script ne boucle pas à chaque image et ne requiert pas `mix-blend-mode`. Les règles CSS/SVG existantes sont conservées pour le premier BVM.

L’inspiration vient du principe des bezels [Duimon](https://github.com/Duimon/Retroarch-Overlays) et [Cosmo0](https://github.com/cosmo0/retropie-overlays), sans copie de leurs illustrations, logos ou shaders. Les références et la notice des textures sont dans `assets/crt-overlays/`. Une diagonale de 55 pouces ne permet pas à elle seule une calibration physique : les pas sont en pixels CSS, pas en TVL mesurées. La fluidité **60 FPS n’est pas garantie sur VIDAA** ; elle dépend du matériel, du décodage et du navigateur. En cas de ralentissement, retirer le profil couleur, la grille ou choisir OFF.

Pour utiliser la copie hors GitHub Pages, extraire l’archive complète puis servir son dossier en HTTP/HTTPS, ou ouvrir le HTML en gardant les chemins relatifs. Un HTML téléchargé sans les modules et assets associés ne contient pas les nouveaux packs ; le premier BVM et le lecteur restent le repli prévu. Les polices et les flux tiers nécessitent toujours Internet.

## Guide pendant la lecture

Cliquer **Guide · G** ou appuyer sur **G** ouvre le guide à panneaux sombres et arrondis. La même vidéo reste en lecture dans un aperçu à gauche ; les informations XMLTV sont à droite et la grille chronologique en dessous. La fermeture lui rend son rectangle précédent. **Vert**, **Retour**, **G** et le bouton **Fermer** ferment le guide sans arrêter la chaîne. L’ancien raccourci **1** n’est disponible que dans le mode numérique historique.

Dans le guide, le panneau BVM latéral est masqué pour dégager la grille. Ses effets restent visibles dans l’aperçu, et les réglages rapides **BVM ON/OFF** et **SCANLINES Auto SD/ON/OFF** restent accessibles au-dessus. Ils ne reconnectent pas la vidéo, ne modifient pas le classement et ne recréent pas la grille. Chaque chaîne a un badge qualité et un **N°** télécommande, distinct de sa position dans le filtre ; les noms longs ne masquent pas le badge.

**Toutes**, **Favoris**, **Catégorie** et la recherche filtrent les chaînes par nom, groupe ou numéro. Le panneau contient toutes les chaînes disponibles, sauf celles masquées, sans limite de 60. Les chaînes restent fixées à gauche au défilement horizontal. La grille montre six heures, débutant environ une demi-heure avant l’heure actuelle, avec les horaires XMLTV réels, le programme en cours et un repère de temps. Les données manquantes restent signalées comme telles ; aucun programme n’est inventé à partir du flux.

Cliquer une case programme montre ses détails sans changer de chaîne. **Regarder en direct** ou le nom d’une chaîne lance le flux actuel puis ferme le guide : aucun rattrapage ni lecture de programme futur n’est ajouté. La file devient la liste filtrée, recherche comprise, dans l’ordre affiché. Si la chaîne est déjà en lecture, la file est actualisée sans reconnecter le flux. Cliquer une étoile ne modifie que le favori de cette ligne.

Les boutons **Page précédente / Page suivante**, **Plus tôt / Plus tard** et **Maintenant** permettent de tout parcourir au curseur. Les rafraîchissements conservent la grille, son défilement et son focus ; les horaires sont renouvelés si le guide XMLTV change ou si l’heure sort de la fenêtre. Les touches numériques, couleurs de zapping, CH± et masquage n’agissent pas derrière le guide. Les flèches naviguent si elles sont transmises ; OK active le bouton sélectionné. Les champs gardent leur saisie native et Tab/Maj+Tab restent dans le panneau.

**Classer**, puis **Monter / Descendre** échange une chaîne avec sa voisine dans le filtre actif. Le classement est sauvegardé dans `mkt.order`, séparément pour chaque playlist et la démo, selon l’identité TVG ou le nom et l’URL du flux, pas selon les seuls IDs automatiques. **Ordre d’origine** ne réinitialise que la playlist actuelle. Les numéros télécommande ne changent pas. Le classement est repris à l’Accueil et dans le Guide principal ; il ne réordonne pas une file de lecture déjà capturée.

## Profils d’écran

Les boutons **Ordinateur**, **Tablette**, **Téléphone** et **Smart TV** adaptent largeur et densité sur l’interface et dans le guide. Le mode Smart TV privilégie les commandes et la lecture à distance. Au premier lancement, un petit écran choisit Téléphone/Tablette, un grand écran Smart TV ; le choix explicite est sauvegardé dans `mkt.screen`. En paysage bas, la densité se compacte. Sur un écran très bas, le sélecteur du guide peut être masqué : celui de l’interface principale reste disponible.

Changer de profil ne recharge pas la playlist, ne reconnecte pas la vidéo et ne quitte pas le plein écran. Ces profils ne créent pas d’application tvOS, ne changent pas les codecs et ne synchronisent pas les préférences entre navigateurs. Effacer le stockage local efface ces préférences.

## Vérifications et limites réseau

Exécuter `node --test tests/*.test.cjs` avec Node.js récent. Les tests instrumentent le vrai script en mémoire et utilisent un DOM, des lecteurs et des timers simulés, sans dépendance npm ni flux tiers. Le dernier résultat communiqué est **372 réussites, 0 échec**. Le contrôle Chromium séparé `controle-bvm20-interactif-chromium.json`, inclus dans le ZIP de livraison, a réussi 110 dispositions (11 photos × 2 formats × 5 tailles d’écran), les interactions de 8 touches, POWER et 4 potentiomètres au clavier et au glisser, les mires locales silencieuses, la restauration du mute, l’indépendance des réglages par cadre, le pupitre Image/B, les touches de zapping depuis les ranges, la restauration du premier BVM et de l’état OFF, et zéro réinitialisation média lors des changements d’apparence. Ces tests ne remplacent pas un essai sur TV physique ou des flux réels ; 60 FPS n’a pas été mesuré et n’est pas garanti.

Le même élément vidéo et son conteneur sont conservés entre chaînes. Les callbacks HLS/DASH d’une ancienne session sont invalidés au changement ou à l’arrêt. La lecture dépend néanmoins des flux tiers, des codecs du navigateur, des restrictions géographiques, du DRM et des autorisations CORS. GitHub Pages ne fournit pas de proxy réseau. Les polices Google Fonts, bibliothèques HLS/DASH et guides XMLTV nécessitent aussi Internet. La disponibilité de toutes les chaînes n’a pas été vérifiée.

Utiliser uniquement les sources autorisées. Les marques, logos et contenus tiers restent soumis aux droits de leurs titulaires. Cette simulation n’est pas affiliée à Sony.

## Sécurité

Ne jamais placer de token GitHub, de mot de passe ou d’URL privée contenant des identifiants dans le HTML ou dans un commit.
