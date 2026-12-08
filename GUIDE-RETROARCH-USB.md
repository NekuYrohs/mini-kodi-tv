# RetroArch sur Mini Kodi TV : USB et manette

## Lancer un jeu

Ouvre [Mini Kodi TV](https://nekuyrohs.github.io/mini-kodi-tv/), puis **RetroArch · Jeux**, ou **Image · B → RETROARCH · JEUX / USB** sur l’un des deux pupitres. Choisis **NES** pour `.nes`, ou **Game Boy / Color / Advance** pour `.gb`, `.gbc`, `.gba`.

Le vrai moteur RetroArch et son core sont chargés à ce moment, pas pendant l’utilisation IPTV. Attends le bouton **Importer jeu · USB**, puis sélectionne un fichier local dont tu disposes légalement. Le sélecteur de fichiers du navigateur doit proposer le volume USB de la TV. Clique **Jouer** pour donner le focus au jeu. Pour changer de fichier en cours de partie, exporte d’abord tes sauvegardes, clique Importer, attends le nouveau moteur, puis clique de nouveau Importer pour choisir le fichier.

Aucune ROM commerciale ni BIOS propriétaire n’est fourni. Les systèmes demandant un BIOS et NES/FDS ne sont pas proposés. Une petite **mire NES originale CC0** est disponible avec son code source pour tester le moteur sans téléchargement de jeu.

## Si la clé USB n’apparaît pas

Teste d’abord **Tester la mire NES libre · sans clé USB**, puis clique **Démarrer** dans l’écran. Si elle s’affiche, le moteur fonctionne sur ce navigateur. Essaie ensuite d’importer le même fichier `assets/retro-demo/mkt-mire.nes` placé sur la clé.

Si le sélecteur ne s’ouvre pas, n’affiche pas la clé ou cache les fichiers ROM, le site ne peut pas accéder au disque. Le lecteur multimédia USB de la TV et le navigateur n’ont pas nécessairement les mêmes droits. Il n’existe ici ni scan automatique, ni chemin `file:///mnt/usb`, ni permission permettant de forcer cet accès. Cela découle du [fonctionnement du sélecteur Web](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/file).

Si la mire ne démarre pas non plus, la TV peut manquer de WebAssembly/WebGL, de Web Audio ou de mémoire. Les cores livrés allouent **256 Mio initiaux chacun**, avec un seul moteur actif à la fois. Fermer le jeu libère l’iframe, mais ne rend pas un navigateur ancien compatible. Utilise alors un PC, un navigateur récent Android ou RetroArch natif sur un boîtier externe raccordé en HDMI.

**L’import USB et les performances VIDAA ne sont pas garantis. Aucun essai sur ta TV physique n’a été réalisé.** Le site ne prétend pas installer l’application RetroArch native dans VIDAA.

## Commandes et retour

Le clavier utilise par défaut **flèches**, **H = A**, **G = B**, **Entrée = Start**, **Espace = Select**. Les commandes se personnalisent dans le menu **Controls** de webretro. Une manette USB ou Bluetooth est recommandée : elle doit être reconnue par le navigateur, pas seulement par le système TV. Appuie sur une touche de la manette après avoir sélectionné **Jouer**.

**Vert / Échap** quitte le jeu et restitue la chaîne ou l’accueil. **Tab** sort le focus du jeu vers la barre des commandes ; **Jouer** le lui rend. **Menu · sauvegardes** ouvre le menu webretro dans le tube. Les chiffres, Jaune/Bleu et CH± reçus par le portail sont bloqués pendant le jeu, pour éviter tout zapping accidentel. Les flèches du jeu ne se propagent pas au document IPTV.

La chaîne est mise en pause et muette pendant l’émulation. Son URL, son cadre et la file active ne sont pas remplacés. En quittant, l’iframe est détruite et la vidéo reprend si elle était en lecture ; si le navigateur refuse la reprise automatique, utilise OK. Une chaîne qui était déjà en pause ou muette garde cet état.

## Sauvegarder et conserver ses parties

Le menu webretro fournit **Saves** et **States**, avec import/export. Les sauvegardes se trouvent dans **IndexedDB, sur ce navigateur et cette origine**. Elles ne sont pas automatiquement écrites sur la clé USB et ne sont pas synchronisées entre TV, téléphone et PC. Effacer les données du navigateur, changer d’origine ou utiliser un mode privé peut les supprimer.

Avant de quitter ou de changer de jeu, utilise le menu pour enregistrer/exporter les sauvegardes importantes. **States → Save State** crée un état rapide ; **Export State** télécharge le fichier si le navigateur permet les téléchargements. **Import State** puis **Load State** le restaure. Pour les sauvegardes internes du jeu, utilise **Saves → Export Save**. Les intitulés avancés de l’interface upstream peuvent rester en anglais.

Le téléchargement sur une TV peut lui aussi être limité : vérifie où le navigateur place les fichiers et transfère-les vers la clé seulement si son gestionnaire de fichiers le permet. Le portail ne promet ni téléchargement USB ni écriture directe.

## Ce qui est réellement intégré

Une copie locale [webretro v6.5](https://github.com/BinBashBanana/webretro), avec les vrais binaires RetroArch/Nestopia et RetroArch/mGBA. Import réel `input type=file` → FileReader → système de fichiers du moteur → démarrage RetroArch ; pas une API fictive de ROM, pas un site cloud et pas un filtre renommé.

Les effets des cadres restent CSS/SVG. L’émulation, elle, utilise WebAssembly/WebGL/Web Audio : elle est plus exigeante que le lecteur et n’est pas couverte par une promesse 60 FPS. Les binaires single-thread n’exigent pas la mémoire partagée/COOP/COEP sur GitHub Pages. [Licences, versions et sources correspondantes](vendor/webretro/source/index.html) · [compilation et patches](vendor/webretro/source/BUILD.md).
