(function(){
var m=document.querySelector('main'),cur=0;
var st=document.createElement('style');
st.textContent='.tnav{display:flex;align-items:center;justify-content:space-between;margin:2px 0}.tnav span{font-size:.9rem;font-weight:600;color:#217346}.tnav button{width:56px;min-height:36px;font-weight:700;color:#217346}';
document.head.appendChild(st);
function names(t){return [].slice.call(t.rows[0].cells).map(function(c){return c.textContent.trim()})}
function wechsel(ths){var r=[];ths.forEach(function(x,i){if(x!==''&&x!=='Titel')r.push(i)});return r}
function setup(s){
  var t=s.querySelector('table'),ths=names(t),ev=ths.indexOf('Titel')>-1&&ths.indexOf('Datum')>-1;
  var b=document.createElement('div');
  b.className='tnav';
  if(ev){
    s.setAttribute('data-tm','ev');
    b.innerHTML='<button type="button" data-cs="-1">&lt;</button><span class="cl"></span><button type="button" data-cs="1">&gt;</button>';
  }else{
    b.innerHTML='<button type="button" data-ts="-1">&lt;</button><span>Tabelle</span><button type="button" data-ts="1">&gt;</button>';
    requestAnimationFrame(function(){b.style.display=s.scrollWidth>s.clientWidth+2?'flex':'none'});
  }
  s.parentNode.insertBefore(b,s);
}
function apply(){
  m.querySelectorAll('.scroll[data-tm="ev"]').forEach(function(s){
    var t=s.querySelector('table'),ths=names(t),sw=wechsel(ths);
    if(!sw.length)return;
    var k=((cur%sw.length)+sw.length)%sw.length;
    [].slice.call(t.rows).forEach(function(r){
      [].slice.call(r.cells).forEach(function(c,i){c.style.display=(sw.indexOf(i)>-1&&i!==sw[k])?'none':''});
    });
    var l=s.previousElementSibling.querySelector('.cl');
    if(l)l.textContent=ths[sw[k]]+' ('+(k+1)+'/'+sw.length+')';
  });
}
function add(){
  if(m.querySelector('[data-cm]'))return;
  var neu=false;
  m.querySelectorAll('.scroll:not([data-tn])').forEach(function(s){
    s.setAttribute('data-tn','1');
    setup(s);
    neu=true;
  });
  if(neu)apply();
}
new MutationObserver(add).observe(m,{childList:true,subtree:true});
m.addEventListener('click',function(e){
  var c=e.target.closest('[data-cs]');
  if(c){cur+=Number(c.getAttribute('data-cs'));apply();return}
  var t=e.target.closest('[data-ts]');
  if(!t)return;
  var s=t.parentNode.nextElementSibling;
  if(s)s.scrollBy({left:Number(t.getAttribute('data-ts'))*s.clientWidth*0.8,behavior:'smooth'});
});
add();
})();
