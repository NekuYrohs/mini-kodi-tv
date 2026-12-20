/* Mini Kodi TV — Broadcast21, BVM RGB rack salon, Sony HR Salle rétro, plus OFF. */
(function (root) {
  'use strict';
  var catalog = [
    {id:'broadcast21',name:'Sony Broadcast · 21″ HR Trinitron',label:'SONY HR TRINITRON · STUDIO RÉTRO',mask:'aperture',filter:'',intensity:25,pitch:2,defaultMode:'classic'},
    {id:'sonyrackrgbsalon',name:'BVM RGB rack salon',label:'BVM RGB RACK SALON',mask:'aperture',filter:'',intensity:25,pitch:2,defaultMode:'wide'},
    {id:'sonyroom',name:'Sony HR Trinitron · Salle rétro',label:'SONY HR TRINITRON · SALLE RÉTRO',mask:'aperture',filter:'',intensity:25,pitch:2,defaultMode:'classic'},
    {id:'off',name:'OFF (Natif)',label:'Affichage natif',mask:'off',filter:''}
  ];
  function preset(id){for(var i=0;i<catalog.length;i++)if(catalog[i].id===id)return catalog[i];return catalog[0]}
  function classicPack(id){return id==='bvm20'||id==='pvm20'}
  var photos={"bvm1310":{"width":1920,"height":1080,"opening":[261,65,1402,942],"src":"assets/crt-overlays/sony-bvm1310/Sony-BVM-1310_Overlay_Standard.png","hotspots":[{"action":"power","x":92.8,"y":11.3,"width":2.4,"height":3.4,"label":"POWER : image et son"},{"action":"mono","x":94.8,"y":31.3,"width":2.4,"height":3.4,"label":"Mono"},{"action":"blue","x":4.6,"y":69.7,"width":2.4,"height":3.4,"label":"Blue Only"},{"action":"underscan","x":4.6,"y":34.9,"width":2.4,"height":3.4,"label":"Underscan"},{"action":"scan","x":4.6,"y":40.3,"width":2.4,"height":3.4,"label":"Scanlines"},{"action":"format","x":4.6,"y":45.0,"width":2.4,"height":3.4,"label":"Format 4:3 / 16:9"},{"action":"settings","x":4.6,"y":25.1,"width":2.4,"height":3.4,"label":"Pupitre Image · B"},{"key":"contrast","x":90.4,"y":43.9,"width":5,"height":7.4,"label":"Contrast"},{"key":"bright","x":90.4,"y":54.099999999999994,"width":5,"height":7.4,"label":"Brightness"},{"key":"chroma","x":90.4,"y":64.0,"width":5,"height":7.4,"label":"Chroma"},{"key":"phase","x":90.4,"y":73.89999999999999,"width":5,"height":7.4,"label":"Phase"}]},"bvm1310slim":{"width":1920,"height":1080,"opening":[261,26,1402,1019],"src":"assets/crt-overlays/sony-bvm1310/Sony-BVM-1310_Overlay_Slimframe.png","hotspots":[{"action":"power","x":92.8,"y":11.3,"width":2.4,"height":3.4,"label":"POWER : image et son"},{"action":"mono","x":94.8,"y":31.3,"width":2.4,"height":3.4,"label":"Mono"},{"action":"blue","x":4.6,"y":69.7,"width":2.4,"height":3.4,"label":"Blue Only"},{"action":"underscan","x":4.6,"y":34.9,"width":2.4,"height":3.4,"label":"Underscan"},{"action":"scan","x":4.6,"y":40.3,"width":2.4,"height":3.4,"label":"Scanlines"},{"action":"format","x":4.6,"y":45.0,"width":2.4,"height":3.4,"label":"Format 4:3 / 16:9"},{"action":"settings","x":4.6,"y":25.1,"width":2.4,"height":3.4,"label":"Pupitre Image · B"},{"key":"contrast","x":90.4,"y":43.9,"width":5,"height":7.4,"label":"Contrast"},{"key":"bright","x":90.4,"y":54.099999999999994,"width":5,"height":7.4,"label":"Brightness"},{"key":"chroma","x":90.4,"y":64.0,"width":5,"height":7.4,"label":"Chroma"},{"key":"phase","x":90.4,"y":73.89999999999999,"width":5,"height":7.4,"label":"Phase"}]},"bvm20f1":{"width":1920,"height":1080,"opening":[363,208,1193,540],"src":"assets/crt-overlays/bvm20f1-generated/bvm20f1.png","hotspots":[{"action":"wide","x":15.980113636363635,"y":83.71212121212122,"width":2.272727272727273,"height":3.535353535353535,"label":"Format 16:9"},{"action":"scan","x":19.211647727272727,"y":83.71212121212122,"width":2.272727272727273,"height":3.535353535353535,"label":"Scanlines"},{"action":"underscan","x":22.443181818181817,"y":83.71212121212122,"width":2.272727272727273,"height":3.535353535353535,"label":"Underscan"},{"action":"hv","x":25.603693181818183,"y":83.71212121212122,"width":2.272727272727273,"height":3.535353535353535,"label":"H/V Delay"},{"action":"classic","x":15.980113636363635,"y":90.40404040404042,"width":2.272727272727273,"height":3.535353535353535,"label":"Format 4:3"},{"action":"blue","x":19.211647727272727,"y":90.40404040404042,"width":2.272727272727273,"height":3.535353535353535,"label":"Blue Only"},{"action":"mono","x":22.443181818181817,"y":90.40404040404042,"width":2.272727272727273,"height":3.535353535353535,"label":"Mono"},{"action":"source-smpte","x":25.603693181818183,"y":90.40404040404042,"width":2.272727272727273,"height":3.535353535353535,"label":"Mire SMPTE"},{"action":"power","x":80.61079545454545,"y":86.80555555555556,"width":2.272727272727273,"height":3.535353535353535,"label":"POWER : image et son"},{"action":"settings","x":69.17613636363636,"y":89.77272727272727,"width":2.272727272727273,"height":3.535353535353535,"label":"Pupitre Image · B"},{"key":"phase","x":35.86647727272727,"y":84.59595959595958,"width":4.261363636363636,"height":7.575757575757576,"label":"Phase"},{"key":"chroma","x":42.96875,"y":84.59595959595958,"width":4.261363636363636,"height":7.575757575757576,"label":"Chroma"},{"key":"bright","x":50.07102272727273,"y":84.59595959595958,"width":4.261363636363636,"height":7.575757575757576,"label":"Brightness"},{"key":"contrast","x":57.35085227272727,"y":84.59595959595958,"width":4.261363636363636,"height":7.575757575757576,"label":"Contrast"}]},"pvm2950":{"width":1920,"height":1613,"opening":[254,324,1412,1059],"src":"assets/crt-overlays/sony-user-20261204/pvm2950.png","hotspots":[{"action":"power","x":92.91666666666667,"y":23.186608803471792,"width":3.3333333333333335,"height":3.47179169249845,"label":"POWER"},{"action":"settings","x":91.66666666666666,"y":31.61810291382517,"width":6.041666666666667,"height":5.951642901425915,"label":"CONTROL"}]},"pvm2950ears":{"width":1920,"height":1198,"opening":[436,241,1048,786],"src":"assets/crt-overlays/sony-user-20261204/pvm2950ears.png","hotspots":[{"action":"power","x":81.875,"y":22.871452420701168,"width":3.3333333333333335,"height":4.674457429048414,"label":"POWER"},{"action":"settings","x":81.14583333333333,"y":32.053422370617696,"width":5.625,"height":7.345575959933222,"label":"CONTROL"}]},"pvmphoto20":{"width":1920,"height":1867,"opening":[272,374,1384,1038],"src":"assets/crt-overlays/sony-user-20261204/pvmphoto20.png","hotspots":[{"action":"settings","x":40.10416666666667,"y":88.26995179432244,"width":46.875,"height":7.070166041778254,"label":"CONTROL"}]},"pvmwooddark":{"width":1366,"height":768,"opening":[342,104,680,510],"src":"assets/crt-overlays/sony-user-20261204/pvmwooddark.png","hotspots":[{"action":"settings","x":21.96193265007321,"y":94.66145833333334,"width":57.10102489019033,"height":5.338541666666666,"label":"CONTROL"}]},"pvmwood":{"width":1920,"height":1080,"opening":[483,78,948,711],"src":"assets/crt-overlays/sony-user-20261204/pvmwood.png","hotspots":[{"action":"settings","x":23.4375,"y":87.96296296296296,"width":54.166666666666664,"height":8.333333333333332,"label":"CONTROL"}]},"nesretro":{"width":1920,"height":1080,"opening":[495,178,712,534],"src":"assets/crt-overlays/sony-user-20261204/nesretro.png","hotspots":[{"action":"settings","x":66.66666666666666,"y":16.666666666666664,"width":10.9375,"height":15.74074074074074,"label":"CONTROL"},{"action":"power","x":73.95833333333334,"y":66.85185185185185,"width":4.166666666666666,"height":5.555555555555555,"label":"POWER"}]},"pvmneutral":{"width":1920,"height":1080,"opening":[518,207,888,666],"src":"assets/crt-overlays/sony-user-20261204/pvmneutral.png","hotspots":[{"action":"settings","x":38.02083333333333,"y":97.03703703703704,"width":31.770833333333332,"height":2.9629629629629632,"label":"CONTROL"}]},"bvm20mask":{"width":1200,"height":900,"opening":[296,291,592,333],"src":"assets/crt-overlays/sony-user-20261204/bvm20mask.png","hotspots":[{"action":"settings","x":35.833333333333336,"y":90.55555555555556,"width":28.333333333333332,"height":5.555555555555555,"label":"Pupitre Image · B"}]}};
  photos.broadcast21={"width":1672,"height":941,"opening":[403,100,876,617],"hotspots":[{"id":"button-upper-01","kind":"button","x":28.4689,"y":87.247609,"width":1.375598,"height":2.656748,"label":"R · simulation DIRECT (flux courant)","rectPixels":[476,821,23,25],"centerPixels":[487.5,833.5],"positionMethod":"connected-components","physicalLabel":"Touche haute 1 (de gauche à droite)","action":"source-live"},{"id":"button-upper-02","kind":"button","x":30.562201,"y":87.247609,"width":1.375598,"height":2.656748,"label":"G · simulation MIRE SMPTE locale","rectPixels":[511,821,23,25],"centerPixels":[522.5,833.5],"positionMethod":"connected-components","physicalLabel":"Touche haute 2 (de gauche à droite)","action":"source-smpte"},{"id":"button-upper-03","kind":"button","x":32.655502,"y":87.247609,"width":1.375598,"height":2.656748,"label":"MASQUE 16:9 · activer/désactiver le biseau BVM adapté","rectPixels":[546,821,23,25],"centerPixels":[557.5,833.5],"positionMethod":"connected-components","physicalLabel":"Touche haute 3 (de gauche à droite)","action":"mask"},{"id":"button-upper-04","kind":"button","x":34.748804,"y":87.353879,"width":1.375598,"height":2.550478,"label":"Format 16:9","rectPixels":[581,822,23,24],"centerPixels":[592.5,834.0],"positionMethod":"connected-components","physicalLabel":"Touche haute 4 (de gauche à droite)","action":"wide"},{"id":"button-upper-05","kind":"button","x":37.021531,"y":87.247609,"width":1.435407,"height":2.656748,"label":"Format 4:3","rectPixels":[619,821,24,25],"centerPixels":[631.0,833.5],"positionMethod":"connected-components","physicalLabel":"Touche haute 5 (de gauche à droite)","action":"classic"},{"id":"button-upper-06","kind":"button","x":39.174641,"y":87.247609,"width":1.375598,"height":2.656748,"label":"Activer/désactiver les scanlines","rectPixels":[655,821,23,25],"centerPixels":[666.5,833.5],"positionMethod":"connected-components","physicalLabel":"Touche haute 6 (de gauche à droite)","action":"scan"},{"id":"button-upper-07","kind":"button","x":41.686603,"y":87.247609,"width":1.435407,"height":2.656748,"label":"UNDERSCAN · simulation","rectPixels":[697,821,24,25],"centerPixels":[709.0,833.5],"positionMethod":"connected-components","physicalLabel":"Touche haute 7 (de gauche à droite)","action":"underscan"},{"id":"button-upper-08","kind":"button","x":44.318182,"y":87.247609,"width":1.375598,"height":2.656748,"label":"SELECT · basculer 4:3 / 16:9","rectPixels":[741,821,23,25],"centerPixels":[752.5,833.5],"positionMethod":"connected-components","physicalLabel":"Touche haute 8 (de gauche à droite)","action":"format"},{"id":"button-upper-09","kind":"button","x":47.069378,"y":87.353879,"width":2.15311,"height":2.550478,"label":"MENU · ouvrir le pupitre Image","rectPixels":[787,822,36,24],"centerPixels":[805.0,834.0],"positionMethod":"connected-components","physicalLabel":"Touche haute 9 (de gauche à droite)","action":"settings"},{"id":"button-lower-01","kind":"button","x":28.409091,"y":91.604676,"width":1.435407,"height":2.656748,"label":"H/V DELAY · simulation","rectPixels":[475,862,24,25],"centerPixels":[487.0,874.5],"positionMethod":"connected-components","physicalLabel":"Touche basse 1 (de gauche à droite)","action":"hv"},{"id":"button-lower-02","kind":"button","x":30.502392,"y":91.604676,"width":1.435407,"height":2.656748,"label":"BLUE ONLY · simulation","rectPixels":[510,862,24,25],"centerPixels":[522.0,874.5],"positionMethod":"connected-components","physicalLabel":"Touche basse 2 (de gauche à droite)","action":"blue"},{"id":"button-lower-03","kind":"button","x":32.655502,"y":91.604676,"width":1.375598,"height":2.656748,"label":"MONO · simulation","rectPixels":[546,862,23,25],"centerPixels":[557.5,874.5],"positionMethod":"connected-components","physicalLabel":"Touche basse 3 (de gauche à droite)","action":"mono"},{"id":"button-lower-04","kind":"button","x":34.748804,"y":91.604676,"width":1.375598,"height":2.656748,"label":"Réinitialiser les réglages du pupitre","rectPixels":[581,862,23,25],"centerPixels":[592.5,874.5],"positionMethod":"connected-components","physicalLabel":"Touche basse 4 (de gauche à droite)","action":"reset"},{"id":"button-lower-05","kind":"button","x":37.021531,"y":91.604676,"width":1.375598,"height":2.656748,"label":"Basculer le format 4:3 / 16:9","rectPixels":[619,862,23,25],"centerPixels":[630.5,874.5],"positionMethod":"connected-components","physicalLabel":"Touche basse 5 (de gauche à droite)","action":"format"},{"id":"button-lower-06","kind":"button","x":39.114833,"y":91.604676,"width":1.435407,"height":2.656748,"label":"DIRECT · revenir au flux courant","rectPixels":[654,862,24,25],"centerPixels":[666.0,874.5],"positionMethod":"connected-components","physicalLabel":"Touche basse 6 (de gauche à droite)","action":"source-live"},{"id":"button-lower-07","kind":"button","x":41.686603,"y":91.604676,"width":1.435407,"height":2.656748,"label":"Ouvrir le pupitre Image","rectPixels":[697,862,24,25],"centerPixels":[709.0,874.5],"positionMethod":"connected-components","physicalLabel":"Touche basse 7 (de gauche à droite)","action":"settings"},{"id":"button-lower-08","kind":"button","x":44.318182,"y":91.604676,"width":1.375598,"height":2.656748,"label":"SELECT · basculer 4:3 / 16:9","rectPixels":[741,862,23,25],"centerPixels":[752.5,874.5],"positionMethod":"connected-components","physicalLabel":"Touche basse 8 (de gauche à droite)","action":"format"},{"id":"button-lower-09","kind":"button","x":47.069378,"y":91.604676,"width":2.15311,"height":2.656748,"label":"MENU · ouvrir le pupitre Image","rectPixels":[787,862,36,25],"centerPixels":[805.0,874.5],"positionMethod":"connected-components","physicalLabel":"Touche basse 9 (de gauche à droite)","action":"settings"},{"id":"large-left-control","kind":"dial-button","x":21.590909,"y":88.416578,"width":2.691388,"height":5.100956,"label":"Grande commande gauche · ouvrir le pupitre Image","rectPixels":[361,832,45,48],"centerPixels":[383.5,856.0],"positionMethod":"circle/edge estimate","physicalLabel":"Grande commande gauche","action":"settings"},{"id":"knob-aperture","kind":"knob","x":52.990431,"y":88.629118,"width":2.57177,"height":4.569607,"label":"APERTURE · réglage du contrôleur","rectPixels":[886,834,43,43],"centerPixels":[907.5,855.5],"positionMethod":"circle/edge estimate","physicalLabel":"APERTURE","key":"aperture"},{"id":"knob-bright","kind":"knob","x":57.117225,"y":88.629118,"width":2.57177,"height":4.569607,"label":"BRIGHT · réglage du contrôleur","rectPixels":[955,834,43,43],"centerPixels":[976.5,855.5],"positionMethod":"circle/edge estimate","physicalLabel":"BRIGHT","key":"bright"},{"id":"knob-chroma","kind":"knob","x":60.885167,"y":88.629118,"width":2.57177,"height":4.569607,"label":"CHROMA · réglage du contrôleur","rectPixels":[1018,834,43,43],"centerPixels":[1039.5,855.5],"positionMethod":"circle/edge estimate","physicalLabel":"CHROMA","key":"chroma"},{"id":"knob-phase","kind":"knob","x":64.593301,"y":88.629118,"width":2.57177,"height":4.569607,"label":"PHASE · réglage du contrôleur","rectPixels":[1080,834,43,43],"centerPixels":[1101.5,855.5],"positionMethod":"circle/edge estimate","physicalLabel":"PHASE","key":"phase"},{"id":"knob-contrast","kind":"knob","x":68.241627,"y":88.629118,"width":2.57177,"height":4.569607,"label":"CONTRAST · réglage du contrôleur","rectPixels":[1141,834,43,43],"centerPixels":[1162.5,855.5],"positionMethod":"circle/edge estimate","physicalLabel":"CONTRAST","key":"contrast"},{"id":"knob-volume","kind":"knob","x":71.710526,"y":88.735388,"width":2.57177,"height":4.569607,"label":"VOLUME · réglage du contrôleur","rectPixels":[1199,835,43,43],"centerPixels":[1220.5,856.5],"positionMethod":"circle/edge estimate","physicalLabel":"VOLUME","key":"volume"},{"id":"button-power","kind":"power","x":77.093301,"y":88.204038,"width":2.093301,"height":5.100956,"label":"POWER · couper/rétablir image et son sans déconnecter le flux","rectPixels":[1289,830,35,48],"centerPixels":[1306.5,854.0],"positionMethod":"circle/edge estimate","physicalLabel":"POWER","action":"power"},{"id":"button-rgb-a","kind":"round-button","x":26.315789,"y":87.566419,"width":1.196172,"height":2.125399,"rectPixels":[440,824,20,20],"centerPixels":[450.0,834.0],"action":"source-live","label":"RGB A · simulation DIRECT (flux courant, pas une vraie entrée)","physicalLabel":"RGB A","positionMethod":"visible-circle estimate during the single derivative inspection"},{"id":"button-line-b","kind":"round-button","x":26.315789,"y":91.817216,"width":1.196172,"height":2.125399,"rectPixels":[440,864,20,20],"centerPixels":[450.0,874.0],"action":"mask","label":"MASQUE 16:9 · activer/désactiver le biseau BVM adapté","physicalLabel":"LINE B","positionMethod":"visible-circle estimate during the single derivative inspection"}],"screenPathPixels":[[796,100],[922,100],[1057,103],[1163,107],[1263,113],[1270,114],[1274,118],[1275,123],[1277,168],[1278,237],[1278,641],[1276,700],[1273,705],[1253,707],[1164,711],[1011,715],[942,716],[734,716],[614,714],[506,711],[419,707],[411,706],[407,703],[406,701],[405,682],[403,579],[403,210],[404,160],[406,120],[407,118],[411,114],[489,109],[606,104],[726,101]],"src":"assets/crt-overlays/sony-broadcast21-user/broadcast21.png","screenRadius":"1.8% / 2.5%"};
  /* Insert opt-in, distinct de la grille RGB cfg.mask et du pack bvm20mask. */
  photos.broadcast21.bezelMask={"render":"css","src":"assets/crt-overlays/sony-broadcast21-user/mask-16x9.png","aperturePixels":[425,175,832,468],"apertureRadius":8,"aperturePathPixels":[[1249.0,175.0],[1249.784137,175.038522],[1250.560723,175.153718],[1251.322277,175.344477],[1252.061467,175.608964],[1252.771174,175.94463],[1253.444562,176.348243],[1254.075146,176.815916],[1254.656854,177.343146],[1255.184084,177.924854],[1255.651757,178.555438],[1256.05537,179.228826],[1256.391036,179.938533],[1256.655523,180.677723],[1256.846282,181.439277],[1256.961478,182.215863],[1257.0,183.0],[1257.0,635.0],[1256.961478,635.784137],[1256.846282,636.560723],[1256.655523,637.322277],[1256.391036,638.061467],[1256.05537,638.771174],[1255.651757,639.444562],[1255.184084,640.075146],[1254.656854,640.656854],[1254.075146,641.184084],[1253.444562,641.651757],[1252.771174,642.05537],[1252.061467,642.391036],[1251.322277,642.655523],[1250.560723,642.846282],[1249.784137,642.961478],[1249.0,643.0],[433.0,643.0],[432.215863,642.961478],[431.439277,642.846282],[430.677723,642.655523],[429.938533,642.391036],[429.228826,642.05537],[428.555438,641.651757],[427.924854,641.184084],[427.343146,640.656854],[426.815916,640.075146],[426.348243,639.444562],[425.94463,638.771174],[425.608964,638.061467],[425.344477,637.322277],[425.153718,636.560723],[425.038522,635.784137],[425.0,635.0],[425.0,183.0],[425.038522,182.215863],[425.153718,181.439277],[425.344477,180.677723],[425.608964,179.938533],[425.94463,179.228826],[426.348243,178.555438],[426.815916,177.924854],[427.343146,177.343146],[427.924854,176.815916],[428.555438,176.348243],[429.228826,175.94463],[429.938533,175.608964],[430.677723,175.344477],[431.439277,175.153718],[432.215863,175.038522],[433.0,175.0]]};
  /* Insert noir généré pour le seul PVM bois : photo et pupitre quatre molettes conservés. */
  photos.pvmwood.bezelMask={"src":"assets/crt-overlays/pvmwood-black-mask/mask-16x9.png","aperturePixels":[507,180.375,900,506.25],"apertureRadius":8,"aperturePathPixels":[[1399.0,180.375],[1399.784137,180.413522],[1400.560723,180.528718],[1401.322277,180.719477],[1402.061467,180.983964],[1402.771174,181.31963],[1403.444562,181.723243],[1404.075146,182.190916],[1404.656854,182.718146],[1405.184084,183.299854],[1405.651757,183.930438],[1406.05537,184.603826],[1406.391036,185.313533],[1406.655523,186.052723],[1406.846282,186.814277],[1406.961478,187.590863],[1407.0,188.375],[1407.0,678.625],[1406.961478,679.409137],[1406.846282,680.185723],[1406.655523,680.947277],[1406.391036,681.686467],[1406.05537,682.396174],[1405.651757,683.069562],[1405.184084,683.700146],[1404.656854,684.281854],[1404.075146,684.809084],[1403.444562,685.276757],[1402.771174,685.68037],[1402.061467,686.016036],[1401.322277,686.280523],[1400.560723,686.471282],[1399.784137,686.586478],[1399.0,686.625],[515.0,686.625],[514.215863,686.586478],[513.439277,686.471282],[512.677723,686.280523],[511.938533,686.016036],[511.228826,685.68037],[510.555438,685.276757],[509.924854,684.809084],[509.343146,684.281854],[508.815916,683.700146],[508.348243,683.069562],[507.94463,682.396174],[507.608964,681.686467],[507.344477,680.947277],[507.153718,680.185723],[507.038522,679.409137],[507.0,678.625],[507.0,188.375],[507.038522,187.590863],[507.153718,186.814277],[507.344477,186.052723],[507.608964,185.313533],[507.94463,184.603826],[508.348243,183.930438],[508.815916,183.299854],[509.343146,182.718146],[509.924854,182.190916],[510.555438,181.723243],[511.228826,181.31963],[511.938533,180.983964],[512.677723,180.719477],[513.439277,180.528718],[514.215863,180.413522],[515.0,180.375]]};
  /* Rack utilisateur, alpha extrait sans retoucher le châssis. */
  photos.sonyrack={"width":1376,"height":768,"opening":[297,157,781,422],"src":"assets/crt-overlays/sony-rack-user/rack.png","hotspots":[{"id":"button-upper-01","kind":"button","x":31.90407,"y":83.333333,"width":1.162791,"height":2.083333,"label":"DIRECT · simulation du flux courant","rectPixels":[439,640,16,16],"centerPixels":[447.0,648.0],"physicalLabel":"Touche haute 1 (de gauche à droite)","positionMethod":"connected-components within bounded button ROI","simulated":true,"action":"source-live"},{"id":"button-upper-02","kind":"button","x":33.72093,"y":83.463542,"width":1.162791,"height":2.083333,"label":"MIRE SMPTE · simulation locale","rectPixels":[464,641,16,16],"centerPixels":[472.0,649.0],"physicalLabel":"Touche haute 2 (de gauche à droite)","positionMethod":"connected-components within bounded button ROI","simulated":true,"action":"source-smpte"},{"id":"button-upper-03","kind":"button","x":35.68314,"y":83.463542,"width":1.162791,"height":2.083333,"label":"TV INFO · simulation locale","rectPixels":[491,641,16,16],"centerPixels":[499.0,649.0],"physicalLabel":"Touche haute 3 (de gauche à droite)","positionMethod":"connected-components within bounded button ROI","simulated":true,"action":"source-info"},{"id":"button-upper-04","kind":"button","x":37.718023,"y":83.463542,"width":1.162791,"height":2.083333,"label":"Format 16:9 · simulation locale","rectPixels":[519,641,16,16],"centerPixels":[527.0,649.0],"physicalLabel":"Touche haute 4 (de gauche à droite)","positionMethod":"connected-components within bounded button ROI","simulated":true,"action":"wide"},{"id":"button-upper-05","kind":"button","x":39.462209,"y":83.463542,"width":1.162791,"height":2.083333,"label":"Format 4:3 · simulation locale","rectPixels":[543,641,16,16],"centerPixels":[551.0,649.0],"physicalLabel":"Touche haute 5 (de gauche à droite)","positionMethod":"connected-components within bounded button ROI","simulated":true,"action":"classic"},{"id":"button-upper-06","kind":"button","x":41.206395,"y":83.463542,"width":1.162791,"height":2.083333,"label":"Scanlines · simulation locale","rectPixels":[567,641,16,16],"centerPixels":[575.0,649.0],"physicalLabel":"Touche haute 6 (de gauche à droite)","positionMethod":"connected-components within bounded button ROI","simulated":true,"action":"scan"},{"id":"button-upper-07","kind":"button","x":42.950581,"y":83.463542,"width":1.162791,"height":2.083333,"label":"UNDERSCAN · simulation locale","rectPixels":[591,641,16,16],"centerPixels":[599.0,649.0],"physicalLabel":"Touche haute 7 (de gauche à droite)","positionMethod":"connected-components within bounded button ROI","simulated":true,"action":"underscan"},{"id":"button-upper-08","kind":"button","x":44.694767,"y":83.333333,"width":1.162791,"height":2.083333,"label":"Basculer 4:3 / 16:9 · simulation locale","rectPixels":[615,640,16,16],"centerPixels":[623.0,648.0],"physicalLabel":"Touche haute 8 (de gauche à droite)","positionMethod":"connected-components within bounded button ROI","simulated":true,"action":"format"},{"id":"button-lower-01","kind":"button","x":31.90407,"y":86.328125,"width":1.162791,"height":2.083333,"label":"POWER · simulation image et son, pas une alimentation matérielle","rectPixels":[439,663,16,16],"centerPixels":[447.0,671.0],"physicalLabel":"Touche basse 1 (de gauche à droite)","positionMethod":"connected-components within bounded button ROI","simulated":true,"action":"power"},{"id":"button-lower-02","kind":"button","x":33.72093,"y":86.328125,"width":1.162791,"height":2.083333,"label":"MONO · simulation locale","rectPixels":[464,663,16,16],"centerPixels":[472.0,671.0],"physicalLabel":"Touche basse 2 (de gauche à droite)","positionMethod":"connected-components within bounded button ROI","simulated":true,"action":"mono"},{"id":"button-lower-03","kind":"button","x":35.68314,"y":86.328125,"width":1.162791,"height":2.083333,"label":"BLUE ONLY · simulation locale","rectPixels":[491,663,16,16],"centerPixels":[499.0,671.0],"physicalLabel":"Touche basse 3 (de gauche à droite)","positionMethod":"connected-components within bounded button ROI","simulated":true,"action":"blue"},{"id":"button-lower-04","kind":"button","x":37.718023,"y":86.328125,"width":1.162791,"height":2.083333,"label":"H/V DELAY · simulation locale","rectPixels":[519,663,16,16],"centerPixels":[527.0,671.0],"physicalLabel":"Touche basse 4 (de gauche à droite)","positionMethod":"connected-components within bounded button ROI","simulated":true,"action":"hv"},{"id":"button-lower-05","kind":"button","x":39.462209,"y":86.328125,"width":1.162791,"height":2.083333,"label":"Réinitialiser les réglages locaux","rectPixels":[543,663,16,16],"centerPixels":[551.0,671.0],"physicalLabel":"Touche basse 5 (de gauche à droite)","positionMethod":"connected-components within bounded button ROI","simulated":true,"action":"reset"},{"id":"button-lower-06","kind":"button","x":41.206395,"y":86.328125,"width":1.162791,"height":2.083333,"label":"DIRECT · simulation du flux courant","rectPixels":[567,663,16,16],"centerPixels":[575.0,671.0],"physicalLabel":"Touche basse 6 (de gauche à droite)","positionMethod":"connected-components within bounded button ROI","simulated":true,"action":"source-live"},{"id":"button-lower-07","kind":"button","x":42.950581,"y":86.328125,"width":1.162791,"height":2.083333,"label":"TV INFO · simulation locale","rectPixels":[591,663,16,16],"centerPixels":[599.0,671.0],"physicalLabel":"Touche basse 7 (de gauche à droite)","positionMethod":"connected-components within bounded button ROI","simulated":true,"action":"source-info"},{"id":"button-lower-08","kind":"button","x":44.694767,"y":86.328125,"width":1.162791,"height":2.083333,"label":"Ouvrir le pupitre Image · réglages locaux","rectPixels":[615,663,16,16],"centerPixels":[623.0,671.0],"physicalLabel":"Touche basse 8 (de gauche à droite)","positionMethod":"connected-components within bounded button ROI","simulated":true,"action":"settings"},{"id":"knob-phase","kind":"knob","x":55.523256,"y":83.723958,"width":2.252907,"height":4.036458,"label":"PHASE · réglage simulé local","rectPixels":[764,643,31,31],"centerPixels":[779.5,658.5],"physicalLabel":"Molette 1 · PHASE","positionMethod":"Hough circle in bounded knob ROI","simulated":true,"key":"phase"},{"id":"knob-chroma","kind":"knob","x":59.011628,"y":83.854167,"width":2.180233,"height":3.90625,"label":"CHROMA · réglage simulé local","rectPixels":[812,644,30,30],"centerPixels":[827.0,659.0],"physicalLabel":"Molette 2 · CHROMA","positionMethod":"Hough circle in bounded knob ROI","simulated":true,"key":"chroma"},{"id":"knob-bright","kind":"knob","x":62.5,"y":83.854167,"width":2.034884,"height":3.645833,"label":"BRIGHT · réglage simulé local","rectPixels":[860,644,28,28],"centerPixels":[874.0,658.0],"physicalLabel":"Molette 3 · BRIGHT","positionMethod":"Hough circle in bounded knob ROI","simulated":true,"key":"bright"},{"id":"knob-contrast","kind":"knob","x":65.988372,"y":84.114583,"width":2.034884,"height":3.645833,"label":"CONTRAST · réglage simulé local","rectPixels":[908,646,28,28],"centerPixels":[922.0,660.0],"physicalLabel":"Molette 4 · CONTRAST","positionMethod":"Hough circle in bounded knob ROI","simulated":true,"key":"contrast"},{"id":"controller-display-settings","kind":"display","x":47.238372,"y":83.723958,"width":6.613372,"height":3.90625,"label":"Afficheur · ouvrir le pupitre Image (simulation locale)","rectPixels":[650,643,91,30],"centerPixels":[695.5,658.0],"physicalLabel":"Petit afficheur du pupitre","positionMethod":"bounded visible-display rectangle supplied by user","simulated":true,"action":"settings"}],"screenPathPixels":[[915,157],[1034,158],[1072,159],[1074,161],[1075,163],[1076,197],[1077,258],[1077,485],[1076,534],[1075,568],[1071,572],[1044,573],[1008,574],[929,576],[871,577],[799,578],[585,578],[511,577],[448,576],[403,575],[335,573],[304,572],[301,570],[300,568],[299,536],[298,490],[297,397],[297,347],[298,250],[299,203],[300,163],[301,161],[303,159],[344,158],[459,157]],"screenRadius":"1.0% / 2.0%","tallyPixels":[661,94,53,13]};
  /* Façade issue du SVG de monitor_rgb (1).html ; coordonnées depuis la toile recadrée à y=240. */
  photos.sonyrackrgbcolor={width:687,height:541,opening:[84,108,519,302],
    src:'assets/crt-overlays/sony-rack-user/monitor-rgb-controls.svg',
    screenPathPixels:[[84,108],[603,108],[603,410],[84,410]],screenRadius:'0',tallyPixels:[324,66,36,9],
    hotspots:[
      {"id":"button-upper-01","kind":"button","label":"DIRECT · simulation du flux courant","action":"source-live","x":28.52984,"y":84.473198,"width":1.310044,"height":1.663586,"rectPixels":[196.0,457,9,9]},
      {"id":"button-upper-02","kind":"button","label":"MIRE SMPTE · simulation locale","action":"source-smpte","x":30.640466,"y":84.473198,"width":1.310044,"height":1.663586,"rectPixels":[210.5,457,9,9]},
      {"id":"button-upper-03","kind":"button","label":"TV INFO · simulation locale","action":"source-info","x":32.751092,"y":84.473198,"width":1.310044,"height":1.663586,"rectPixels":[225.0,457,9,9]},
      {"id":"button-upper-04","kind":"button","label":"Format 16:9 · simulation locale","action":"wide","x":34.861718,"y":84.473198,"width":1.310044,"height":1.663586,"rectPixels":[239.5,457,9,9]},
      {"id":"button-upper-05","kind":"button","label":"Format 4:3 · simulation locale","action":"classic","x":36.972344,"y":84.473198,"width":1.310044,"height":1.663586,"rectPixels":[254.0,457,9,9]},
      {"id":"button-upper-06","kind":"button","label":"Scanlines · simulation locale","action":"scan","x":39.082969,"y":84.473198,"width":1.310044,"height":1.663586,"rectPixels":[268.5,457,9,9]},
      {"id":"button-upper-07","kind":"button","label":"UNDERSCAN · simulation locale","action":"underscan","x":41.193595,"y":84.473198,"width":1.310044,"height":1.663586,"rectPixels":[283.0,457,9,9]},
      {"id":"button-lower-01","kind":"button","label":"POWER · simulation image et son, pas une alimentation matérielle","action":"power","x":28.52984,"y":86.876155,"width":1.310044,"height":1.663586,"rectPixels":[196.0,470,9,9]},
      {"id":"button-lower-02","kind":"button","label":"MONO · simulation locale","action":"mono","x":30.640466,"y":86.876155,"width":1.310044,"height":1.663586,"rectPixels":[210.5,470,9,9]},
      {"id":"button-lower-03","kind":"button","label":"BLUE ONLY · simulation locale","action":"blue","x":32.751092,"y":86.876155,"width":1.310044,"height":1.663586,"rectPixels":[225.0,470,9,9]},
      {"id":"button-lower-04","kind":"button","label":"H/V DELAY · simulation locale","action":"hv","x":34.861718,"y":86.876155,"width":1.310044,"height":1.663586,"rectPixels":[239.5,470,9,9]},
      {"id":"button-lower-05","kind":"button","label":"Réinitialiser les réglages locaux","action":"reset","x":36.972344,"y":86.876155,"width":1.310044,"height":1.663586,"rectPixels":[254.0,470,9,9]},
      {"id":"button-lower-07","kind":"button","label":"TV INFO · simulation locale","action":"source-info","x":39.082969,"y":86.876155,"width":1.310044,"height":1.663586,"rectPixels":[268.5,470,9,9]},
      {"id":"button-lower-08","kind":"button","label":"Ouvrir le pupitre Image · réglages locaux","action":"settings","x":41.193595,"y":86.876155,"width":1.310044,"height":1.663586,"rectPixels":[283.0,470,9,9]},
      {"id":"knob-chroma","kind":"knob","label":"CHROMA · réglage simulé local","key":"chroma","x":57.423581,"y":84.195933,"width":2.765648,"height":3.512015,"rectPixels":[394.5,455.5,19,19]},
      {"id":"knob-phase","kind":"knob","label":"PHASE · réglage simulé local","key":"phase","x":61.935953,"y":84.195933,"width":2.765648,"height":3.512015,"rectPixels":[425.5,455.5,19,19]},
      {"id":"knob-bright","kind":"knob","label":"BRIGHT · réglage simulé local","key":"bright","x":66.448326,"y":84.195933,"width":2.765648,"height":3.512015,"rectPixels":[456.5,455.5,19,19]},
      {"id":"knob-contrast","kind":"knob","label":"CONTRAST · réglage simulé local","key":"contrast","x":70.960699,"y":84.195933,"width":2.765648,"height":3.512015,"rectPixels":[487.5,455.5,19,19]},
      {"id":"controller-display-settings","kind":"display","label":"Afficheur · ouvrir le pupitre Image (simulation locale)","action":"settings","x":46.28821,"y":84.288355,"width":9.024745,"height":3.512015,"rectPixels":[318,456,62,19]}
    ]}
  /* Meuble rack, prise casque décorative et pupitre BKM du HTML fourni. */
  photos.sonyrackrgbsalon={width:687,height:491,opening:[84,83,519,302],
    src:'assets/crt-overlays/sony-rack-user/monitor-rgb-dual-bkm.svg',assetVersion:'rack-logos-v2',
    screenPathPixels:[[84,83],[603,83],[603,385],[84,385]],screenRadius:'0',tallyPixels:[316,41,54,4],
    hotspots:photos.sonyrackrgbcolor.hotspots.filter(function(h){return !h.key}).map(function(h){
      var out={};Object.keys(h).forEach(function(k){out[k]=h[k]});
      var r=h.rectPixels;out.rectPixels=[r[0],r[1]-25,r[2],r[3]];
      out.y=(r[1]-25)/491*100;out.height=r[3]/491*100;return out;
    }).concat(['aperture','chroma','phase','bright','contrast'].map(function(key,i){
      var x=395+i*30-9.5,y=705-265-9.5;
      return {id:'knob-'+key,kind:'knob',key:key,label:key.toUpperCase()+' · réglage simulé local',
        x:x/687*100,y:y/491*100,width:19/687*100,height:19/491*100,rectPixels:[x,y,19,19]};
    }))};
  photos.sonyroom={"width":1920,"height":1080,"opening":[681.75,314.25,552.0,428.25],"screenPathPixels":[[684.75,327.75],[682.5,333.75],[683.25,578.25],[687.75,719.25],[692.25,728.25],[714.0,732.0],[833.25,739.5],[1011.0,741.75],[1162.5,735.75],[1216.5,731.25],[1225.5,726.75],[1227.75,718.5],[1233.0,527.25],[1232.25,333.0],[1227.75,326.25],[1182.0,321.0],[1071.0,315.75],[895.5,314.25],[694.5,324.0]],"screenRadius":"0","src":"assets/crt-overlays/sony-room-clean/sony-room-overlay-hd.png","hotspots":[{"id":"controller-settings","rectPixels":[688.0,140.228,35.692,27.062],"x":35.833333333333336,"y":12.984074074074076,"width":1.8589583333333333,"height":2.505740740740741,"label":"Pupitre supérieur · Image (commande logicielle)","simulated":true,"positionMethod":"visible restored-scene coordinates","kind":"button","action":"settings"},{"id":"controller-jog","rectPixels":[1086.769,134.077,34.462,35.672],"x":56.602552083333336,"y":12.414537037037036,"width":1.7948958333333334,"height":3.302962962962962,"label":"Molette jog · ouvrir Image (simulation)","simulated":true,"positionMethod":"visible restored-scene coordinates","kind":"button","action":"settings"},{"id":"controller-top-1","rectPixels":[745.846,143.918,14.769,19.681],"x":38.84614583333333,"y":13.325740740740741,"width":0.7692187500000001,"height":1.8223148148148147,"label":"Direct · simulation logicielle","simulated":true,"positionMethod":"visible restored-scene coordinates","kind":"button","action":"source-live"},{"id":"controller-top-2","rectPixels":[767.508,143.918,14.769,19.681],"x":39.974375,"y":13.325740740740741,"width":0.7692187500000001,"height":1.8223148148148147,"label":"Mire SMPTE · simulation logicielle","simulated":true,"positionMethod":"visible restored-scene coordinates","kind":"button","action":"source-smpte"},{"id":"controller-top-3","rectPixels":[789.169,143.918,14.769,19.681],"x":41.102552083333336,"y":13.325740740740741,"width":0.7692187500000001,"height":1.8223148148148147,"label":"Format 16:9 · simulation logicielle","simulated":true,"positionMethod":"visible restored-scene coordinates","kind":"button","action":"wide"},{"id":"controller-top-4","rectPixels":[810.831,143.918,14.769,19.681],"x":42.23078125,"y":13.325740740740741,"width":0.7692187500000001,"height":1.8223148148148147,"label":"Format 4:3 · simulation logicielle","simulated":true,"positionMethod":"visible restored-scene coordinates","kind":"button","action":"classic"},{"id":"controller-top-5","rectPixels":[832.492,143.918,14.769,19.681],"x":43.358958333333334,"y":13.325740740740741,"width":0.7692187500000001,"height":1.8223148148148147,"label":"Scanlines · simulation logicielle","simulated":true,"positionMethod":"visible restored-scene coordinates","kind":"button","action":"scan"},{"id":"controller-top-6","rectPixels":[854.154,143.918,14.769,19.681],"x":44.4871875,"y":13.325740740740741,"width":0.7692187500000001,"height":1.8223148148148147,"label":"Underscan · simulation logicielle","simulated":true,"positionMethod":"visible restored-scene coordinates","kind":"button","action":"underscan"},{"id":"controller-top-7","rectPixels":[875.815,143.918,14.769,19.681],"x":45.61536458333333,"y":13.325740740740741,"width":0.7692187500000001,"height":1.8223148148148147,"label":"H/V Delay · simulation logicielle","simulated":true,"positionMethod":"visible restored-scene coordinates","kind":"button","action":"hv"},{"id":"controller-top-8","rectPixels":[897.477,143.918,14.769,19.681],"x":46.74359375,"y":13.325740740740741,"width":0.7692187500000001,"height":1.8223148148148147,"label":"Blue Only · simulation logicielle","simulated":true,"positionMethod":"visible restored-scene coordinates","kind":"button","action":"blue"},{"id":"controller-top-9","rectPixels":[919.138,143.918,14.769,19.681],"x":47.87177083333333,"y":13.325740740740741,"width":0.7692187500000001,"height":1.8223148148148147,"label":"Mono · simulation logicielle","simulated":true,"positionMethod":"visible restored-scene coordinates","kind":"button","action":"mono"},{"id":"controller-top-10","rectPixels":[940.8,143.918,14.769,19.681],"x":49.0,"y":13.325740740740741,"width":0.7692187500000001,"height":1.8223148148148147,"label":"RetroArch · Jeux / USB · simulation logicielle","simulated":true,"positionMethod":"visible restored-scene coordinates","kind":"button","action":"retro"},{"id":"controller-bottom-1","rectPixels":[876.308,196.811,14.769,19.681],"x":45.641041666666666,"y":18.223240740740742,"width":0.7692187500000001,"height":1.8223148148148147,"label":"Insert BVM 4:3 / 16:9 · simulation logicielle","simulated":true,"positionMethod":"visible restored-scene coordinates","kind":"button","action":"mask"},{"id":"controller-bottom-2","rectPixels":[897.969,196.811,14.769,19.681],"x":46.76921875,"y":18.223240740740742,"width":0.7692187500000001,"height":1.8223148148148147,"label":"Réinitialiser · simulation logicielle","simulated":true,"positionMethod":"visible restored-scene coordinates","kind":"button","action":"reset"},{"id":"controller-bottom-3","rectPixels":[919.631,196.811,14.769,19.681],"x":47.897447916666664,"y":18.223240740740742,"width":0.7692187500000001,"height":1.8223148148148147,"label":"Image · simulation logicielle","simulated":true,"positionMethod":"visible restored-scene coordinates","kind":"button","action":"settings"},{"id":"controller-bottom-4","rectPixels":[941.292,196.811,14.769,19.681],"x":49.025625,"y":18.223240740740742,"width":0.7692187500000001,"height":1.8223148148148147,"label":"Direct · simulation logicielle","simulated":true,"positionMethod":"visible restored-scene coordinates","kind":"button","action":"source-live"},{"id":"controller-knob-chroma","rectPixels":[980.923,193.121,23.385,27.062],"x":51.08973958333334,"y":17.881574074074074,"width":1.21796875,"height":2.505740740740741,"label":"Molette 1 · Chroma (réglage logiciel)","simulated":true,"positionMethod":"visible restored-scene coordinates","kind":"knob","key":"chroma"},{"id":"controller-knob-phase","rectPixels":[1018.338,193.121,23.385,27.062],"x":53.0384375,"y":17.881574074074074,"width":1.21796875,"height":2.505740740740741,"label":"Molette 2 · Phase (réglage logiciel)","simulated":true,"positionMethod":"visible restored-scene coordinates","kind":"knob","key":"phase"},{"id":"controller-knob-bright","rectPixels":[1055.754,193.121,23.385,27.062],"x":54.98718749999999,"y":17.881574074074074,"width":1.21796875,"height":2.505740740740741,"label":"Molette 3 · Luminosité (réglage logiciel)","simulated":true,"positionMethod":"visible restored-scene coordinates","kind":"knob","key":"bright"},{"id":"controller-knob-contrast","rectPixels":[1093.169,193.121,23.385,27.062],"x":56.93588541666668,"y":17.881574074074074,"width":1.21796875,"height":2.505740740740741,"label":"Molette 4 · Contraste (réglage logiciel)","simulated":true,"positionMethod":"visible restored-scene coordinates","kind":"knob","key":"contrast"},{"id":"monitor-power","rectPixels":[1234.462,788.474,17.231,20.911],"x":64.29489583333333,"y":73.00685185185186,"width":0.8974479166666667,"height":1.9362037037037039,"label":"POWER · image et son (logiciel, flux conservé)","simulated":true,"positionMethod":"visible restored-scene coordinates","kind":"button","action":"power"}],"assetVersion":"room-two-consoles-v2","indicatorPixels":{"overload":[1169.231,795.854,7.385,7.38],"standby":[1203.692,795.854,7.385,7.38],"power":[1238.154,794.624,8.615,9.841]},"bezelMask":{"variants":{"classic":{"render":"image","src":"assets/crt-overlays/sony-room-clean/bvm-insert-4x3.png","clipToGlass":true,"canvasPixels":[668.3854733405876,285.71563953488373,578.1644396082698,487.5812790697675],"aperturePixels":[698.31,333.79499999999996,518.88,389.16],"aperturePathPixels":[[698.874613710555,334.9262790697675],[698.3100000000001,720.1268023255815],[699.4392274211099,721.8237209302326],[1215.4961588683352,721.8237209302326],[1216.625386289445,697.5012209302326],[1216.06077257889,334.9262790697675],[1214.9315451577802,333.795],[700.0038411316649,333.795]],"apertureRadius":0},"wide":{"render":"image","src":"assets/crt-overlays/sony-room-clean/bvm-insert-16x9.png","clipToGlass":true,"canvasPixels":[653.7836842105263,270.0908553971487,607.9326315789474,516.5682892057026],"aperturePixels":[698.31,382.44,518.88,291.87],"aperturePathPixels":[[698.9036842105263,384.81775967413444],[698.9036842105263,670.1489205702649],[700.6847368421053,673.1211201629328],[1212.4405263157896,673.7155600814665],[1214.8152631578946,672.5266802443991],[1216.0026315789473,670.1489205702649],[1216.5963157894737,387.1955193482688],[1216.0026315789473,384.81775967413444],[1213.627894736842,382.44],[701.2784210526315,382.44]],"apertureRadius":0}}}};
  photos.kv29={width:1280,height:1000,opening:[226,142,828,621],screenRadius:'0',
    src:'assets/crt-overlays/kv29x5/kv29x5.svg',
    screenPathPixels:[[640,142],[886,144],[1019,152],[1041,159],[1049,169],[1053,199],[1054,310],[1054,600],[1051,718],[1045,741],[1034,749],[989,755],[823,761],[640,763],[457,761],[291,755],[246,749],[235,741],[229,718],[226,600],[226,310],[227,199],[231,169],[239,159],[261,152],[394,144]],
    hotspots:[
      {action:'power',x:40.3,y:82.3,width:1.75,height:2.2,label:'POWER · image et son'},
      {action:'format',x:45.9,y:82.7,width:3,height:1.9,label:'Format 4:3 / 16:9'},
      {action:'mask',x:49.6,y:82.7,width:3,height:1.9,label:'Masque 16:9'},
      {action:'settings',x:53.25,y:82.7,width:3,height:1.9,label:'Pupitre Image · B'},
      {action:'source-live',x:56.9,y:82.7,width:3,height:1.9,label:'Entrée · retour au direct'}
    ]};
  /* Un seul rectangle 16:9 sert à l'image et à l'insert. Marges visibles,
     centrées, même si la photo d'origine a une ouverture plus large. */
  function apertureIn(x,y,w,h,fraction){
    var aw=Math.min(w*fraction,h*.9*16/9),ah=aw*9/16;
    return [x+(w-aw)/2,y+(h-ah)/2,aw,ah];
  }
  ['bvm20f1','pvmphoto20','pvmwooddark','pvm2950','pvm2950ears','kv29','sonyrackrgbsalon'].forEach(function(id){
    var op=photos[id].opening, r=apertureIn(op[0],op[1],op[2],op[3],.94);
    photos[id].bezelMask={render:'css',aperturePixels:r,apertureRadius:0,
      aperturePathPixels:[[r[0],r[1]],[r[0]+r[2],r[1]],[r[0]+r[2],r[1]+r[3]],[r[0],r[1]+r[3]]]};
  });
  photos.pvmwood.bezelMask.render='css';
  /* Contours alpha du manifeste photo et relevé de la découpe BVM-20F1E. */
  var bezelOutlines={
    pvm2950:[[960,317],[249,318],[247,321],[245,326],[245,348],[238,398],[242,650],[243,862],[244,1150],[245,1326],[245,1376],[250,1384],[270,1390],[360,1394],[481,1398],[625,1401],[734,1403],[960,1405],[963,1405],[1262,1403],[1340,1401],[1470,1398],[1585,1394],[1658,1390],[1670,1384],[1675,1376],[1676,1326],[1678,1150],[1680,862],[1681,650],[1682,398],[1679,348],[1678,326],[1676,321],[1670,318],[963,317]],
    pvm2950ears:[[958,235],[432,236],[430,239],[429,244],[429,266],[424,316],[427,500],[428,640],[429,965],[429,1015],[429,1029],[485,1033],[567,1037],[680,1040],[799,1042],[959,1044],[963,1044],[1180,1042],[1255,1040],[1374,1037],[1442,1033],[1491,1029],[1492,1015],[1492,965],[1494,640],[1495,500],[1496,316],[1495,266],[1493,244],[1492,239],[1486,236],[962,235]],
    pvmphoto20:[[960,368],[492,369],[232,371],[229,375],[219,379],[219,405],[220,455],[214,906],[216,1200],[217,1358],[217,1388],[221,1408],[248,1413],[288,1416],[330,1419],[384,1422],[441,1425],[503,1428],[581,1431],[689,1434],[941,1437],[969,1438],[973,1438],[1008,1437],[1247,1434],[1346,1431],[1420,1428],[1480,1425],[1536,1422],[1588,1419],[1629,1416],[1676,1413],[1704,1408],[1710,1388],[1711,1358],[1712,1200],[1710,906],[1703,455],[1703,405],[1702,379],[1702,375],[1691,371],[1689,369],[963,368]],
    pvmwooddark:[[680,91],[545,94],[421,97],[355,100],[337,102],[335,110],[336,144],[336,300],[335,500],[335,598],[335,612],[342,617],[356,620],[420,623],[523,625],[675,627],[689,627],[840,625],[945,623],[1008,620],[1020,617],[1028,612],[1028,598],[1028,500],[1028,300],[1028,144],[1028,110],[1027,102],[1010,100],[943,97],[819,94],[684,91]],
    pvmwood:[[956,63],[800,65],[650,68],[520,73],[482,78],[477,84],[474,115],[472,200],[471,434],[472,650],[474,724],[475,754],[477,774],[485,788],[565,794],[700,798],[850,801],[954,803],[958,803],[1060,801],[1225,798],[1350,794],[1430,788],[1437,774],[1439,754],[1441,724],[1443,650],[1447,434],[1444,200],[1440,115],[1438,84],[1434,78],[1390,73],[1270,68],[1120,65],[959,63]],
    bvm20f1:[[900,180],[1044,180],[1275,183],[1467,188],[1577,195],[1584,205],[1585,226],[1585,300],[1584,475],[1583,660],[1582,714],[1581,739],[1575,750],[1437,757],[1181,761],[1017,762],[889,762],[719,761],[470,757],[355,750],[350,739],[349,714],[349,660],[347,475],[345,300],[345,226],[347,204],[356,195],[488,188],[686,183]]
  };
  var classicBezel={render:'css',apertureRadius:0};
  function bezelInfo(pack,mode){
    var info=photoInfo(pack);
    var mask=info?info.bezelMask||null:classicPack(pack)?classicBezel:null;
    return mask&&mask.variants?mask.variants[mode==='classic'?'classic':'wide']:mask;
  }
  function maskCanvasRect(pack,w,h,mode){
    var canvas=photoPack(pack)?photoRect(pack,w,h):frameRect(pack,'classic',w,h);
    var info=photoInfo(pack),mask=bezelInfo(pack,mode),r=mask&&mask.canvasPixels;
    if(!info||!r)return canvas;
    var scale=canvas.width/info.width;
    return {left:canvas.left+r[0]*scale,top:canvas.top+r[1]*scale,width:r[2]*scale,height:r[3]*scale};
  }
  function maskOuterClip(pack,rect,w,h){
    if(classicPack(pack))return 'inset(0 round 14px)';
    var info=photoInfo(pack),points=info&&(bezelOutlines[pack]||info.screenPathPixels);
    var canvas=info&&photoRect(pack,w,h);
    return points?projectClip(points,rect,canvas,canvas.width/info.width):'';
  }
  function rgbPack(id){return id==='sonyrackrgbcolor'||id==='sonyrackrgbsalon'}
  function photoInfo(id){return photos[id]||null}
  function photoMaskRect(pack,mode,width,height){
    var info=photoInfo(pack),mask=bezelInfo(pack,mode);if(!mask)return null;
    var canvas=info?photoRect(pack,width,height):maskCanvasRect(pack,width,height,mode),scale=info?canvas.width/info.width:1;
    var opening=info?mask.aperturePixels:apertureIn(0,0,canvas.width,canvas.height,.94),ratio=mode==='classic'?4/3:16/9;
    var aw=opening[2]*scale,ah=opening[3]*scale,pw=Math.min(aw,ah*ratio),ph=pw/ratio;
    return {left:canvas.left+opening[0]*scale+(aw-pw)/2,top:canvas.top+opening[1]*scale+(ah-ph)/2,width:pw,height:ph,border:0};
  }
  /* Les deux façades historiques et la nouvelle scène demandée restent indépendantes. */
  photos={broadcast21:photos.broadcast21,sonyrackrgbsalon:photos.sonyrackrgbsalon,sonyroom:photos.sonyroom};
  function photoPack(id){return Object.prototype.hasOwnProperty.call(photos,id)}
  function photoRect(pack,width,height){var w=Math.max(1,Number(width)||1280),h=Math.max(1,Number(height)||720),info=photoInfo(pack)||{width:1920,height:1080},scale=Math.min(w/info.width,h/info.height);
    if(pack==='broadcast21'){
      // Calage sur la scène 16:9 contenue. Sur la dalle entière : diagonale du verre / diagonale hôte = 20 / 55.
      var stage=Math.min(w/1920,h/1080),glass=info.opening;
      scale=stage*Math.sqrt(1920*1920+1080*1080)*(20/55)/Math.sqrt(glass[2]*glass[2]+glass[3]*glass[3]);
      return {left:(w-info.width*scale)/2,top:h/2-104*stage-info.height*scale/2,width:info.width*scale,height:info.height*scale};
    }
    /* 32 pouces apparents sur une dalle 55 pouces, sous réserve d'un affichage plein écran. */
    if(pack==='sonyrackrgbsalon'){var op=info.opening,screenDiag=Math.sqrt(w*w+h*h),tubeDiag=Math.sqrt(op[2]*op[2]+op[3]*op[3]);scale=Math.min(scale,screenDiag*(32/55)/tubeDiag)}
    return {left:(w-info.width*scale)/2,top:(h-info.height*scale)/2,width:info.width*scale,height:info.height*scale}}
  /* Le contour natif est projeté dans le rectangle vidéo courant, y compris
     lors de l'underscan. Les points hors 0..100% sont légaux et évitent toute
     distorsion du contour ; le navigateur prend l'intersection avec la vidéo. */
  function photoClip(pack,rect,width,height,masked,mode){
    var info=photoInfo(pack);if(!info||!rect||rect.width<=0||rect.height<=0)return '';
    var mask=masked&&bezelInfo(pack,mode);
    var points=mask?mask.aperturePathPixels:info.screenPathPixels;if(!points||!points.length)return '';
    var canvas=photoRect(pack,width,height);
    return projectClip(points,rect,canvas,canvas.width/info.width);
  }
  function projectClip(points,rect,canvas,scale){
    return 'polygon('+points.map(function(p){return ((canvas.left+p[0]*scale-rect.left)/rect.width*100).toFixed(5)+'% '+((canvas.top+p[1]*scale-rect.top)/rect.height*100).toFixed(5)+'%'}).join(',')+')';
  }
  function clamp(value,min,max,fallback){var n=Number(value);return value!==null&&value!==undefined&&value!==''&&isFinite(n)?Math.max(min,Math.min(max,n)):fallback}
  function normalize(value){
    var x=value&&typeof value==='object'?value:{},requested=x.pack,pack=(requested==='broadcast21'||requested==='sonyrackrgbsalon'||requested==='sonyroom'||requested==='off')?requested:'broadcast21',p=preset(pack);
    return {pack:pack,mode:x.mode==='classic'?'classic':x.mode==='wide'?'wide':(p.defaultMode||'wide'),intensity:Math.round(clamp(x.intensity,0,35,p.intensity||22)),pitch:clamp(x.pitch,2,3,p.pitch||3),
      mask:['aperture','shadow','off'].indexOf(x.mask)>=0?x.mask:p.mask,input:['SDI 1','SDI 2','HDMI','RGB'].indexOf(x.input)>=0?x.input:'SDI 1',tone:x.tone!==false};
  }
  function normalizeStudio(value){var x=value&&typeof value==='object'?value:{};return {phase:Math.round(clamp(x.phase,-45,45,0)),chroma:Math.round(clamp(x.chroma,0,200,100)),bright:Math.round(clamp(x.bright,40,160,100))}}
  function normalizeBkm(value){return {model:value&&['bkm10','bkm15','off'].indexOf(value.model)>=0?value.model:'bkm10'}}
  function signalState(kind,playback,opened){return !opened||playback!=='playing'?'standby':kind==='radio'?'radio':'tv'}
  function frameRect(pack,mode,width,height){
    var w=Math.max(1,Number(width)||1280),h=Math.max(1,Number(height)||720);
    if(pack==='off'||pack==='legacy'||pack==='clean'&&mode!=='classic')return {left:0,top:0,width:w,height:h,border:0};
    if(photoPack(pack)){
      var info=photoInfo(pack),pr=photoRect(pack,w,h),scale=pr.width/info.width,opening=info.opening,ratio=mode==='classic'?4/3:16/9;
      var aw=opening[2]*scale,ah=opening[3]*scale,pw=aw,ph=ah;if(pw/ph>ratio)pw=ph*ratio;else ph=pw/ratio;
      return {left:pr.left+opening[0]*scale+(aw-pw)/2,top:pr.top+opening[1]*scale+(ah-ph)/2,width:pw,height:ph,border:0};
    }
    var border=pack==='clean'?0:Math.min(40,Math.max(25,Math.round(w/64)));
    border=Math.min(border,Math.round(Math.min(w,h)*.035));
    var area={left:border,top:border,width:Math.max(1,w-2*border),height:Math.max(1,h-2*border),border:border};
    if(classicPack(pack)){
      var side=Math.min(160,w*.06),top=Math.min(90,h*.06),bottom=pack==='pvm20'?Math.min(195,Math.max(150,h*.18),h*.4):pack==='bvm20'?Math.min(210,Math.max(160,h*.17),h*.4):Math.min(130,Math.max(75,h*.12),h*.25);
      area={left:side,top:top,width:Math.max(1,w-side*2),height:Math.max(1,h-top-bottom),border:side};
      var ratio=mode==='classic'?4/3:16/9,cw=area.width,ch=area.height;if(cw/ch>ratio)cw=ch*ratio;else ch=cw/ratio;
      area.left+=(area.width-cw)/2;area.top+=(area.height-ch)/2;area.width=cw;area.height=ch;
    }else if(mode==='classic'){
      var ww=area.width,hh=area.height;if(ww/hh>4/3)ww=hh*4/3;else hh=ww*3/4;
      area.left+=(area.width-ww)/2;area.top+=(area.height-hh)/2;area.width=ww;area.height=hh;
    }
    return area;
  }
  function create(host){
    var doc=host.doc||root.document,storedPacks=host.load('mkt.crtPacks',{}),cfg=normalize(storedPacks),studio=normalizeStudio(host.load('mkt.crtStudio',{})),bkm=normalizeBkm(host.load('mkt.bkmPanel',{})),geometry=null,image=null,menuOpen=false,previousFocus=null,studioDrag=null;
    var geometryKeys=['position','left','top','width','height','borderRadius','clipPath','webkitClipPath'],imageKeys=['filter','transform','visibility','objectFit'];
    var rgb=root.CrtRgb?root.CrtRgb.create({doc:doc,load:host.load,save:host.save,
      pack:function(){return rgbPack(cfg.pack)?cfg.pack:null},
      selected:function(){return rgbPack(cfg.pack)},
      available:function(){return rgbPack(cfg.pack)&&host.playerOpen()&&!host.guideOpen()}}):null;
    function node(id){return doc.getElementById(id)}
    function all(selector,scope){return Array.prototype.slice.call((scope||doc).querySelectorAll(selector))}
    function legacy(){return false}
    function monitor(){return host.monitor?host.monitor():null}
    function copy(value){var out={};Object.keys(value).forEach(function(k){out[k]=value[k]});return out}
    function state(){return copy(cfg)}
    function studioState(){return copy(studio)}
    /* Migration ciblée : un PVM bois déjà sélectionné reçoit le profil demandé
       une seule fois. Les prochains réglages manuels et les autres packs restent libres. */
    function ensureTrinitronProfile(){
      if(cfg.pack!=='pvmwood'||host.load('mkt.pvmwoodTrinitron.v1',false)===true)return;
      cfg.mask='aperture';cfg.intensity=25;cfg.pitch=2;
      host.save('mkt.crtPacks',state());host.save('mkt.pvmwoodTrinitron.v1',true);
    }
    function capture(keys){var out={},v=host.getVideo();keys.forEach(function(k){out[k]=v.style[k]||''});return out}
    function restore(saved){var v=host.getVideo();if(saved&&v)Object.keys(saved).forEach(function(k){v.style[k]=saved[k]})}
    function restoreImage(){restore(image);image=null}
    function restoreGeometry(){if(host.guideOpen())return;restore(geometry);geometry=null}
    function fit(rect){
      var out={left:rect.left,top:rect.top,width:rect.width,height:rect.height};
      if(cfg.pack==='off'||cfg.mode!=='classic')return out;
      var w=out.width,h=out.height;if(w/h>4/3)w=h*4/3;else h=w*3/4;
      out.left+=(out.width-w)/2;out.top+=(out.height-h)/2;out.width=w;out.height=h;return out;
    }
    function edges(r,w,h){
      var frame=node('crtframe');if(!frame)return;
      var sizes={left:{left:0,top:0,width:r.left,height:h},right:{left:r.left+r.width,top:0,width:Math.max(0,w-r.left-r.width),height:h},
        top:{left:r.left,top:0,width:r.width,height:r.top},bottom:{left:r.left,top:r.top+r.height,width:r.width,height:Math.max(0,h-r.top-r.height)}};
      all('[data-crt-edge]',frame).forEach(function(el){var x=sizes[el.getAttribute('data-crt-edge')];if(x)Object.keys(x).forEach(function(k){el.style[k]=x[k]+'px'})});
      var values={left:r.left,top:r.top,width:r.width,height:r.height,right:Math.max(0,w-r.left-r.width),bottom:Math.max(0,h-r.top-r.height)};
      Object.keys(values).forEach(function(k){frame.style.setProperty('--crt-'+k,values[k]+'px')});
    }
    function syncBkm(){
      var panel=node('crtbkmpanel'),opened=host.playerOpen(),visible=opened&&cfg.pack==='bvm20'&&bkm.model!=='off'&&!host.guideOpen();
      if(panel){panel.hidden=!visible;panel.setAttribute('data-bkm-model',bkm.model)}
      var signal=signalState(host.getMediaKind?host.getMediaKind():'tv',host.getPlayback(),opened);
      ['tv','radio','standby'].forEach(function(k){var led=node('bkm-'+k+'-led');if(led){led.classList.toggle('is-on',signal===k);led.setAttribute('aria-label',({tv:'TV',radio:'Radio',standby:'Attente'}[k])+' : '+(signal===k?'actif':'inactif'))}});
      var label=node('bkm-signal-label');if(label)label.textContent=signal==='radio'?'RADIO EN COURS':signal==='tv'?'TV EN COURS':host.getPlayback()==='error'?'ERREUR SIGNAL':'SIGNAL EN ATTENTE';
      var input=node('bkm-input-label');if(input)input.textContent=cfg.input+' · SIMULÉE';
      all('[data-crt-bkm-action]').forEach(function(el){var a=el.getAttribute('data-crt-bkm-action'),on=a==='wide'||a==='classic'?cfg.mode===a:a==='scan'?cfg.intensity>0:a.indexOf('input-')===0?cfg.input===({'input-sdi1':'SDI 1','input-sdi2':'SDI 2','input-rgb':'RGB'}[a]):false;el.setAttribute('aria-pressed',String(on));el.classList.toggle('on',on)});
      return visible;
    }
    function sync(){
      var fx=node('crteffects'),frame=node('crtframe'),v=host.getVideo(),active=host.playerOpen()&&!legacy()&&cfg.pack!=='off';
      if(host.guideOpen()&&v&&geometry){v.style.clipPath=geometry.clipPath||'';v.style.webkitClipPath=geometry.webkitClipPath||''}
      var player=host.getPlayer();if(player){if(active)player.setAttribute('data-crt-view',cfg.pack);else player.removeAttribute('data-crt-view')}
      var panel=node('crtstudiopanel');if(panel)panel.hidden=!active||cfg.pack!=='pvm20'||host.guideOpen();
      var bkmVisible=syncBkm();if(frame)frame.setAttribute("data-bkm-active",String(bkmVisible));
      if(rgb)rgb.sync();
      var photo=node('crtphotohardware'),photoVisible=active&&photoPack(cfg.pack)&&!host.guideOpen();
      if(photo){photo.hidden=!photoVisible;if(photoVisible){var photoBounds=photoRect(cfg.pack,root.innerWidth,root.innerHeight);Object.keys(photoBounds).forEach(function(k){photo.style[k]=photoBounds[k]+'px'});var photoImg=node('crtphotoimg'),photoAsset=photoInfo(cfg.pack),photoSrc=photoAsset.src+(photoAsset.assetVersion?'?v='+photoAsset.assetVersion:'');if(photoImg&&photoImg.getAttribute('src')!==photoSrc)photoImg.setAttribute('src',photoSrc)}}
      var roomGlass=node('crtroomglass');
      if(roomGlass){
        roomGlass.hidden=!photoVisible||(cfg.pack!=='sonyrackrgbsalon'&&cfg.pack!=='broadcast21'&&cfg.pack!=='sonyroom'&&cfg.pack!=='kv29');
        if(!roomGlass.hidden){
          var roomBounds=photoRect(cfg.pack,root.innerWidth,root.innerHeight),roomInfo=photoInfo(cfg.pack),roomScale=roomBounds.width/roomInfo.width;
          var playerBounds=player.getBoundingClientRect(),opening=roomInfo.opening;
          var glassRect={left:roomBounds.left+opening[0]*roomScale,top:roomBounds.top+opening[1]*roomScale,
            width:opening[2]*roomScale,height:opening[3]*roomScale};
          roomGlass.style.left=(glassRect.left-playerBounds.left)+'px';roomGlass.style.top=(glassRect.top-playerBounds.top)+'px';
          roomGlass.style.width=glassRect.width+'px';roomGlass.style.height=glassRect.height+'px';
          var glassClip=cfg.pack!=='sonyrackrgbsalon'?photoClip(cfg.pack,glassRect,root.innerWidth,root.innerHeight):'';
          roomGlass.style.clipPath=glassClip;roomGlass.style.webkitClipPath=glassClip;
        }
      }
      var photoTally=node('crtphototally'),tallyInfo=photoPack(cfg.pack)?photoInfo(cfg.pack):null;
      if(photoTally){
        photoTally.hidden=!photoVisible||!tallyInfo.tallyPixels;
        if(!photoTally.hidden){
          var tp=tallyInfo.tallyPixels,mc=monitor()&&monitor().state?monitor().state():null;
          var ps=signalState(host.getMediaKind?host.getMediaKind():'tv',host.getPlayback(),photoVisible&&(!mc||mc.power&&mc.source==='live'));
          photoTally.style.left=tp[0]/tallyInfo.width*100+'%';photoTally.style.top=tp[1]/tallyInfo.height*100+'%';photoTally.style.width=tp[2]/tallyInfo.width*100+'%';photoTally.style.height=tp[3]/tallyInfo.height*100+'%';
          photoTally.setAttribute('data-signal',ps);
        }
      }
      /* Trois indicateurs du nouveau moniteur : uniquement les états du portail. */
      var indicators=node('crtphotoindicators'),ip=tallyInfo&&tallyInfo.indicatorPixels;
      if(indicators){
        indicators.hidden=!photoVisible||!ip;
        if(!indicators.hidden){
          if(!indicators.firstChild)['overload','standby','power'].forEach(function(key){var led=doc.createElement('span');led.className='crt-room-led';led.setAttribute('data-room-led',key);led.setAttribute('aria-hidden','true');indicators.appendChild(led)});
          var ms=monitor()&&monitor().state?monitor().state():{power:true,source:'live'},waiting=host.getPlayback()!=='playing';
          all('[data-room-led]',indicators).forEach(function(led){var key=led.getAttribute('data-room-led'),r=ip[key];if(!r)return;
            led.style.left=r[0]/tallyInfo.width*100+'%';led.style.top=r[1]/tallyInfo.height*100+'%';led.style.width=r[2]/tallyInfo.width*100+'%';led.style.height=r[3]/tallyInfo.height*100+'%';
            led.setAttribute('data-on',String(key==='power'?ms.power:key==='standby'?!ms.power||waiting&&ms.source==='live':ms.power&&ms.source==='live'&&host.getPlayback()==='error'));
          });
        }
      }
      if(fx)fx.hidden=!active;if(frame){frame.hidden=!active||cfg.pack==='clean'||host.guideOpen();frame.setAttribute('aria-hidden',active&&(cfg.pack==='pvm20'||bkmVisible)&&!host.guideOpen()?'false':'true')}
      if(!active||!v)return;
      var rect=v.getBoundingClientRect(),pl=host.getPlayer().getBoundingClientRect();
      if(fx){fx.style.left=(rect.left-pl.left)+'px';fx.style.top=(rect.top-pl.top)+'px';fx.style.width=rect.width+'px';fx.style.height=rect.height+'px';fx.className='crt-effects crt-mask-'+cfg.mask+(classicPack(cfg.pack)||cfg.pack==='kv29'?' crt-effect-'+cfg.pack:'');
        fx.style.borderRadius=v.style.borderRadius||'';fx.style.clipPath=v.style.clipPath||'';fx.style.webkitClipPath=v.style.webkitClipPath||'';fx.style.setProperty('--crt-opacity',cfg.intensity/100);fx.style.setProperty('--crt-pitch',cfg.pitch+'px');fx.style.setProperty('--crt-half',cfg.pitch/2+'px');
        fx.style.setProperty('--crt-grid-opacity',cfg.mask==='off'?0:Math.min(.09,cfg.intensity/100*.3));
      }
      if(frame){frame.className='crt-frame crt-pack-'+cfg.pack+' crt-mode-'+cfg.mode;frame.setAttribute('data-crt-photo',String(photoPack(cfg.pack)));
        var w=root.innerWidth||1280,h=root.innerHeight||720;var mon=monitor();edges(classicPack(cfg.pack)&&mon&&mon.maskEnabled&&mon.maskEnabled()?frameRect(cfg.pack,'classic',w,h):{left:rect.left-pl.left,top:rect.top-pl.top,width:rect.width,height:rect.height},w,h);
      }
      var tally=node('crttally');if(tally){var live=host.getPlayback()==='playing';tally.className='crt-tally '+(live?'is-live':'is-standby');tally.setAttribute('aria-label',live?'Tally vert : lecture en cours':'Tally rouge : signal en attente')}
      var label=node('crtlabel');if(label)label.textContent=preset(cfg.pack).label;
      var modeLabel=node('crtmodelabel');if(modeLabel)modeLabel.textContent=cfg.mode==='wide'?'16:9':'4:3';
      var input=node('crtinputname');if(input)input.textContent=cfg.pack==='regie'?cfg.input:cfg.pack==='bvm24'?'HD / SD-SDI':cfg.pack==='bvm32'?'MASTER HD · BKM-10R':cfg.pack==='pvm20'?'RGB / SYNC':cfg.pack==='bvm20'?'BROADCAST MASTER':cfg.pack==='kv29'?'TRINITRON · SALON 90s':'STUDIO';
      if(monitor())monitor().sync();
    }
    function layout(){
      if(!host.playerOpen()){restoreGeometry();sync();return}
      if(host.guideOpen()){var gv=host.getVideo();if(gv&&geometry){gv.style.clipPath=geometry.clipPath||'';gv.style.webkitClipPath=geometry.webkitClipPath||''}sync();return}
      if(legacy()||cfg.pack==='off'){restoreGeometry();sync();return}
      var v=host.getVideo();if(!geometry)geometry=capture(geometryKeys);
      var r=frameRect(cfg.pack,cfg.mode,root.innerWidth,root.innerHeight);if(monitor())r=monitor().adjusted(r);
      var masked=monitor()&&monitor().maskEnabled&&monitor().maskEnabled();
      v.style.position='absolute';v.style.left=r.left+'px';v.style.top=r.top+'px';v.style.width=r.width+'px';v.style.height=r.height+'px';v.style.borderRadius=masked?'0':cfg.pack==='broadcast21'||cfg.pack==='sonyroom'||cfg.pack==='kv29'||cfg.pack==='sonyrack'||rgbPack(cfg.pack)?photoInfo(cfg.pack).screenRadius:cfg.pack==='clean'?'0':classicPack(cfg.pack)?'14px':'3px';var clipping=photoClip(cfg.pack,r,root.innerWidth,root.innerHeight,masked,cfg.mode);v.style.clipPath=clipping||(geometry.clipPath||'');v.style.webkitClipPath=clipping||(geometry.webkitClipPath||'');sync();
    }
    function updateUI(){
      if(rgb)rgb.sync();
      all('[data-crt-pack]').forEach(function(el){var on=el.getAttribute('data-crt-pack')===cfg.pack;el.setAttribute('aria-pressed',String(on));el.classList.toggle('on',on)});
      all('[data-crt-mode]').forEach(function(el){var on=el.getAttribute('data-crt-mode')===cfg.mode;el.setAttribute('aria-pressed',String(on));el.classList.toggle('on',on);el.disabled=legacy()||cfg.pack==='off'});
      var intensity=node('crtintensity');if(intensity)intensity.textContent=cfg.intensity+' %';
      var current=node('crtcurrent');if(current)current.textContent=preset(cfg.pack).name;
      var status=node('crtstatus');if(status)status.textContent=legacy()?'Premier cadre conservé : ses réglages Image restent indépendants.':cfg.pack==='off'?'Affichage natif : cadre et filtres désactivés.':((cfg.pack==='pvmwood'||cfg.pack==='sonyrack'||rgbPack(cfg.pack))&&cfg.mask==='aperture'?'Profil Trinitron · grille verticale RGB · ':'')+'Scanlines '+cfg.pitch+' px · '+cfg.intensity+' % · '+(cfg.mode==='wide'?'16:9 plein écran':'4:3 centré')+(classicPack(cfg.pack)?' · esprit du cadre original':'')+(photoPack(cfg.pack)?(cfg.pack==='kv29'?' · inspiration KV-29X5':' · cadre photo')+' · commandes actives via Image · B':'')+' · simulation CSS';
      all('[data-crt-photo-group]').forEach(function(el){el.hidden=!photoPack(cfg.pack)});
      all('[data-crt-bkm-group]').forEach(function(el){el.hidden=cfg.pack!=='bvm20'});
      all('[data-crt-bkm-model]').forEach(function(el){var on=el.getAttribute('data-crt-bkm-model')===bkm.model;el.setAttribute('aria-pressed',String(on));el.classList.toggle('on',on)});
      all('[data-crt-action]').forEach(function(el){var a=el.getAttribute('data-crt-action'),on=a==='pitch2'?cfg.pitch===2:a==='pitch3'?cfg.pitch===3:a==='tone'?cfg.tone:a.indexOf('input-')===0?cfg.input===({'input-sdi1':'SDI 1','input-sdi2':'SDI 2','input-hdmi':'HDMI','input-rgb':'RGB'}[a]):false;
        if(a==='bezel'){
          var mon=monitor();el.hidden=!bezelInfo(cfg.pack);
          on=!!(mon&&!el.hidden&&mon.state().bezelMask);el.textContent=(cfg.pack==='sonyroom'?'Insert BVM '+(cfg.mode==='classic'?'4:3':'16:9'):'Masque 16:9')+' · '+(on?'ON':'OFF');
          el.disabled=!mon||!host.playerOpen();
        }
        if(a==='mask')el.textContent='Grille : '+({aperture:'Trinitron',shadow:'Shadow Mask',off:'OFF'}[cfg.mask]);
        if(a==='tone')el.textContent='Profil couleur : '+(cfg.tone?'ON':'OFF');
        if(a!=='close'&&a!=='less'&&a!=='more'&&a!=='mask'){el.setAttribute('aria-pressed',String(on));el.classList.toggle('on',on)}
        if(a==='less'||a==='more'||a==='mask'||a==='pitch2'||a==='pitch3'||a==='tone')el.disabled=legacy()||cfg.pack==='off';
        if(a.indexOf('input-')===0)el.disabled=cfg.pack!=='regie';
      });
      all('[data-crt-studio-group]').forEach(function(el){el.hidden=cfg.pack!=='pvm20'});
      all('[data-crt-studio]').forEach(function(el){var k=el.getAttribute('data-crt-studio');if(studio[k]!==undefined)el.value=studio[k];el.disabled=cfg.pack!=='pvm20'});
      all('[data-crt-studio-value]').forEach(function(el){var k=el.getAttribute('data-crt-studio-value');if(studio[k]!==undefined)el.textContent=studio[k]+(k==='phase'?'°':' %')});
      all('[data-crt-knob]').forEach(function(el){var k=el.getAttribute('data-crt-knob'),range=k==='phase'?[-45,45]:k==='chroma'?[0,200]:[40,160];if(studio[k]!==undefined)el.style.transform='rotate('+((studio[k]-range[0])/(range[1]-range[0])*270-135)+'deg)'});
      all('[data-crt-studio-step],[data-crt-studio-reset]').forEach(function(el){el.disabled=cfg.pack!=='pvm20'});
      all('[data-crt-open]').forEach(function(el){el.setAttribute('aria-expanded',String(menuOpen));el.setAttribute('aria-controls','crtmenu')});
    }
    function apply(){
      var v=host.getVideo(),active=host.playerOpen()&&!legacy()&&cfg.pack!=='off';
      if(active){if(!image)image=capture(imageKeys);var f=cfg.tone?preset(cfg.pack).filter:'';
        if(cfg.pack==='pvm20'&&cfg.tone)f+=' hue-rotate('+studio.phase+'deg) saturate('+(studio.chroma/100)+') brightness('+(studio.bright/100)+')';
        var mon=monitor(),controlled=mon&&photoPack(cfg.pack);if(controlled){var mf=mon.filter();f+=(f?' ':'')+mf}
        v.style.filter=f?(image.filter?image.filter+' ':'')+f:image.filter;v.style.transform=controlled?mon.transform():image.transform;v.style.visibility=controlled?mon.visibility():image.visibility;v.style.objectFit='contain';
      }else restoreImage();
      sync();updateUI();if(monitor())monitor().apply();
    }
    function set(key,value){
      if(!Object.prototype.hasOwnProperty.call(cfg,key))return;
      if(key==='pack'&&['broadcast21','sonyrackrgbsalon','sonyroom','off'].indexOf(value)<0)return;
      var out=state();out[key]=value;
      if(key==='pack'&&value!==cfg.pack){if(monitor())monitor().release();restoreImage();studioDrag=null;out.mask=preset(value).mask;if(classicPack(value)||photoPack(value)){out.intensity=preset(value).intensity;out.pitch=preset(value).pitch;out.mode=preset(value).defaultMode||'classic'}}
      cfg=normalize(out);if(key==='pack')ensureTrinitronProfile();host.save('mkt.crtPacks',state());host.cancelNumber();host.refresh();updateUI();
    }
    function setStudio(key,value){if(!Object.prototype.hasOwnProperty.call(studio,key))return;var out=studioState();out[key]=value;studio=normalizeStudio(out);host.save('mkt.crtStudio',studioState());host.cancelNumber();host.refresh();updateUI()}
    function resetStudio(){studio=normalizeStudio(null);host.save('mkt.crtStudio',studioState());host.cancelNumber();host.refresh();updateUI()}
    function setBkm(model){if(['bkm10','bkm15','off'].indexOf(model)<0)return;bkm=normalizeBkm({model:model});host.save('mkt.bkmPanel',copy(bkm));host.cancelNumber();host.refresh();updateUI()}
    function validFocus(el){return el&&doc.body.contains(el)&&!(el.closest&&el.closest('[hidden]'))}
    function open(){
      var menu=node('crtmenu');if(!menu)return;host.cancelNumber();studioDrag=null;previousFocus=doc.activeElement;menuOpen=true;menu.hidden=false;menu.setAttribute('aria-hidden','false');updateUI();
      if(monitor())monitor().sync();
      var selected=all('[data-crt-pack]',menu).filter(function(el){return el.getAttribute('data-crt-pack')===cfg.pack})[0];if(selected){selected.focus({preventScroll:true});var card=menu.querySelector('.crt-menu-card');if(card){var sr=selected.getBoundingClientRect(),cr=card.getBoundingClientRect();if(sr.top<cr.top)card.scrollTop-=cr.top-sr.top+12;else if(sr.bottom>cr.bottom)card.scrollTop+=sr.bottom-cr.bottom+12}}
    }
    function close(){
      var menu=node('crtmenu');if(!menu)return;menuOpen=false;menu.hidden=true;menu.setAttribute('aria-hidden','true');host.cancelNumber();updateUI();
      if(monitor())monitor().sync();
      var target=validFocus(previousFocus)?previousFocus:host.guideOpen()?node('plguide'):host.playerOpen()?host.getPlayer():node('screens');
      if(target&&target.focus)target.focus({preventScroll:true});previousFocus=null;
    }
    function click(target){
      var el=target&&target.closest?target.closest('[data-crt-open],[data-crt-pack],[data-crt-mode],[data-crt-action],[data-crt-studio-reset],[data-crt-studio-step],[data-crt-bkm-model],[data-crt-bkm-action],[data-crt-rgb-mode],[data-crt-rgb-color],[data-crt-rgb-speed]'):null;if(!el)return false;
      if(el.disabled)return true;if(el.hasAttribute('data-crt-open')){if(!menuOpen)open();return true}
      if(el.hasAttribute('data-crt-bkm-model')){if(menuOpen&&node('crtmenu').contains(el)&&cfg.pack==='bvm20')setBkm(el.getAttribute('data-crt-bkm-model'));return true}
      if(el.hasAttribute('data-crt-bkm-action')){
        if(menuOpen||cfg.pack!=='bvm20'||bkm.model==='off'||!host.playerOpen()||host.guideOpen())return true;
        var ba=el.getAttribute('data-crt-bkm-action');if(ba==='wide'||ba==='classic')set('mode',ba);else if(ba==='less'||ba==='more')set('intensity',cfg.intensity+(ba==='less'?-1:1));else if(ba==='scan')set('intensity',cfg.intensity>0?0:25);else if(ba.indexOf('input-')===0&&{'input-sdi1':1,'input-sdi2':1,'input-rgb':1}[ba])set('input',{'input-sdi1':'SDI 1','input-sdi2':'SDI 2','input-rgb':'RGB'}[ba]);return true;
      }
      if(el.hasAttribute('data-crt-studio-reset')||el.hasAttribute('data-crt-studio-step')){
        if(cfg.pack!=='pvm20'||menuOpen&&!node('crtmenu').contains(el)||!menuOpen&&(!host.playerOpen()||host.guideOpen()))return true;
        if(el.hasAttribute('data-crt-studio-reset'))resetStudio();else{var m=/^(phase|chroma|bright):(-?\d+)$/.exec(el.getAttribute('data-crt-studio-step')||'');if(m)setStudio(m[1],studio[m[1]]+Number(m[2]))}return true;
      }
      if(!menuOpen||!node('crtmenu').contains(el))return true;
      if(rgb&&rgbPack(cfg.pack)&&(el.hasAttribute('data-crt-rgb-mode')||el.hasAttribute('data-crt-rgb-color')||el.hasAttribute('data-crt-rgb-speed'))){
        var rgbKind=el.hasAttribute('data-crt-rgb-mode')?'mode':el.hasAttribute('data-crt-rgb-color')?'color':'speed';
        host.cancelNumber();rgb.select(rgbKind,el.getAttribute('data-crt-rgb-'+rgbKind));return true;
      }
      if(el.hasAttribute('data-crt-pack'))set('pack',el.getAttribute('data-crt-pack'));
      else if(el.hasAttribute('data-crt-mode'))set('mode',el.getAttribute('data-crt-mode'));
      else {var a=el.getAttribute('data-crt-action');if(a==='close')close();else if(a==='less'||a==='more')set('intensity',cfg.intensity+(a==='less'?-1:1));
        else if(a==='pitch2'||a==='pitch3')set('pitch',a==='pitch2'?2:3);else if(a==='mask'){var masks=['aperture','shadow','off'];set('mask',masks[(masks.indexOf(cfg.mask)+1)%3])}
        else if(a==='bezel'&&bezelInfo(cfg.pack)&&monitor())monitor().set('bezelMask',!monitor().state().bezelMask);
        else if(a==='tone')set('tone',!cfg.tone);else if(a.indexOf('input-')===0)set('input',{'input-sdi1':'SDI 1','input-sdi2':'SDI 2','input-hdmi':'HDMI','input-rgb':'RGB'}[a]);
      }return true;
    }
    function handleKey(e){
      var key=host.keyName(e),ae=doc.activeElement,field=ae&&(/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)||ae.isContentEditable);
      if(!menuOpen){if((key==='p'||key==='P')&&!field&&!e.ctrlKey&&!e.altKey&&!e.metaKey){host.consumeKey(e);if(!e.repeat)open();return true}return false}
      host.consumeKey(e);if(e.ctrlKey||e.altKey||e.metaKey)return true;
      if(host.isGreen(e)||host.isBack(e)){if(!e.repeat)close();return true}
      var menu=node('crtmenu');
      if(key==='Tab'){
        var buttons=all('button',menu).filter(function(el){return !el.disabled&&el.offsetWidth>0&&el.offsetHeight>0}),at=buttons.indexOf(ae);
        if(buttons.length)buttons[(at+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus({preventScroll:true});return true;
      }
      if(key==='Enter'||key===' '){if(!e.repeat&&ae&&ae.tagName==='BUTTON'&&menu.contains(ae)&&!ae.disabled)click(ae);return true}
      var direction={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'}[key];if(direction)host.move(direction,menu);return true;
    }
    if(doc.addEventListener)doc.addEventListener('mousedown',function(e){var knob=e.target&&e.target.closest&&e.target.closest('[data-crt-knob]');if(!knob||cfg.pack!=='pvm20'||!host.playerOpen()||host.guideOpen()||menuOpen)return;e.preventDefault();host.cancelNumber();var key=knob.getAttribute('data-crt-knob');studioDrag={key:key,y:e.clientY,value:studio[key]}});
    if(root.addEventListener){root.addEventListener('mousemove',function(e){if(studioDrag&&cfg.pack==='pvm20'&&host.playerOpen()&&!host.guideOpen()&&!menuOpen)setStudio(studioDrag.key,studioDrag.value+(studioDrag.y-e.clientY)*.7)});root.addEventListener('mouseup',function(){studioDrag=null});root.addEventListener('blur',function(){studioDrag=null})}
    if(!storedPacks||storedPacks.pack!==cfg.pack)host.save('mkt.crtPacks',state());
    updateUI();
    return {legacy:legacy,state:state,studioState:studioState,setStudio:setStudio,bkmState:function(){return copy(bkm)},setBkm:setBkm,set:set,layout:layout,fit:fit,apply:apply,restoreGeometry:restoreGeometry,restoreImage:restoreImage,open:open,close:close,handleKey:handleKey,click:click,isOpen:function(){return menuOpen},sync:sync,rgbSet:function(kind,value){if(!rgb||cfg.pack!=='sonyrackrgbsalon'||!host.playerOpen()||host.guideOpen())return false;host.cancelNumber();rgb.select(kind,value);return true},rgbSync:function(){if(rgb)rgb.sync()}};
  }
  root.CrtPacks={create:create,normalize:normalize,normalizeStudio:normalizeStudio,normalizeBkm:normalizeBkm,signalState:signalState,catalog:catalog,presets:catalog,frameRect:frameRect,photoPack:photoPack,photoRect:photoRect,photoInfo:photoInfo,photoClip:photoClip,photoMaskRect:photoMaskRect,bezelInfo:bezelInfo,maskCanvasRect:maskCanvasRect,maskOuterClip:maskOuterClip};
})(window);
