/* Bandeau RGB du rack : préférences visuelles et micro temporaire. */
(function (root) {
  'use strict';
  var modes = ['off','slide','pulse','strobe','hue','solid'];
  var colors = {red:'#ff3030',orange:'#ff8a24',yellow:'#ffed36',green:'#28ef72',cyan:'#22e7ed',blue:'#3988ff',purple:'#c550ff',white:'#ffffff'};
  function create(host) {
    var doc=host.doc, currentPack=host.pack&&host.pack()||'sonyrackrgb';
    function key(){return currentPack==='sonyrackrgbsalon'?'mkt.rgbRackSalon':currentPack==='sonyrackrgbcolor'?'mkt.rgbRackColor':'mkt.rgbRack'}
    function readConfig(){
      var saved=host.load(key(),{})||{};
      return {mode:modes.indexOf(saved.mode)>=0?saved.mode:'slide',
        color:Object.prototype.hasOwnProperty.call(colors,saved.color)?saved.color:'white',
        speed:Math.max(1,Math.min(20,Math.round(Number(saved.speed)||6)))};
    }
    var config=readConfig();
    var mode=config.mode, status='', stream=null, context=null, source=null, analyser=null, frame=null, ticket=0, pending=false;
    function node(id){return doc.getElementById(id)}
    function all(selector){return Array.prototype.slice.call(doc.querySelectorAll(selector))}
    function save(){host.save(key(),{mode:config.mode,color:config.color,speed:config.speed})}
    function render(){
      var group=node('crtrgbcontrols'),out=node('crtrgbstatus'),speed=node('crtrgbspeed');
      if(group)group.hidden=!host.selected();
      ['crtrgblight','crtrgblightbottom'].forEach(function(id){
        var light=node(id);if(!light)return;
        light.setAttribute('data-mode',mode);light.style.setProperty('--rgb-speed',config.speed+'s');light.style.setProperty('--rgb-color',colors[config.color]);
        if(mode!=='mic'){light.style.opacity='';light.style.filter=''}
      });
      if(speed)speed.textContent=config.speed+' s';
      if(out)out.textContent=status;
      all('[data-crt-rgb-status]').forEach(function(el){el.textContent=status});
      all('[data-crt-rgb-speed-display]').forEach(function(el){el.textContent=config.speed+' s'});
      all('[data-crt-rgb-mode]').forEach(function(el){var on=el.getAttribute('data-crt-rgb-mode')===mode;el.setAttribute('aria-pressed',String(on));el.classList.toggle('on',on);el.classList.toggle('is-on',on)});
      all('[data-crt-rgb-color]').forEach(function(el){var on=mode==='solid'&&el.getAttribute('data-crt-rgb-color')===config.color;el.setAttribute('aria-pressed',String(on));el.classList.toggle('on',on);el.classList.toggle('is-on',on)});
    }
    function stop(){
      ticket++;pending=false;
      if(frame!==null&&root.cancelAnimationFrame)root.cancelAnimationFrame(frame);frame=null;
      if(source){try{source.disconnect()}catch(e){}source=null}
      if(stream){stream.getTracks().forEach(function(track){track.stop()});stream=null}
      if(context){try{var closing=context.close();if(closing&&closing.catch)closing.catch(function(){})}catch(e){}context=null}
      analyser=null;
      if(mode==='mic')mode=config.mode;
    }
    function sync(){
      var next=host.pack&&host.pack();
      if(next&&next!==currentPack){stop();currentPack=next;config=readConfig();mode=config.mode;status=''}
      if((!host.available()||doc.hidden)&& (mode==='mic'||pending)){stop();status='Micro arrêté.'}
      render();
    }
    function startMic(){
      stop();
      if(!host.available()||doc.hidden){status='Ouvrez le lecteur avec ce cadre pour activer le micro.';render();return}
      if(!root.navigator||!root.navigator.mediaDevices||!root.navigator.mediaDevices.getUserMedia||!(root.AudioContext||root.webkitAudioContext)){
        status='Micro indisponible : vérifiez le navigateur et HTTPS.';render();return;
      }
      var current=++ticket;mode='mic';pending=true;status='Autorisez le micro dans le navigateur.';render();
      root.navigator.mediaDevices.getUserMedia({audio:true}).then(function(media){
        if(current!==ticket||!host.available()||doc.hidden){media.getTracks().forEach(function(t){t.stop()});return}
        stream=media;
        var Audio=root.AudioContext||root.webkitAudioContext;
        context=new Audio();source=context.createMediaStreamSource(media);analyser=context.createAnalyser();analyser.fftSize=256;source.connect(analyser);
        return Promise.resolve(context.resume()).then(function(){
          if(current!==ticket)return;
          pending=false;status='Micro actif : le bandeau réagit aux sons ambiants.';render();
          var data=new Uint8Array(analyser.frequencyBinCount),last=0;
          function loop(time){
            if(current!==ticket||!analyser)return;
            if(!last||time-last>=33){
              analyser.getByteFrequencyData(data);
              var bass=0,mid=0,i;for(i=1;i<8;i++)bass+=data[i];for(i=8;i<40;i++)mid+=data[i];
              ['crtrgblight','crtrgblightbottom'].forEach(function(id){
                var light=node(id);if(light){light.style.opacity=String(Math.min(1,.12+bass/7/255*1.4));light.style.filter='hue-rotate('+(mid/32/255*220).toFixed(0)+'deg)'}
              });
              last=time;
            }
            frame=root.requestAnimationFrame(loop);
          }
          media.getAudioTracks().forEach(function(track){track.onended=function(){if(current===ticket){stop();status='Micro arrêté.';render()}}});
          frame=root.requestAnimationFrame(loop);
        });
      }).catch(function(){
        if(current!==ticket)return;
        stop();status='Micro indisponible ou accès refusé.';render();
      });
    }
    function select(kind,value){
      if(kind==='mode'){
        if(value==='mic'){if(mode==='mic'){stop();status='Micro arrêté.';render()}else startMic();return}
        if(modes.indexOf(value)<0)return;
        stop();mode=value;config.mode=value;status='';save();
      }else if(kind==='color'){
        if(!Object.prototype.hasOwnProperty.call(colors,value))return;
        stop();config.color=value;config.mode=mode='solid';status='';save();
      }else if(kind==='speed'){
        var delta=Number(value);if(delta!==1&&delta!==-1)return;
        config.speed=Math.max(1,Math.min(20,config.speed+delta));save();
      }
      render();
    }
    if(doc.addEventListener)doc.addEventListener('visibilitychange',sync);
    if(root.addEventListener)root.addEventListener('pagehide',function(){stop();render()});
    render();
    return {select:select,sync:sync};
  }
  root.CrtRgb={create:create};
}(window));
