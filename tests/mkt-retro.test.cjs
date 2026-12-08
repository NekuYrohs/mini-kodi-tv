'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'mkt-retro.js'),'utf8');
function fixture(options={}) {
  let doc;
  class Element {
    constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.attrs={};this.style={};this.hidden=false;this.className='';this.listeners={};this.contentWindow={};}
    get classList(){const el=this;return {contains(k){return el.className.split(/\s+/).includes(k)},add(k){if(!this.contains(k))el.className+=' '+k},remove(k){el.className=el.className.split(/\s+/).filter(x=>x!==k).join(' ')}}}
    appendChild(el){el.parentNode=this;this.children.push(el);return el}
    removeChild(el){this.children=this.children.filter(x=>x!==el);el.parentNode=null}
    setAttribute(k,v){this.attrs[k]=String(v)}
    getAttribute(k){return this.attrs[k]??null}
    hasAttribute(k){return k in this.attrs}
    addEventListener(k,fn){this.listeners[k]=fn}
    removeEventListener(k,fn){if(this.listeners[k]===fn)delete this.listeners[k]}
    contains(el){return this===el||this.children.some(x=>x.contains(el))}
    matches(sel){if(sel.startsWith('.'))return this.classList.contains(sel.slice(1));if(sel.startsWith('#'))return this.id===sel.slice(1);const m=sel.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/);return m?this.hasAttribute(m[1])&&(m[2]===undefined||this.getAttribute(m[1])===m[2]):this.tagName.toLowerCase()===sel}
    querySelectorAll(sel){sel=sel.split(' ').at(-1);return this.children.flatMap(el=>[...(el.matches(sel)?[el]:[]),...el.querySelectorAll(sel)])}
    querySelector(sel){return this.querySelectorAll(sel)[0]||null}
    focus(){doc.activeElement=this}
    click(){if(this.onclick)this.onclick()}
    getBoundingClientRect(){return {left:200,top:100,width:800,height:450}}
  }
  doc={createElement:tag=>new Element(tag),getElementById:id=>doc.body.querySelector('#'+id),querySelector:sel=>doc.body.querySelector(sel)};
  doc.body=new Element('body');doc.head=new Element('head');
  const player=doc.body.appendChild(new Element('section'));player.hidden=!options.playerOpen;
  const video=player.appendChild(new Element('video'));video.style={left:'200px',top:'100px',width:'800px',height:'450px',clipPath:'polygon(0% 0%,100% 0%,100% 100%,0% 100%)'};
  video.paused=options.paused??false;video.muted=options.muted??false;video.src='media://constant';video.playCount=0;
  video.pause=()=>{video.paused=true};video.play=()=>{video.paused=false;video.playCount++;return Promise.resolve()};
  const entry=doc.body.appendChild(new Element('button'));entry.setAttribute('data-retro-action','open');doc.activeElement=entry;
  const saved={},timers=new Map();let nextTimer=0;
  const win={document:doc,WebAssembly:options.unsupported?undefined:{},FileReader:function(){},fetch(){},URL,location:{href:'https://example.test/mini-kodi-tv/'},setTimeout(fn){timers.set(++nextTimer,fn);return nextTimer},clearTimeout(id){timers.delete(id)}};
  vm.runInNewContext(source,{window:win,URL});
  let moves=0;
  const api=win.MktRetro.create({doc,load:(k,d)=>options.savedCore??d,save:(k,v)=>saved[k]=v,getPlayer:()=>player,getVideo:()=>video,playerOpen:()=>!player.hidden,begin:owned=>{if(owned)player.hidden=false},end:owned=>{if(owned)player.hidden=true},move(){moves++},isGreen:e=>e.keyCode===404,isBack:e=>e.key==='Escape'});
  return {api,doc,win,player,video,entry,saved,timers,frame:()=>doc.body.querySelector('iframe'),moves:()=>moves};
}
function event(key,keyCode=0){return {key,keyCode,preventDefault(){this.prevented=true},stopPropagation(){this.stopped=true}}}
test('RetroArch : aucune iframe ni mémoire moteur au démarrage ou à la simple ouverture du menu',()=>{
  const f=fixture({playerOpen:true});assert.equal(f.frame(),null);f.api.open();assert.equal(f.frame(),null);assert.equal(f.video.paused,false);assert.equal(f.api.isOpen(),true);f.api.close();assert.equal(f.api.isOpen(),false);
});
test('RetroArch : seuls les deux vrais cores sont proposés',()=>{
  const f=fixture();assert.deepEqual(Array.from(f.win.MktRetro.cores()),['nestopia','mgba']);assert.equal(f.api.start('snes9x'),false);assert.equal(f.api.start('__proto__'),false);assert.equal(f.frame(),null);
});
test('RetroArch : moteur local, nobundle, noautorefocus et permission manette',()=>{
  const f=fixture({playerOpen:true});f.api.open();assert.equal(f.api.start('nestopia'),true);assert.match(f.frame().src,/^vendor\/webretro\/index\.html\?core=nestopia&noautorefocus&nobundle$/);assert.match(f.frame().attrs.allow,/gamepad/);assert.equal(f.saved['mkt.retroCore'],'nestopia');
});
test('RetroArch : la chaîne est suspendue sans changer son URL puis reprise',()=>{
  const f=fixture({playerOpen:true});f.api.open();f.api.start('nestopia');assert.equal(f.video.paused,true);assert.equal(f.video.muted,true);assert.equal(f.video.src,'media://constant');f.api.close();assert.equal(f.video.paused,false);assert.equal(f.video.muted,false);assert.equal(f.video.playCount,1);assert.equal(f.frame(),null);assert.equal(f.timers.size,0);
});
test('RetroArch : respecter un son coupé et une vidéo déjà en pause',()=>{
  const f=fixture({playerOpen:true,paused:true,muted:true});f.api.open();f.api.start('mgba');f.api.close();assert.equal(f.video.paused,true);assert.equal(f.video.muted,true);assert.equal(f.video.playCount,0);
});
test('RetroArch : fermeture du lecteur ne relance pas la chaîne',()=>{
  const f=fixture({playerOpen:true});f.api.open();f.api.start('nestopia');f.api.close(false);assert.equal(f.video.playCount,0);assert.equal(f.frame(),null);
});
test('RetroArch : départ depuis Accueil puis retour Accueil',()=>{
  const f=fixture();f.api.open();f.api.start('nestopia');assert.equal(f.player.hidden,false);f.api.close();assert.equal(f.player.hidden,true);assert.equal(f.video.playCount,0);assert.equal(f.doc.activeElement,f.entry);
});
test('RetroArch : changement de console libère l’ancienne iframe et conserve un seul moteur',()=>{
  const f=fixture({playerOpen:true});f.api.open();f.api.start('nestopia');const old=f.frame();f.api.start('mgba');assert.equal(old.parentNode,null);assert.equal(old.src,'about:blank');assert.equal(f.doc.body.querySelectorAll('iframe').length,1);assert.match(f.frame().src,/core=mgba/);f.api.close();assert.equal(f.video.playCount,1);
});
test('RetroArch : geometry et clipping restent identiques à la vidéo CRT',()=>{
  const f=fixture({playerOpen:true});f.api.open();f.api.start('nestopia');const stage=f.doc.getElementById('retrostage');for(const k of ['left','top','width','height','clipPath'])assert.equal(stage.style[k],f.video.style[k]);f.video.style.width='640px';f.api.layout();assert.equal(stage.style.width,'640px');
});
for(const [key,code] of [['Blue',406],['Yellow',405],['ChannelUp',427],['1',49],['0',48]])test('RetroArch : bloque le raccourci IPTV '+key,()=>{
  const f=fixture({playerOpen:true});f.api.open();const e=event(key,code);assert.equal(f.api.handleKey(e),true);assert.equal(e.prevented,true);assert.equal(e.stopped,true);
});
test('RetroArch : Vert quitte ; les flèches restent dans le menu',()=>{
  const f=fixture({playerOpen:true});f.api.open();f.api.handleKey(event('ArrowDown'));assert.equal(f.moves(),1);const e=event('Green',404);assert.equal(f.api.handleKey(e),true);assert.equal(f.api.isOpen(),false);assert.equal(f.api.handleKey(event('1',49)),false);
});
test('RetroArch : navigateur incompatible garde une aide et ne charge aucun moteur',()=>{
  const f=fixture({unsupported:true});f.api.open();assert.equal(f.api.start('nestopia'),false);assert.equal(f.frame(),null);assert.match(f.doc.body.querySelector('.retro-warning').textContent,/ne fournit pas WebAssembly/);
});
test('RetroArch : bouton USB utilise le vrai bouton webretro, sans API de chargement inventée',()=>{
  const f=fixture({playerOpen:true});f.api.open();f.api.start('nestopia');let uploads=0;const upload={disabled:false,classList:{contains:()=>false},click(){uploads++}};f.frame().contentDocument={getElementById:id=>id==='upload'?upload:null};const button=f.doc.body.querySelector('[data-retro-action="upload"]');assert.equal(f.api.click(button),true);assert.equal(uploads,1);assert.equal(/loadRom\(/.test(source),false);assert.equal(/file:\/\/|\/mnt\/usb/.test(source),false);
});
test('RetroArch : quatre binaires intacts et licences accessibles avec les sources',()=>{
  const dir=path.join(root,'vendor/webretro');const hashes=fs.readFileSync(path.join(dir,'BINARY-SHA256SUMS'),'utf8').trim().split('\n');assert.equal(hashes.length,4);for(const line of hashes){const [hash,name]=line.split(/\s+/);assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(dir,name))).digest('hex'),hash)}assert.ok(fs.statSync(path.join(dir,'source/index.html')).size>1000);assert.equal(fs.readdirSync(path.join(dir,'cores')).length,4);
});
test('RetroArch : vraie mire libre iNES, reconstructible et sans BIOS',()=>{
  const bytes=fs.readFileSync(path.join(root,'assets/retro-demo/mkt-mire.nes'));assert.equal(bytes.subarray(0,4).toString('hex'),'4e45531a');assert.equal(bytes.length,16+16384+8192);assert.equal(bytes[4],1);assert.equal(bytes[5],1);assert.ok(fs.statSync(path.join(root,'assets/retro-demo/build_demo.py')).size>1000);
});
