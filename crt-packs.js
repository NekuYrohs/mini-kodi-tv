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
    {id:'bvm1310slim',name:'Sony BVM-1310 · PNG Slimframe fourni',label:'SONY BVM-1310 / LOONY555 · SLIMFRAME',mask:'aperture',filter:'',intensity:25,pitch:2}
  ];
  function preset(id){for(var i=0;i<catalog.length;i++)if(catalog[i].id===id)return catalog[i];return catalog[0]}
  function classicPack(id){return id==='bvm20'||id==='pvm20'||id==='kv29'}
  function photoPack(id){return id==='bvm1310'||id==='bvm1310slim'}
  function photoRect(pack,width,height){var w=Math.max(1,Number(width)||1280),h=Math.max(1,Number(height)||720),scale=Math.min(w/1920,h/1080);return {left:(w-1920*scale)/2,top:(h-1080*scale)/2,width:1920*scale,height:1080*scale}}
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
      var pr=photoRect(pack,w,h),scale=pr.width/1920,opening=pack==='bvm1310'?[261,65,1402,942]:[261,26,1402,1019],ratio=mode==='classic'?4/3:16/9;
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
    var geometryKeys=['position','left','top','width','height','borderRadius'],imageKeys=['filter','transform','visibility','objectFit'];
    function node(id){return doc.getElementById(id)}
    function all(selector,scope){return Array.prototype.slice.call((scope||doc).querySelectorAll(selector))}
    function legacy(){return cfg.pack==='legacy'}
    function copy(value){var out={};Object.keys(value).forEach(function(k){out[k]=value[k]});return out}
    function state(){return copy(cfg)}
    function studioState(){return copy(studio)}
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
      var player=host.getPlayer();if(player){if(active)player.setAttribute('data-crt-view',cfg.pack);else player.removeAttribute('data-crt-view')}
      var panel=node('crtstudiopanel');if(panel)panel.hidden=!active||cfg.pack!=='pvm20'||host.guideOpen();
      var bkmVisible=syncBkm();if(frame)frame.setAttribute("data-bkm-active",String(bkmVisible));
      var photo=node('crtphotohardware'),photoVisible=active&&photoPack(cfg.pack)&&!host.guideOpen();
      if(photo){photo.hidden=!photoVisible;if(photoVisible){var photoBounds=photoRect(cfg.pack,root.innerWidth,root.innerHeight);Object.keys(photoBounds).forEach(function(k){photo.style[k]=photoBounds[k]+'px'});var photoImg=node('crtphotoimg'),photoSrc='assets/crt-overlays/sony-bvm1310/Sony-BVM-1310_Overlay_'+(cfg.pack==='bvm1310'?'Standard':'Slimframe')+'.png';if(photoImg&&photoImg.getAttribute('src')!==photoSrc)photoImg.setAttribute('src',photoSrc)}}
      if(fx)fx.hidden=!active;if(frame){frame.hidden=!active||cfg.pack==='clean'||host.guideOpen();frame.setAttribute('aria-hidden',active&&(cfg.pack==='pvm20'||bkmVisible)&&!host.guideOpen()?'false':'true')}
      if(!active||!v)return;
      var rect=v.getBoundingClientRect(),pl=host.getPlayer().getBoundingClientRect();
      if(fx){fx.style.left=(rect.left-pl.left)+'px';fx.style.top=(rect.top-pl.top)+'px';fx.style.width=rect.width+'px';fx.style.height=rect.height+'px';fx.className='crt-effects crt-mask-'+cfg.mask+(classicPack(cfg.pack)?' crt-effect-'+cfg.pack:'');
        fx.style.borderRadius=v.style.borderRadius||'';fx.style.setProperty('--crt-opacity',cfg.intensity/100);fx.style.setProperty('--crt-pitch',cfg.pitch+'px');fx.style.setProperty('--crt-half',cfg.pitch/2+'px');
        fx.style.setProperty('--crt-grid-opacity',cfg.mask==='off'?0:Math.min(.09,cfg.intensity/100*.3));
      }
      if(frame){frame.className='crt-frame crt-pack-'+cfg.pack+' crt-mode-'+cfg.mode;
        var w=root.innerWidth||1280,h=root.innerHeight||720;edges({left:rect.left-pl.left,top:rect.top-pl.top,width:rect.width,height:rect.height},w,h);
      }
      var tally=node('crttally');if(tally){var live=host.getPlayback()==='playing';tally.className='crt-tally '+(live?'is-live':'is-standby');tally.setAttribute('aria-label',live?'Tally vert : lecture en cours':'Tally rouge : signal en attente')}
      var label=node('crtlabel');if(label)label.textContent=preset(cfg.pack).label;
      var modeLabel=node('crtmodelabel');if(modeLabel)modeLabel.textContent=cfg.mode==='wide'?'16:9':'4:3';
      var input=node('crtinputname');if(input)input.textContent=cfg.pack==='regie'?cfg.input:cfg.pack==='bvm24'?'HD / SD-SDI':cfg.pack==='bvm32'?'MASTER HD · BKM-10R':cfg.pack==='pvm20'?'RGB / SYNC':cfg.pack==='bvm20'?'BROADCAST MASTER':cfg.pack==='kv29'?'TRINITRON · SALON 90s':'STUDIO';
    }
    function layout(){
      if(!host.playerOpen()){restoreGeometry();sync();return}
      if(host.guideOpen()){sync();return}
      if(legacy()||cfg.pack==='off'){restoreGeometry();sync();return}
      var v=host.getVideo();if(!geometry)geometry=capture(geometryKeys);
      var r=frameRect(cfg.pack,cfg.mode,root.innerWidth,root.innerHeight);
      v.style.position='absolute';v.style.left=r.left+'px';v.style.top=r.top+'px';v.style.width=r.width+'px';v.style.height=r.height+'px';v.style.borderRadius=cfg.pack==='clean'?'0':cfg.pack==='kv29'?'8% / 6%':classicPack(cfg.pack)?'14px':'3px';sync();
    }
    function updateUI(){
      all('[data-crt-pack]').forEach(function(el){var on=el.getAttribute('data-crt-pack')===cfg.pack;el.setAttribute('aria-pressed',String(on));el.classList.toggle('on',on)});
      all('[data-crt-mode]').forEach(function(el){var on=el.getAttribute('data-crt-mode')===cfg.mode;el.setAttribute('aria-pressed',String(on));el.classList.toggle('on',on);el.disabled=legacy()||cfg.pack==='off'});
      var intensity=node('crtintensity');if(intensity)intensity.textContent=cfg.intensity+' %';
      var current=node('crtcurrent');if(current)current.textContent=preset(cfg.pack).name;
      var status=node('crtstatus');if(status)status.textContent=legacy()?'Premier cadre conservé : ses réglages Image restent indépendants.':cfg.pack==='off'?'Affichage natif : cadre et filtres désactivés.':'Scanlines '+cfg.pitch+' px · '+cfg.intensity+' % · '+(cfg.mode==='wide'?'16:9 plein écran':'4:3 centré')+(classicPack(cfg.pack)?' · esprit du cadre original':'')+(photoPack(cfg.pack)?' · PNG fourni intact, Loony555 · boutons du PNG décoratifs':'')+' · simulation CSS';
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
        v.style.filter=f?(image.filter?image.filter+' ':'')+f:image.filter;v.style.transform=image.transform;v.style.visibility=image.visibility;v.style.objectFit='contain';
      }else restoreImage();
      sync();updateUI();
    }
    function set(key,value){
      if(!Object.prototype.hasOwnProperty.call(cfg,key))return;
      if(key==='pack'&&preset(value).id!==value)return;
      var out=state();out[key]=value;
      if(key==='pack'&&value!==cfg.pack){restoreImage();studioDrag=null;out.mask=preset(value).mask;if(classicPack(value)||photoPack(value)){out.intensity=preset(value).intensity;out.pitch=preset(value).pitch;out.mode='classic'}}
      cfg=normalize(out);host.save('mkt.crtPacks',state());host.cancelNumber();host.refresh();updateUI();
    }
    function setStudio(key,value){if(!Object.prototype.hasOwnProperty.call(studio,key))return;var out=studioState();out[key]=value;studio=normalizeStudio(out);host.save('mkt.crtStudio',studioState());host.cancelNumber();host.refresh();updateUI()}
    function resetStudio(){studio=normalizeStudio(null);host.save('mkt.crtStudio',studioState());host.cancelNumber();host.refresh();updateUI()}
    function setBkm(model){if(['bkm10','bkm15','off'].indexOf(model)<0)return;bkm=normalizeBkm({model:model});host.save('mkt.bkmPanel',copy(bkm));host.cancelNumber();host.refresh();updateUI()}
    function validFocus(el){return el&&doc.body.contains(el)&&!(el.closest&&el.closest('[hidden]'))}
    function open(){
      var menu=node('crtmenu');if(!menu)return;host.cancelNumber();studioDrag=null;previousFocus=doc.activeElement;menuOpen=true;menu.hidden=false;menu.setAttribute('aria-hidden','false');updateUI();
      var selected=all('[data-crt-pack]',menu).filter(function(el){return el.getAttribute('data-crt-pack')===cfg.pack})[0];if(selected)selected.focus({preventScroll:true});
    }
    function close(){
      var menu=node('crtmenu');if(!menu)return;menuOpen=false;menu.hidden=true;menu.setAttribute('aria-hidden','true');host.cancelNumber();updateUI();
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
    updateUI();
    return {legacy:legacy,state:state,studioState:studioState,setStudio:setStudio,bkmState:function(){return copy(bkm)},setBkm:setBkm,set:set,layout:layout,fit:fit,apply:apply,restoreGeometry:restoreGeometry,restoreImage:restoreImage,open:open,close:close,handleKey:handleKey,click:click,isOpen:function(){return menuOpen},sync:sync};
  }
  root.CrtPacks={create:create,normalize:normalize,normalizeStudio:normalizeStudio,normalizeBkm:normalizeBkm,signalState:signalState,catalog:catalog,presets:catalog,frameRect:frameRect,photoPack:photoPack,photoRect:photoRect};
})(window);
