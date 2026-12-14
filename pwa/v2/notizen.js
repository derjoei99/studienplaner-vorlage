// Zusatz: Notizen mit Papierarten (liniert, kariert, punktiert, blanko), mehrere Reiter.
// Rueckgaengig machen: die Zeile mit notizen.js in index.html entfernen.
(function(){
var $=function(s){return document.querySelector(s)};
function profile(){try{return JSON.parse(localStorage.getItem('sp2-profile')||'[]')}catch(e){return[]}}
function pid(){var l=profile(),p=l.find(function(x){return x.id===localStorage.getItem('sp2-aktiv')})||l[0]||{id:'p0'};return p.id}
function K(){return 'sp2-eigene-notizen-'+pid()}
function lade(){try{var l=JSON.parse(localStorage.getItem(K())||'null');if(Array.isArray(l)&&l.length)return l}catch(e){}return[{id:'n'+Date.now(),name:'Notizen',papier:'liniert',text:''}]}
function sichern(){localStorage.setItem(K(),JSON.stringify(S.l))}
function esc(s){return String(s==null?'':s).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split('"').join('&quot;')}
var PAP={liniert:'Liniert',kariert:'Kariert',punktiert:'Punktiert',blanko:'Blanko'};
var S={l:[],a:0};
var line='rgba(90,130,200,.45)';
document.head.insertAdjacentHTML('beforeend','<style>#nt{position:fixed;left:0;right:0;z-index:4;top:calc(max(env(safe-area-inset-top,0px),30px) + 60px);bottom:calc(64px + env(safe-area-inset-bottom));background:var(--bg,#fff);display:flex;flex-direction:column;gap:6px;padding:8px 10px;max-width:960px;margin:0 auto}#nt[hidden]{display:none}#nt .nr{display:flex;flex-wrap:wrap;gap:6px}#nt .nr button,#nt .nr select{min-height:34px;padding:2px 10px;border-radius:17px}#nt .nr button.a{background:var(--acc,#217346);color:var(--onacc,#fff);border-color:var(--acc,#217346)}#nt textarea{flex:1;width:100%;resize:none;border:1px solid var(--bd,#bbb);border-radius:8px;padding:0 10px;font:16px/28px Calibri,Roboto,Arial,sans-serif;color:var(--ink,#1b1b1b);background-color:var(--bg,#fff);background-attachment:local}#nt textarea.liniert{background-image:repeating-linear-gradient(to bottom,transparent 0 27px,'+line+' 27px 28px)}#nt textarea.kariert{background-image:linear-gradient(to right,'+line+' 1px,transparent 1px),repeating-linear-gradient(to bottom,transparent 0 27px,'+line+' 27px 28px);background-size:28px 100%,100% 100%}#nt textarea.punktiert{background-image:radial-gradient(circle,rgba(90,130,200,.8) 1.3px,transparent 1.6px);background-size:28px 28px;background-position:14px 14px}</style>');
document.body.insertAdjacentHTML('beforeend','<div id="nt" hidden></div>');
function zeige(){
  var n=S.l[S.a],p=$('#nt');
  p.innerHTML='<div class="nr">'+S.l.map(function(x,i){return '<button type="button" data-nt="'+i+'" class="'+(i===S.a?'a':'')+'">'+esc(x.name)+'</button>'}).join('')+'<button type="button" id="nta">+ Neu</button><button type="button" id="ntx">Schlie\u00dfen</button></div><div class="nr"><select id="ntp" aria-label="Papier">'+Object.keys(PAP).map(function(k){return '<option value="'+k+'"'+(k===n.papier?' selected':'')+'>'+PAP[k]+'</option>'}).join('')+'</select><button type="button" id="ntr">Umbenennen</button>'+(S.l.length>1?'<button type="button" id="ntd">L\u00f6schen</button>':'')+'</div><textarea id="ntt" class="'+esc(n.papier)+'" aria-label="Notiz" placeholder="Notizen ...">'+esc(n.text)+'</textarea>';
}
function auf(){S.l=lade();S.a=Math.min(S.a,S.l.length-1);var o=$('#ov');if(o)o.hidden=true;$('#nt').hidden=false;zeige()}
function zu(){$('#nt').hidden=true}
new MutationObserver(function(){var t=$('#ov .tiles');if(t&&!$('#ntb'))t.insertAdjacentHTML('beforeend','<button class="tile" id="ntb" type="button">\uD83D\uDCDD<br>Notizen</button>')}).observe($('#ov'),{childList:true});
document.addEventListener('click',function(ev){
  var g=function(s){return ev.target.closest(s)},x;
  if(g('#ntb'))return auf();
  if(g('#pv,#nx,[data-g],#mb,#art,#ntx'))return zu();
  if(!g('#nt'))return;
  if(x=g('[data-nt]')){S.a=Number(x.getAttribute('data-nt'));return zeige()}
  if(g('#nta')){var nm=prompt('Name des Reiters','Notiz '+(S.l.length+1));if(!nm||!nm.trim())return;S.l.push({id:'n'+Date.now(),name:nm.trim(),papier:'kariert',text:''});S.a=S.l.length-1;sichern();return zeige()}
  if(g('#ntr')){var r=prompt('Neuer Name',S.l[S.a].name);if(!r||!r.trim())return;S.l[S.a].name=r.trim();sichern();return zeige()}
  if(g('#ntd')){if(confirm('Reiter "'+S.l[S.a].name+'" mit Inhalt l\u00f6schen?')){S.l.splice(S.a,1);S.a=0;sichern();zeige()}}
});
document.addEventListener('change',function(ev){if(ev.target.id!=='ntp')return;S.l[S.a].papier=ev.target.value;sichern();$('#ntt').className=ev.target.value});
document.addEventListener('input',function(ev){if(ev.target.id!=='ntt')return;S.l[S.a].text=ev.target.value;sichern()});
})();
