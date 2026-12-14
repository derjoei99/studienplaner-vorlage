(function(){
var m=document.querySelector('main'),cur=0;
var st=document.createElement('style');
st.textContent='.tnav{display:flex;align-items:center;justify-content:space-between;margin:2px 0}.tnav span{font-size:.9rem;font-weight:600;color:var(--acc,#217346)}.tnav button{width:56px;min-height:36px;font-weight:700;color:var(--acc,#217346)}.tnav button:disabled{opacity:.3}.scroll table{min-width:0}td.tt{white-space:normal;max-width:46vw;overflow-wrap:anywhere;line-height:1.25}';
document.head.appendChild(st);
function names(t){return [].slice.call(t.rows[0].cells).map(function(c){return c.textContent.trim()})}
function wechsel(ths){
  var fix=ths.indexOf('Titel')>-1?'Titel':'Fach',r=[];
  ths.forEach(function(x,i){if(x!==''&&x!==fix)r.push(i)});
  return r;
}
function maxK(){
  var mx=0;
  m.querySelectorAll('.scroll[data-tn]').forEach(function(s){
    var n=wechsel(names(s.querySelector('table'))).length;
    if(n-1>mx)mx=n-1;
  });
  return mx;
}
function apply(){
  m.querySelectorAll('.scroll[data-tn]').forEach(function(s){
    var t=s.querySelector('table'),ths=names(t),sw=wechsel(ths),ti=ths.indexOf('Titel');
    if(!sw.length)return;
    var k=Math.max(0,Math.min(cur,sw.length-1));
    [].slice.call(t.rows).forEach(function(r,ri){
      [].slice.call(r.cells).forEach(function(c,i){
        c.style.display=(sw.indexOf(i)>-1&&i!==sw[k])?'none':'';
        if(i===ti&&ri>0)c.classList.add('tt');
      });
    });
    var nav=s.previousElementSibling,l=nav.querySelector('.cl');
    if(l)l.textContent=ths[sw[k]]+' ('+(k+1)+'/'+sw.length+')';
    nav.querySelector('[data-cs="-1"]').disabled=k===0;
    nav.querySelector('[data-cs="1"]').disabled=k>=sw.length-1;
  });
}
function add(){
  var neu=false;
  m.querySelectorAll('.scroll:not([data-tn])').forEach(function(s){
    s.setAttribute('data-tn','1');
    var b=document.createElement('div');
    b.className='tnav';
    b.innerHTML='<button type="button" data-cs="-1">&lt;</button><span class="cl"></span><button type="button" data-cs="1">&gt;</button>';
    s.parentNode.insertBefore(b,s);
    neu=true;
  });
  if(neu)apply();
}
new MutationObserver(add).observe(m,{childList:true,subtree:true});
m.addEventListener('click',function(e){
  var c=e.target.closest('[data-cs]');
  if(c&&!c.disabled){cur=Math.max(0,Math.min(maxK(),cur+Number(c.getAttribute('data-cs'))));apply()}
});
add();
})();
