# Textures originales de matériaux CRT

Ce dossier contient quatre textures de surface originales, générées par le script local `build-textures.py`. Elles sont conçues pour être répétées comme fond CSS derrière la géométrie de l’écran ou du châssis, dessinée séparément par l’application.

Les images ne contiennent ni texte, logo, photographie, bezel ni élément graphique emprunté. Elles ont été créées indépendamment et ne reprennent aucune œuvre de Duimon ou Cosmo0.

## Fichiers

| Fichier | Aspect visé | Dimensions / mode |
| --- | --- | --- |
| `bvm32-metal.png` | Anthracite métallisé | 64×64, RGB opaque |
| `bvm24-metal.png` | Anthracite studio légèrement plus froid | 64×64, RGB opaque |
| `regie-metal.png` | Gris neutre | 64×64, RGB opaque |
| `megaview-metal.png` | Gris-brun, inspiration matérielle Diamondtron | 64×64, RGB opaque |

Le grain périodique est déterministe et très faible (variation de luminance inférieure à 2 niveaux), afin de limiter le banding sans attirer l’attention. Les canaux sont presque neutres et les bords se raccordent pour une répétition sans couture.

## Utilisation CSS

```css
.tv-cabinet {
  background-image: url("/assets/crt-overlays/bvm32-metal.png");
  background-repeat: repeat;
}
```

Les PNG sont opaques (RGB, sans canal alpha) : ils conviennent comme texture de fond répétable. Pour une superposition transparente, appliquer le fond sur un pseudo-élément séparé et régler son opacité en CSS.

## Régénération et licence

Depuis ce dossier, lancer `python3 build-textures.py` (requiert Pillow). Le script utilise des paramètres et graines fixes et réécrit les quatre images de façon reproductible.

Les textures produites dans ce dossier sont mises à disposition sous **CC0 1.0 Universal** (domaine public / renonciation dans la mesure permise par la loi). Le script de génération est fourni avec ces assets pour faciliter leur reproduction.
