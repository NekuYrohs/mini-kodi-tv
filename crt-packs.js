/* Mini Kodi TV — Packs additionnels, sans remplacement du BVM historique. */
(function (root) {
  'use strict';
  var catalog = [
    {id:'legacy',name:'BVM original · cadre et potentiomètres',label:'Cadre BVM original',mask:'aperture',filter:''},
    {id:'off',name:'OFF (Natif)',label:'Affichage natif',mask:'off',filter:''},
    {id:'bvm32',name:'Sony BVM-D32E1WE · 32″ Master HD',label:'BVM-D32E1WE / HR TRINITRON',mask:'aperture',filter:'contrast(1.03) saturate(1.02)'},
    {id:'bvm24',name:'Sony BVM-D24E1WE · 24″ Broadcast',label:'BVM-D24E1WE / HD · SD-SDI',mask:'aperture',filter:'contrast(1.02) saturate(.98)'},
    {id:'regie',name:'Sony Trimaster / JVC DT-V24G1 · Régie',label:'TRIMASTER / DT-V24G1 · BROADCAST',mask:'shadow',filter:'contrast(1.02) saturate(1.01)'},
    {id:'megaview',name:'Mitsubishi Megaview AM-4201R · 42″',label:'MEGAVIEW AM-4201R / DIAMONDTRON',mask:'aperture',filter:'brightness(1.04) contrast(1.04) saturate(1.04)'},
    {id:'clean',name:'Clean Scanlines 55″ Pro · sans cadre',label:'CLEAN SCANLINES 55″ PRO',mask:'aperture',filter:''},
    {id:'bvm20',name:'Sony BVM-20F1E · Broadcast Master',label:'SONY BVM-20F1E / HR TRINITRON',mask:'aperture',filter:'contrast(1.04) saturate(1.02)',intensity:25,pitch:2},
    {id:'pvm20',name:'Sony PVM-20L5 · Studio RGB',label:'SONY PVM-20L5 / STUDIO RGB',mask:'aperture',filter:'contrast(1.02)',intensity:30,pitch:3},
    {id:'kv29',name:'Sony Trinitron KV-29 · Salon 90s',label:'SONY TRINITRON / KV-29 · 90s',mask:'aperture',filter:'contrast(1.03) saturate(1.03)',intensity:25,pitch:3},
    {id:'bvm1310',name:'Sony BVM-1310 · PNG Standard fourni',label:'SONY BVM-1310 / LOONY555 · STANDARD',mask:'aperture',filter:'',intensity:25,pitch:2},
    {id:'bvm1310slim',name:'Sony BVM-1310 · PNG Slimframe fourni',label:'SONY BVM-1310 / LOONY555 · SLIMFRAME',mask:'aperture',filter:'',intensity:25,pitch:2},
    {"id":"bvm20f1","name":"Sony BVM-20F1E · Réalisme interactif","label":"BVM-20F1E / HR TRINITRON · ADAPTATION","mask":"aperture","filter":"","intensity":25,"pitch":2,"defaultMode":"wide"},
    {"id":"pvm2950","name":"Sony PVM-2950QM — face studio","label":"Sony PVM-2950QM — face studio","mask":"aperture","filter":"","intensity":25,"pitch":2,"defaultMode":"classic"},
    {"id":"pvm2950ears","name":"Sony PVM-2950QM — oreilles de rack","label":"Sony PVM-2950QM — oreilles de rack","mask":"aperture","filter":"","intensity":25,"pitch":2,"defaultMode":"classic"},
    {"id":"pvmphoto20","name":"Sony PVM 20 — face studio","label":"Sony PVM 20 — face studio","mask":"aperture","filter":"","intensity":25,"pitch":2,"defaultMode":"classic"},
    {"id":"pvmwooddark","name":"Sony PVM — photo sombre, décor conservé","label":"Sony PVM — photo sombre, décor conservé","mask":"aperture","filter":"","intensity":25,"pitch":2,"defaultMode":"classic"},
    {"id":"pvmwood","name":"Sony PVM — photo sur table en bois","label":"Sony PVM — photo sur table en bois","mask":"aperture","filter":"","intensity":25,"pitch":2,"defaultMode":"classic"},
    {"id":"nesretro","name":"Sony CRT — photo avec Nintendo NES","label":"Sony CRT — photo avec Nintendo NES","mask":"aperture","filter":"","intensity":25,"pitch":2,"defaultMode":"classic"},
    {"id":"pvmneutral","name":"Sony PVM — photo neutre","label":"Sony PVM — photo neutre","mask":"aperture","filter":"","intensity":25,"pitch":2,"defaultMode":"classic"},
    {"id":"bvm20mask","name":"BVM20MASKF — masque fourni","label":"BVM20MASKF — masque fourni","mask":"aperture","filter":"","intensity":25,"pitch":2,"defaultMode":"wide"}
    ,{"id":"broadcast21","name":"Sony Broadcast · 21″ HR Trinitron","label":"SONY HR TRINITRON · 21″ FOURNI","mask":"aperture","filter":"","intensity":25,"pitch":2,"defaultMode":"classic"}
  ];
  function preset(id){for(var i=0;i<catalog.length;i++)if(catalog[i].id===id)return catalog[i];return catalog[0]}
  function classicPack(id){return id==='bvm20'||id==='pvm20'||id==='kv29'}
  var photos={"bvm1310":{"width":1920,"height":1080,"opening":[261,65,1402,942],"src":"assets/crt-overlays/sony-bvm1310/Sony-BVM-1310_Overlay_Standard.png","hotspots":[{"action":"power","x":92.8,"y":11.3,"width":2.4,"height":3.4,"label":"POWER : image et son"},{"action":"mono","x":94.8,"y":31.3,"width":2.4,"height":3.4,"label":"Mono"},{"action":"blue","x":4.6,"y":69.7,"width":2.4,"height":3.4,"label":"Blue Only"},{"action":"underscan","x":4.6,"y":34.9,"width":2.4,"height":3.4,"label":"Underscan"},{"action":"scan","x":4.6,"y":40.3,"width":2.4,"height":3.4,"label":"Scanlines"},{"action":"format","x":4.6,"y":45.0,"width":2.4,"height":3.4,"label":"Format 4:3 / 16:9"},{"action":"settings","x":4.6,"y":25.1,"width":2.4,"height":3.4,"label":"Pupitre Image · B"},{"key":"contrast","x":90.4,"y":43.9,"width":5,"height":7.4,"label":"Contrast"},{"key":"bright","x":90.4,"y":54.099999999999994,"width":5,"height":7.4,"label":"Brightness"},{"key":"chroma","x":90.4,"y":64.0,"width":5,"height":7.4,"label":"Chroma"},{"key":"phase","x":90.4,"y":73.89999999999999,"width":5,"height":7.4,"label":"Phase"}]},"bvm1310slim":{"width":1920,"height":1080,"opening":[261,26,1402,1019],"src":"assets/crt-overlays/sony-bvm1310/Sony-BVM-1310_Overlay_Slimframe.png","hotspots":[{"action":"power","x":92.8,"y":11.3,"width":2.4,"height":3.4,"label":"POWER : image et son"},{"action":"mono","x":94.8,"y":31.3,"width":2.4,"height":3.4,"label":"Mono"},{"action":"blue","x":4.6,"y":69.7,"width":2.4,"height":3.4,"label":"Blue Only"},{"action":"underscan","x":4.6,"y":34.9,"width":2.4,"height":3.4,"label":"Underscan"},{"action":"scan","x":4.6,"y":40.3,"width":2.4,"height":3.4,"label":"Scanlines"},{"action":"format","x":4.6,"y":45.0,"width":2.4,"height":3.4,"label":"Format 4:3 / 16:9"},{"action":"settings","x":4.6,"y":25.1,"width":2.4,"height":3.4,"label":"Pupitre Image · B"},{"key":"contrast","x":90.4,"y":43.9,"width":5,"height":7.4,"label":"Contrast"},{"key":"bright","x":90.4,"y":54.099999999999994,"width":5,"height":7.4,"label":"Brightness"},{"key":"chroma","x":90.4,"y":64.0,"width":5,"height":7.4,"label":"Chroma"},{"key":"phase","x":90.4,"y":73.89999999999999,"width":5,"height":7.4,"label":"Phase"}]},"bvm20f1":{"width":1920,"height":1080,"opening":[363,208,1193,540],"src":"assets/crt-overlays/bvm20f1-generated/bvm20f1.png","hotspots":[{"action":"wide","x":15.980113636363635,"y":83.71212121212122,"width":2.272727272727273,"height":3.535353535353535,"label":"Format 16:9"},{"action":"scan","x":19.211647727272727,"y":83.71212121212122,"width":2.272727272727273,"height":3.535353535353535,"label":"Scanlines"},{"action":"underscan","x":22.443181818181817,"y":83.71212121212122,"width":2.272727272727273,"height":3.535353535353535,"label":"Underscan"},{"action":"hv","x":25.603693181818183,"y":83.71212121212122,"width":2.272727272727273,"height":3.535353535353535,"label":"H/V Delay"},{"action":"classic","x":15.980113636363635,"y":90.40404040404042,"width":2.272727272727273,"height":3.535353535353535,"label":"Format 4:3"},{"action":"blue","x":19.211647727272727,"y":90.40404040404042,"width":2.272727272727273,"height":3.535353535353535,"label":"Blue Only"},{"action":"mono","x":22.443181818181817,"y":90.40404040404042,"width":2.272727272727273,"height":3.535353535353535,"label":"Mono"},{"action":"source-smpte","x":25.603693181818183,"y":90.40404040404042,"width":2.272727272727273,"height":3.535353535353535,"label":"Mire SMPTE"},{"action":"power","x":80.61079545454545,"y":86.80555555555556,"width":2.272727272727273,"height":3.535353535353535,"label":"POWER : image et son"},{"action":"settings","x":69.17613636363636,"y":89.77272727272727,"width":2.272727272727273,"height":3.535353535353535,"label":"Pupitre Image · B"},{"key":"phase","x":35.86647727272727,"y":84.59595959595958,"width":4.261363636363636,"height":7.575757575757576,"label":"Phase"},{"key":"chroma","x":42.96875,"y":84.59595959595958,"width":4.261363636363636,"height":7.575757575757576,"label":"Chroma"},{"key":"bright","x":50.07102272727273,"y":84.59595959595958,"width":4.261363636363636,"height":7.575757575757576,"label":"Brightness"},{"key":"contrast","x":57.35085227272727,"y":84.59595959595958,"width":4.261363636363636,"height":7.575757575757576,"label":"Contrast"}]},"pvm2950":{"width":1920,"height":1613,"opening":[254,324,1412,1059],"src":"assets/crt-overlays/sony-user-20261204/pvm2950.png","hotspots":[{"action":"power","x":92.91666666666667,"y":23.186608803471792,"width":3.3333333333333335,"height":3.47179169249845,"label":"POWER"},{"action":"settings","x":91.66666666666666,"y":31.61810291382517,"width":6.041666666666667,"height":5.951642901425915,"label":"CONTROL"}]},"pvm2950ears":{"width":1920,"height":1198,"opening":[436,241,1048,786],"src":"assets/crt-overlays/sony-user-20261204/pvm2950ears.png","hotspots":[{"action":"power","x":81.875,"y":22.871452420701168,"width":3.3333333333333335,"height":4.674457429048414,"label":"POWER"},{"action":"settings","x":81.14583333333333,"y":32.053422370617696,"width":5.625,"height":7.345575959933222,"label":"CONTROL"}]},"pvmphoto20":{"width":1920,"height":1867,"opening":[272,374,1384,1038],"src":"assets/crt-overlays/sony-user-20261204/pvmphoto20.png","hotspots":[{"action":"settings","x":40.10416666666667,"y":88.26995179432244,"width":46.875,"height":7.070166041778254,"label":"CONTROL"}]},"pvmwooddark":{"width":1366,"height":768,"opening":[342,104,680,510],"src":"assets/crt-overlays/sony-user-20261204/pvmwooddark.png","hotspots":[{"action":"settings","x":21.96193265007321,"y":94.66145833333334,"width":57.10102489019033,"height":5.338541666666666,"label":"CONTROL"}]},"pvmwood":{"width":1920,"height":1080,"opening":[483,78,948,711],"src":"assets/crt-overlays/sony-user-20261204/pvmwood.png","hotspots":[{"action":"settings","x":23.4375,"y":87.96296296296296,"width":54.166666666666664,"height":8.333333333333332,"label":"CONTROL"}]},"nesretro":{"width":1920,"height":1080,"opening":[495,178,712,534],"src":"assets/crt-overlays/sony-user-20261204/nesretro.png","hotspots":[{"action":"settings","x":66.66666666666666,"y":16.666666666666664,"width":10.9375,"height":15.74074074074074,"label":"CONTROL"},{"action":"power","x":73.95833333333334,"y":66.85185185185185,"width":4.166666666666666,"height":5.555555555555555,"label":"POWER"}]},"pvmneutral":{"width":1920,"height":1080,"opening":[518,207,888,666],"src":"assets/crt-overlays/sony-user-20261204/pvmneutral.png","hotspots":[{"action":"settings","x":38.02083333333333,"y":97.03703703703704,"width":31.770833333333332,"height":2.9629629629629632,"label":"CONTROL"}]},"bvm20mask":{"width":1200,"height":900,"opening":[296,291,592,333],"src":"assets/crt-overlays/sony-user-20261204/bvm20mask.png","hotspots":[{"action":"settings","x":35.833333333333336,"y":90.55555555555556,"width":28.333333333333332,"height":5.555555555555555,"label":"Pupitre Image · B"}]}};
  photos.broadcast21={"width":1672,"height":941,"opening":[403,100,876,617],"hotspots":[{"id":"button-upper-01","kind":"button","x":28.4689,"y":87.247609,"width":1.375598,"height":2.656748,"label":"R · simulation DIRECT (flux courant)","rectPixels":[476,821,23,25],"centerPixels":[487.5,833.5],"positionMethod":"connected-components","physicalLabel":"Touche haute 1 (de gauche à droite)","action":"source-live"},{"id":"button-upper-02","kind":"button","x":30.562201,"y":87.247609,"width":1.375598,"height":2.656748,"label":"G · simulation MIRE SMPTE locale","rectPixels":[511,821,23,25],"centerPixels":[522.5,833.5],"positionMethod":"connected-components","physicalLabel":"Touche haute 2 (de gauche à droite)","action":"source-smpte"},{"id":"button-upper-03","kind":"button","x":32.655502,"y":87.247609,"width":1.375598,"height":2.656748,"label":"MASQUE 16:9 · activer/désactiver le biseau BVM adapté","rectPixels":[546,821,23,25],"centerPixels":[557.5,833.5],"positionMethod":"connected-components","physicalLabel":"Touche haute 3 (de gauche à droite)","action":"mask"},{"id":"button-upper-04","kind":"button","x":34.748804,"y":87.353879,"width":1.375598,"height":2.550478,"label":"Format 16:9","rectPixels":[581,822,23,24],"centerPixels":[592.5,834.0],"positionMethod":"connected-components","physicalLabel":"Touche haute 4 (de gauche à droite)","action":"wide"},{"id":"button-upper-05","kind":"button","x":37.021531,"y":87.247609,"width":1.435407,"height":2.656748,"label":"Format 4:3","rectPixels":[619,821,24,25],"centerPixels":[631.0,833.5],"positionMethod":"connected-components","physicalLabel":"Touche haute 5 (de gauche à droite)","action":"classic"},{"id":"button-upper-06","kind":"button","x":39.174641,"y":87.247609,"width":1.375598,"height":2.656748,"label":"Activer/désactiver les scanlines","rectPixels":[655,821,23,25],"centerPixels":[666.5,833.5],"positionMethod":"connected-components","physicalLabel":"Touche haute 6 (de gauche à droite)","action":"scan"},{"id":"button-upper-07","kind":"button","x":41.686603,"y":87.247609,"width":1.435407,"height":2.656748,"label":"UNDERSCAN · simulation","rectPixels":[697,821,24,25],"centerPixels":[709.0,833.5],"positionMethod":"connected-components","physicalLabel":"Touche haute 7 (de gauche à droite)","action":"underscan"},{"id":"button-upper-08","kind":"button","x":44.318182,"y":87.247609,"width":1.375598,"height":2.656748,"label":"SELECT · basculer 4:3 / 16:9","rectPixels":[741,821,23,25],"centerPixels":[752.5,833.5],"positionMethod":"connected-components","physicalLabel":"Touche haute 8 (de gauche à droite)","action":"format"},{"id":"button-upper-09","kind":"button","x":47.069378,"y":87.353879,"width":2.15311,"height":2.550478,"label":"MENU · ouvrir le pupitre Image","rectPixels":[787,822,36,24],"centerPixels":[805.0,834.0],"positionMethod":"connected-components","physicalLabel":"Touche haute 9 (de gauche à droite)","action":"settings"},{"id":"button-lower-01","kind":"button","x":28.409091,"y":91.604676,"width":1.435407,"height":2.656748,"label":"H/V DELAY · simulation","rectPixels":[475,862,24,25],"centerPixels":[487.0,874.5],"positionMethod":"connected-components","physicalLabel":"Touche basse 1 (de gauche à droite)","action":"hv"},{"id":"button-lower-02","kind":"button","x":30.502392,"y":91.604676,"width":1.435407,"height":2.656748,"label":"BLUE ONLY · simulation","rectPixels":[510,862,24,25],"centerPixels":[522.0,874.5],"positionMethod":"connected-components","physicalLabel":"Touche basse 2 (de gauche à droite)","action":"blue"},{"id":"button-lower-03","kind":"button","x":32.655502,"y":91.604676,"width":1.375598,"height":2.656748,"label":"MONO · simulation","rectPixels":[546,862,23,25],"centerPixels":[557.5,874.5],"positionMethod":"connected-components","physicalLabel":"Touche basse 3 (de gauche à droite)","action":"mono"},{"id":"button-lower-04","kind":"button","x":34.748804,"y":91.604676,"width":1.375598,"height":2.656748,"label":"Réinitialiser les réglages du pupitre","rectPixels":[581,862,23,25],"centerPixels":[592.5,874.5],"positionMethod":"connected-components","physicalLabel":"Touche basse 4 (de gauche à droite)","action":"reset"},{"id":"button-lower-05","kind":"button","x":37.021531,"y":91.604676,"width":1.375598,"height":2.656748,"label":"Basculer le format 4:3 / 16:9","rectPixels":[619,862,23,25],"centerPixels":[630.5,874.5],"positionMethod":"connected-components","physicalLabel":"Touche basse 5 (de gauche à droite)","action":"format"},{"id":"button-lower-06","kind":"button","x":39.114833,"y":91.604676,"width":1.435407,"height":2.656748,"label":"DIRECT · revenir au flux courant","rectPixels":[654,862,24,25],"centerPixels":[666.0,874.5],"positionMethod":"connected-components","physicalLabel":"Touche basse 6 (de gauche à droite)","action":"source-live"},{"id":"button-lower-07","kind":"button","x":41.686603,"y":91.604676,"width":1.435407,"height":2.656748,"label":"Ouvrir le pupitre Image","rectPixels":[697,862,24,25],"centerPixels":[709.0,874.5],"positionMethod":"connected-components","physicalLabel":"Touche basse 7 (de gauche à droite)","action":"settings"},{"id":"button-lower-08","kind":"button","x":44.318182,"y":91.604676,"width":1.375598,"height":2.656748,"label":"SELECT · basculer 4:3 / 16:9","rectPixels":[741,862,23,25],"centerPixels":[752.5,874.5],"positionMethod":"connected-components","physicalLabel":"Touche basse 8 (de gauche à droite)","action":"format"},{"id":"button-lower-09","kind":"button","x":47.069378,"y":91.604676,"width":2.15311,"height":2.656748,"label":"MENU · ouvrir le pupitre Image","rectPixels":[787,862,36,25],"centerPixels":[805.0,874.5],"positionMethod":"connected-components","physicalLabel":"Touche basse 9 (de gauche à droite)","action":"settings"},{"id":"large-left-control","kind":"dial-button","x":21.590909,"y":88.416578,"width":2.691388,"height":5.100956,"label":"Grande commande gauche · ouvrir le pupitre Image","rectPixels":[361,832,45,48],"centerPixels":[383.5,856.0],"positionMethod":"circle/edge estimate","physicalLabel":"Grande commande gauche","action":"settings"},{"id":"knob-aperture","kind":"knob","x":52.990431,"y":88.629118,"width":2.57177,"height":4.569607,"label":"APERTURE · réglage du contrôleur","rectPixels":[886,834,43,43],"centerPixels":[907.5,855.5],"positionMethod":"circle/edge estimate","physicalLabel":"APERTURE","key":"aperture"},{"id":"knob-bright","kind":"knob","x":57.117225,"y":88.629118,"width":2.57177,"height":4.569607,"label":"BRIGHT · réglage du contrôleur","rectPixels":[955,834,43,43],"centerPixels":[976.5,855.5],"positionMethod":"circle/edge estimate","physicalLabel":"BRIGHT","key":"bright"},{"id":"knob-chroma","kind":"knob","x":60.885167,"y":88.629118,"width":2.57177,"height":4.569607,"label":"CHROMA · réglage du contrôleur","rectPixels":[1018,834,43,43],"centerPixels":[1039.5,855.5],"positionMethod":"circle/edge estimate","physicalLabel":"CHROMA","key":"chroma"},{"id":"knob-phase","kind":"knob","x":64.593301,"y":88.629118,"width":2.57177,"height":4.569607,"label":"PHASE · réglage du contrôleur","rectPixels":[1080,834,43,43],"centerPixels":[1101.5,855.5],"positionMethod":"circle/edge estimate","physicalLabel":"PHASE","key":"phase"},{"id":"knob-contrast","kind":"knob","x":68.241627,"y":88.629118,"width":2.57177,"height":4.569607,"label":"CONTRAST · réglage du contrôleur","rectPixels":[1141,834,43,43],"centerPixels":[1162.5,855.5],"positionMethod":"circle/edge estimate","physicalLabel":"CONTRAST","key":"contrast"},{"id":"knob-volume","kind":"knob","x":71.710526,"y":88.735388,"width":2.57177,"height":4.569607,"label":"VOLUME · réglage du contrôleur","rectPixels":[1199,835,43,43],"centerPixels":[1220.5,856.5],"positionMethod":"circle/edge estimate","physicalLabel":"VOLUME","key":"volume"},{"id":"button-power","kind":"power","x":77.093301,"y":88.204038,"width":2.093301,"height":5.100956,"label":"POWER · couper/rétablir image et son sans déconnecter le flux","rectPixels":[1289,830,35,48],"centerPixels":[1306.5,854.0],"positionMethod":"circle/edge estimate","physicalLabel":"POWER","action":"power"},{"id":"button-rgb-a","kind":"round-button","x":26.315789,"y":87.566419,"width":1.196172,"height":2.125399,"rectPixels":[440,824,20,20],"centerPixels":[450.0,834.0],"action":"source-live","label":"RGB A · simulation DIRECT (flux courant, pas une vraie entrée)","physicalLabel":"RGB A","positionMethod":"visible-circle estimate during the single derivative inspection"},{"id":"button-line-b","kind":"round-button","x":26.315789,"y":91.817216,"width":1.196172,"height":2.125399,"rectPixels":[440,864,20,20],"centerPixels":[450.0,874.0],"action":"mask","label":"MASQUE 16:9 · activer/désactiver le biseau BVM adapté","physicalLabel":"LINE B","positionMethod":"visible-circle estimate during the single derivative inspection"}],"screenPathPixels":[[796,100],[922,100],[1057,103],[1163,107],[1263,113],[1270,114],[1274,118],[1275,123],[1277,168],[1278,237],[1278,641],[1276,700],[1273,705],[1253,707],[1164,711],[1011,715],[942,716],[734,716],[614,714],[506,711],[419,707],[411,706],[407,703],[406,701],[405,682],[403,579],[403,210],[404,160],[406,120],[407,118],[411,114],[489,109],[606,104],[726,101]],"src":"assets/crt-overlays/sony-broadcast21-user/broadcast21.png","screenRadius":"1.8% / 2.5%"};
  /* Insert opt-in, distinct de la grille RGB cfg.mask et du pack bvm20mask. */
  photos.broadcast21.bezelMask={"src":"assets/crt-overlays/sony-broadcast21-user/mask-16x9.png","aperturePixels":[425,175,832,468],"apertureRadius":8,"aperturePathPixels":[[1249.0,175.0],[1249.784137,175.038522],[1250.560723,175.153718],[1251.322277,175.344477],[1252.061467,175.608964],[1252.771174,175.94463],[1253.444562,176.348243],[1254.075146,176.815916],[1254.656854,177.343146],[1255.184084,177.924854],[1255.651757,178.555438],[1256.05537,179.228826],[1256.391036,179.938533],[1256.655523,180.677723],[1256.846282,181.439277],[1256.961478,182.215863],[1257.0,183.0],[1257.0,635.0],[1256.961478,635.784137],[1256.846282,636.560723],[1256.655523,637.322277],[1256.391036,638.061467],[1256.05537,638.771174],[1255.651757,639.444562],[1255.184084,640.075146],[1254.656854,640.656854],[1254.075146,641.184084],[1253.444562,641.651757],[1252.771174,642.05537],[1252.061467,642.391036],[1251.322277,642.655523],[1250.560723,642.846282],[1249.784137,642.961478],[1249.0,643.0],[433.0,643.0],[432.215863,642.961478],[431.439277,642.846282],[430.677723,642.655523],[429.938533,642.391036],[429.228826,642.05537],[428.555438,641.651757],[427.924854,641.184084],[427.343146,640.656854],[426.815916,640.075146],[426.348243,639.444562],[425.94463,638.771174],[425.608964,638.061467],[425.344477,637.322277],[425.153718,636.560723],[425.038522,635.784137],[425.0,635.0],[425.0,183.0],[425.038522,182.215863],[425.153718,181.439277],[425.344477,180.677723],[425.608964,179.938533],[425.94463,179.228826],[426.348243,178.555438],[426.815916,177.924854],[427.343146,177.343146],[427.924854,176.815916],[428.555438,176.348243],[429.228826,175.94463],[429.938533,175.608964],[430.677723,175.344477],[431.439277,175.153718],[432.215863,175.038522],[433.0,175.0]]};
  /* Insert noir généré pour le seul PVM bois : photo et pupitre quatre molettes conservés. */
  photos.pvmwood.bezelMask={"src":"assets/crt-overlays/pvmwood-black-mask/mask-16x9.png","aperturePixels":[507,180.375,900,506.25],"apertureRadius":8,"aperturePathPixels":[[1399.0,180.375],[1399.784137,180.413522],[1400.560723,180.528718],[1401.322277,180.719477],[1402.061467,180.983964],[1402.771174,181.31963],[1403.444562,181.723243],[1404.075146,182.190916],[1404.656854,182.718146],[1405.184084,183.299854],[1405.651757,183.930438],[1406.05537,184.603826],[1406.391036,185.313533],[1406.655523,186.052723],[1406.846282,186.814277],[1406.961478,187.590863],[1407.0,188.375],[1407.0,678.625],[1406.961478,679.409137],[1406.846282,680.185723],[1406.655523,680.947277],[1406.391036,681.686467],[1406.05537,682.396174],[1405.651757,683.069562],[1405.184084,683.700146],[1404.656854,684.281854],[1404.075146,684.809084],[1403.444562,685.276757],[1402.771174,685.68037],[1402.061467,686.016036],[1401.322277,686.280523],[1400.560723,686.471282],[1399.784137,686.586478],[1399.0,686.625],[515.0,686.625],[514.215863,686.586478],[513.439277,686.471282],[512.677723,686.280523],[511.938533,686.016036],[511.228826,685.68037],[510.555438,685.276757],[509.924854,684.809084],[509.343146,684.281854],[508.815916,683.700146],[508.348243,683.069562],[507.94463,682.396174],[507.608964,681.686467],[507.344477,680.947277],[507.153718,680.185723],[507.038522,679.409137],[507.0,678.625],[507.0,188.375],[507.038522,187.590863],[507.153718,186.814277],[507.344477,186.052723],[507.608964,185.313533],[507.94463,184.603826],[508.348243,183.930438],[508.815916,183.299854],[509.343146,182.718146],[509.924854,182.190916],[510.555438,181.723243],[511.228826,181.31963],[511.938533,180.983964],[512.677723,180.719477],[513.439277,180.528718],[514.215863,180.413522],[515.0,180.375]]};
  function photoInfo(id){return photos[id]||null}
  function photoMaskRect(pack,mode,width,height){
    var info=photoInfo(pack);if(!info||!info.bezelMask)return null;
    var opening=info.bezelMask.aperturePixels,canvas=photoRect(pack,width,height),scale=canvas.width/info.width,ratio=mode==='classic'?4/3:16/9;
    var aw=opening[2]*scale,ah=opening[3]*scale,pw=Math.min(aw,ah*ratio),ph=pw/ratio;
    return {left:canvas.left+opening[0]*scale+(aw-pw)/2,top:canvas.top+opening[1]*scale+(ah-ph)/2,width:pw,height:ph,border:0};
  }
  function photoPack(id){return Object.prototype.hasOwnProperty.call(photos,id)}
  function photoRect(pack,width,height){var w=Math.max(1,Number(width)||1280),h=Math.max(1,Number(height)||720),info=photoInfo(pack)||{width:1920,height:1080},scale=Math.min(w/info.width,h/info.height);return {left:(w-info.width*scale)/2,top:(h-info.height*scale)/2,width:info.width*scale,height:info.height*scale}}
  /* Le contour natif est projeté dans le rectangle vidéo courant, y compris
     lors de l'underscan. Les points hors 0..100% sont légaux et évitent toute
     distorsion du contour ; le navigateur prend l'intersection avec la vidéo. */
  function photoClip(pack,rect,width,height,masked){
    var info=photoInfo(pack);if(!info||!rect||rect.width<=0||rect.height<=0)return '';
    var points=masked&&info.bezelMask?info.bezelMask.aperturePathPixels:info.screenPathPixels;if(!points||!points.length)return '';
    var canvas=photoRect(pack,width,height),scale=canvas.width/info.width;
    return 'polygon('+points.map(function(p){return ((canvas.left+p[0]*scale-rect.left)/rect.width*100).toFixed(5)+'% '+((canvas.top+p[1]*scale-rect.top)/rect.height*100).toFixed(5)+'%'}).join(',')+')';
  }
  function clamp(value,min,max,fallback){var n=Number(value);return value!==null&&value!==undefined&&value!==''&&isFinite(n)?Math.max(min,Math.min(max,n)):fallback}
  function normalize(value){
    var x=value&&typeof value==='object'?value:{},pack=preset(x.pack).id,p=preset(pack);
    return {pack:pack,mode:x.mode==='classic'?'classic':'wide',intensity:Math.round(clamp(x.intensity,0,35,p.intensity||22)),pitch:clamp(x.pitch,2,3,p.pitch||3),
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
    var doc=host.doc||root.document,cfg=normalize(host.load('mkt.crtPacks',{})),studio=normalizeStudio(host.load('mkt.crtStudio',{})),bkm=normalizeBkm(host.load('mkt.bkmPanel',{})),geometry=null,image=null,menuOpen=false,previousFocus=null,studioDrag=null;
    var geometryKeys=['position','left','top','width','height','borderRadius','clipPath','webkitClipPath'],imageKeys=['filter','transform','visibility','objectFit'];
    function node(id){return doc.getElementById(id)}
    function all(selector,scope){return Array.prototype.slice.call((scope||doc).querySelectorAll(selector))}
    function legacy(){return cfg.pack==='legacy'}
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
      var photo=node('crtphotohardware'),photoVisible=active&&photoPack(cfg.pack)&&!host.guideOpen();
      if(photo){photo.hidden=!photoVisible;if(photoVisible){var photoBounds=photoRect(cfg.pack,root.innerWidth,root.innerHeight);Object.keys(photoBounds).forEach(function(k){photo.style[k]=photoBounds[k]+'px'});var photoImg=node('crtphotoimg'),photoSrc=photoInfo(cfg.pack).src;if(photoImg&&photoImg.getAttribute('src')!==photoSrc)photoImg.setAttribute('src',photoSrc)}}
      if(fx)fx.hidden=!active;if(frame){frame.hidden=!active||cfg.pack==='clean'||host.guideOpen();frame.setAttribute('aria-hidden',active&&(cfg.pack==='pvm20'||bkmVisible)&&!host.guideOpen()?'false':'true')}
      if(!active||!v)return;
      var rect=v.getBoundingClientRect(),pl=host.getPlayer().getBoundingClientRect();
      if(fx){fx.style.left=(rect.left-pl.left)+'px';fx.style.top=(rect.top-pl.top)+'px';fx.style.width=rect.width+'px';fx.style.height=rect.height+'px';fx.className='crt-effects crt-mask-'+cfg.mask+(classicPack(cfg.pack)?' crt-effect-'+cfg.pack:'');
        fx.style.borderRadius=v.style.borderRadius||'';fx.style.clipPath=v.style.clipPath||'';fx.style.webkitClipPath=v.style.webkitClipPath||'';fx.style.setProperty('--crt-opacity',cfg.intensity/100);fx.style.setProperty('--crt-pitch',cfg.pitch+'px');fx.style.setProperty('--crt-half',cfg.pitch/2+'px');
        fx.style.setProperty('--crt-grid-opacity',cfg.mask==='off'?0:Math.min(.09,cfg.intensity/100*.3));
      }
      if(frame){frame.className='crt-frame crt-pack-'+cfg.pack+' crt-mode-'+cfg.mode;frame.setAttribute('data-crt-photo',String(photoPack(cfg.pack)));
        var w=root.innerWidth||1280,h=root.innerHeight||720;edges({left:rect.left-pl.left,top:rect.top-pl.top,width:rect.width,height:rect.height},w,h);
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
      v.style.position='absolute';v.style.left=r.left+'px';v.style.top=r.top+'px';v.style.width=r.width+'px';v.style.height=r.height+'px';v.style.borderRadius=masked?'0':cfg.pack==='broadcast21'?photoInfo(cfg.pack).screenRadius:cfg.pack==='clean'?'0':cfg.pack==='kv29'?'8% / 6%':classicPack(cfg.pack)?'14px':'3px';var clipping=photoClip(cfg.pack,r,root.innerWidth,root.innerHeight,masked);v.style.clipPath=clipping||(geometry.clipPath||'');v.style.webkitClipPath=clipping||(geometry.webkitClipPath||'');sync();
    }
    function updateUI(){
      all('[data-crt-pack]').forEach(function(el){var on=el.getAttribute('data-crt-pack')===cfg.pack;el.setAttribute('aria-pressed',String(on));el.classList.toggle('on',on)});
      all('[data-crt-mode]').forEach(function(el){var on=el.getAttribute('data-crt-mode')===cfg.mode;el.setAttribute('aria-pressed',String(on));el.classList.toggle('on',on);el.disabled=legacy()||cfg.pack==='off'});
      var intensity=node('crtintensity');if(intensity)intensity.textContent=cfg.intensity+' %';
      var current=node('crtcurrent');if(current)current.textContent=preset(cfg.pack).name;
      var status=node('crtstatus');if(status)status.textContent=legacy()?'Premier cadre conservé : ses réglages Image restent indépendants.':cfg.pack==='off'?'Affichage natif : cadre et filtres désactivés.':(cfg.pack==='pvmwood'&&cfg.mask==='aperture'?'Profil Trinitron · grille verticale RGB · ':'')+'Scanlines '+cfg.pitch+' px · '+cfg.intensity+' % · '+(cfg.mode==='wide'?'16:9 plein écran':'4:3 centré')+(classicPack(cfg.pack)?' · esprit du cadre original':'')+(photoPack(cfg.pack)?' · cadre photo · commandes actives via Image · B':'')+' · simulation CSS';
      all('[data-crt-photo-group]').forEach(function(el){el.hidden=!photoPack(cfg.pack)});
      all('[data-crt-bkm-group]').forEach(function(el){el.hidden=cfg.pack!=='bvm20'});
      all('[data-crt-bkm-model]').forEach(function(el){var on=el.getAttribute('data-crt-bkm-model')===bkm.model;el.setAttribute('aria-pressed',String(on));el.classList.toggle('on',on)});
      all('[data-crt-action]').forEach(function(el){var a=el.getAttribute('data-crt-action'),on=a==='pitch2'?cfg.pitch===2:a==='pitch3'?cfg.pitch===3:a==='tone'?cfg.tone:a.indexOf('input-')===0?cfg.input===({'input-sdi1':'SDI 1','input-sdi2':'SDI 2','input-hdmi':'HDMI','input-rgb':'RGB'}[a]):false;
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
      if(key==='pack'&&preset(value).id!==value)return;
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
      var el=target&&target.closest?target.closest('[data-crt-open],[data-crt-pack],[data-crt-mode],[data-crt-action],[data-crt-studio-reset],[data-crt-studio-step],[data-crt-bkm-model],[data-crt-bkm-action]'):null;if(!el)return false;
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
      if(el.hasAttribute('data-crt-pack'))set('pack',el.getAttribute('data-crt-pack'));
      else if(el.hasAttribute('data-crt-mode'))set('mode',el.getAttribute('data-crt-mode'));
      else {var a=el.getAttribute('data-crt-action');if(a==='close')close();else if(a==='less'||a==='more')set('intensity',cfg.intensity+(a==='less'?-1:1));
        else if(a==='pitch2'||a==='pitch3')set('pitch',a==='pitch2'?2:3);else if(a==='mask'){var masks=['aperture','shadow','off'];set('mask',masks[(masks.indexOf(cfg.mask)+1)%3])}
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
    ensureTrinitronProfile();
    updateUI();
    return {legacy:legacy,state:state,studioState:studioState,setStudio:setStudio,bkmState:function(){return copy(bkm)},setBkm:setBkm,set:set,layout:layout,fit:fit,apply:apply,restoreGeometry:restoreGeometry,restoreImage:restoreImage,open:open,close:close,handleKey:handleKey,click:click,isOpen:function(){return menuOpen},sync:sync};
  }
  root.CrtPacks={create:create,normalize:normalize,normalizeStudio:normalizeStudio,normalizeBkm:normalizeBkm,signalState:signalState,catalog:catalog,presets:catalog,frameRect:frameRect,photoPack:photoPack,photoRect:photoRect,photoInfo:photoInfo,photoClip:photoClip,photoMaskRect:photoMaskRect};
})(window);
