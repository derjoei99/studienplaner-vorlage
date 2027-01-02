// Zusatz: Uhrzeit auf einem runden Ziffernblatt waehlen (erst Stunde, dann Minute). Tippen bleibt moeglich.
// Innen 13-24 Uhr (00), aussen 1-12 Uhr. Minuten in 5er-Schritten, Ziehen erlaubt jede Minute.
// Rueckgaengig machen: die Zeile mit uhr.js in index.html entfernen.
(function(){
function p2(n){return String(n).padStart(2,'0')}
var R=120,AUS=98,IN=64,st=null;
function pos(i,r){var a=(i%12)*Math.PI/6-Math.PI/2;return[R+r*Math.cos(a),R+r*Math.sin(a)]}
function zahlen(){
  var h='';
  if(st.teil==='h'){
    for(var i=1;i<=12;i++){var p=pos(i,AUS);h+='<button type="button" class="uh-z'+(st.h===i?' a':'')+'" data-uh="'+i+'" style="left:'+p[0]+'px;top:'+p[1]+'px">'+i+'</button>'}
    for(var j=13;j<=24;j++){var v=j===24?0:j,q=pos(j,IN);h+='<button type="button" class="uh-z in'+(st.h===v?' a':'')+'" data-uh="'+v+'" style="left:'+q[0]+'px;top:'+q[1]+'px">'+p2(v)+'</button>'}
  }else{
    for(var m=0;m<60;m+=5){var r=pos(m/5,AUS);h+='<button type="button" class="uh-z'+(st.m===m?' a':'')+'" data-um="'+m+'" style="left:'+r[0]+'px;top:'+r[1]+'px">'+p2(m)+'</button>'}
  }
  return h;
}
function zeiger(){var w,r;if(st.teil==='h'){w=(st.h%12)*30;r=(st.h>=13||st.h===0)?IN:AUS}else{w=st.m*6;r=AUS}return'<div class="uh-zg" style="height:'+r+'px;transform:rotate('+w+'deg)"></div>'}
function malen(){
  var b=document.getElementById('uh');if(!b)return;
  b.querySelector('.uh-kopf').innerHTML='<button type="button" data-uh-teil="h" class="'+(st.teil==='h'?'a':'')+'">'+p2(st.h)+'</button>:<button type="button" data-uh-teil="m" class="'+(st.teil==='m'?'a':'')+'">'+p2(st.m)+'</button>';
  b.querySelector('.uh-blatt').innerHTML='<div class="uh-mitte"></div>'+zeiger()+zahlen();
}
function oeffnen(inp){
  var v=/^(\d{2}):(\d{2})/.exec(inp.value||'');st={inp:inp,h:v?+v[1]:8,m:v?+v[2]:0,teil:'h'};
  var x=document.getElementById('uh');if(x)x.remove();
  document.body.insertAdjacentHTML('beforeend','<div id="uh-ov"><div id="uh" role="dialog" aria-label="Uhrzeit w\u00e4hlen"><div class="uh-kopf"></div><div class="uh-blatt"></div><div class="uh-f"><button type="button" data-uh-x="leer">Leeren</button><span></span><button type="button" data-uh-x="ab">Abbrechen</button><button type="button" data-uh-x="ok" class="uh-ok">OK</button></div></div></div>');
  malen();
}
function zu(){var o=document.getElementById('uh-ov');if(o)o.remove();st=null}
function setzen(v){st.inp.value=v;st.inp.dispatchEvent(new Event('input',{bubbles:true}));st.inp.dispatchEvent(new Event('change',{bubbles:true}))}
// Ziehen auf dem Ziffernblatt
function ausPunkt(e){
  var b=document.querySelector('#uh .uh-blatt');if(!b)return;var r=b.getBoundingClientRect(),x=e.clientX-r.left-R,y=e.clientY-r.top-R,d=Math.sqrt(x*x+y*y),w=(Math.atan2(y,x)*180/Math.PI+90+360)%360;
  if(st.teil==='h'){var h=Math.round(w/30)%12;if(d<(AUS+IN)/2){h=h===0?0:h+12}else if(h===0)h=12;st.h=h}
  else{st.m=Math.round(w/6)%60}
  malen();
}
var zieht=false,zuletzt=0;
document.addEventListener('pointerdown',function(e){if(!st||!e.target.closest('#uh .uh-blatt')||e.target.closest('.uh-z'))return;e.preventDefault();zieht=true;ausPunkt(e)},true);
document.addEventListener('pointermove',function(e){if(zieht&&st)ausPunkt(e)},true);
document.addEventListener('pointerup',function(){if(!zieht||!st)return;zieht=false;zuletzt=Date.now();if(st.teil==='h'){st.teil='m';malen()}},true);
document.addEventListener('click',function(e){
  var z=st&&e.target.closest&&e.target.closest('#uh [data-uh],#uh [data-um]');
  if(z){e.preventDefault();if(z.hasAttribute('data-uh')){st.h=+z.getAttribute('data-uh');st.teil='m'}else st.m=+z.getAttribute('data-um');malen();return}
  var b=e.target.closest&&e.target.closest('[data-uh-btn],[data-uh-teil],[data-uh-x]');
  if(!b){if(st&&e.target.id==='uh-ov'&&Date.now()-zuletzt>400)zu();return}
  e.preventDefault();
  if(b.hasAttribute('data-uh-btn')){var inp=b.parentElement.querySelector('input[type=time]');if(inp)oeffnen(inp);return}
  if(!st)return;
  if(b.hasAttribute('data-uh-teil')){st.teil=b.getAttribute('data-uh-teil');malen();return}
  var x=b.getAttribute('data-uh-x');if(x==='ok')setzen(p2(st.h)+':'+p2(st.m));else if(x==='leer')setzen('');zu();
},true);
document.addEventListener('keydown',function(e){if(st&&e.key==='Escape')zu()});
function einbauen(r){(r.querySelectorAll?r:document).querySelectorAll('input[type=time]:not([data-uh])').forEach(function(i){
  i.dataset.uh='1';var w=document.createElement('span');w.className='uh-w';i.parentNode.insertBefore(w,i);w.appendChild(i);
  w.insertAdjacentHTML('beforeend','<button type="button" class="uh-btn" data-uh-btn="1" aria-label="Uhrzeit auf der Uhr w\u00e4hlen">\u{1F552}</button>')})}
document.head.insertAdjacentHTML('beforeend','<style>.uh-w{display:inline-flex;gap:6px;align-items:center;max-width:100%}.uh-w>input{flex:1;min-width:0}.uh-btn{flex:none;min-width:42px;min-height:42px;padding:0 8px;font-size:1.1rem;border-radius:10px}'
 +'#uh-ov{position:fixed;inset:0;z-index:1300;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:12px}#uh{background:var(--bg,#fff);color:var(--ink,#1b1b1b);border-radius:16px;padding:14px;box-shadow:0 10px 30px rgba(0,0,0,.35);width:268px}'
 +'.uh-kopf{display:flex;justify-content:center;align-items:center;gap:4px;font-size:2rem;font-weight:700;margin-bottom:10px}.uh-kopf button{font-size:2rem;font-weight:700;min-height:52px;padding:0 10px;border:0;border-radius:10px;background:transparent;color:var(--ink,#1b1b1b)}.uh-kopf button.a{background:var(--accbg,#e2efda);color:var(--acc,#217346)}'
 +'.uh-blatt{position:relative;width:240px;height:240px;border-radius:50%;background:var(--bar,#f1f1f1);margin:0 auto;touch-action:none;user-select:none}.uh-z{position:absolute;transform:translate(-50%,-50%);width:36px;height:36px;min-height:0;padding:0;border:0;border-radius:50%;background:transparent;color:var(--ink,#1b1b1b);font-size:.95rem;z-index:2}.uh-z.in{width:30px;height:30px;font-size:.75rem;opacity:.8}.uh-z.a{background:var(--acc,#217346);color:var(--onacc,#fff);opacity:1}'
 +'.uh-mitte{position:absolute;left:50%;top:50%;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:50%;background:var(--acc,#217346);z-index:1}.uh-zg{position:absolute;left:50%;bottom:50%;width:2px;margin-left:-1px;background:var(--acc,#217346);transform-origin:bottom center;z-index:1}'
 +'.uh-f{display:flex;gap:6px;align-items:center;margin-top:12px}.uh-f span{flex:1}.uh-f button{min-height:38px;padding:0 10px;border-radius:10px}.uh-ok{font-weight:700;background:var(--acc,#217346);color:var(--onacc,#fff);border-color:var(--acc,#217346)}</style>');
new MutationObserver(function(ms){ms.forEach(function(m){m.addedNodes.forEach(function(n){if(n.nodeType===1){if(n.matches&&n.matches('input[type=time]'))einbauen(n.parentNode);else einbauen(n)}})})}).observe(document.body,{childList:true,subtree:true});
einbauen(document);
})();
