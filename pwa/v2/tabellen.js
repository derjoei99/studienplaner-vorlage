(function(){
var m=document.querySelector('main'),cur=0;
var st=document.createElement('style');
st.textContent='.tnav{display:flex;align-items:center;justify-content:space-between;margin:2px 0}.tnav span{font-size:.9rem;font-weight:600;color:#217346}.tnav button{width:56px;min-height:36px;font-weight:700;color:#217346}td.tt{white-space:nowrap;max-width:46vw;overflow:hidden;text-overflow:ellipsis;cursor:pointer}td.tt.open{white-space:normal;max-width:none;overflow:visible}';
document.head.appendChild(st);
function names(t){return [].slice.call(t.rows[0].cells).map(function(c){return c.textContent.trim()})}
function wechsel(ths){
  var fix=ths.indexOf('Titel')>-1?'Titel':'Fach',r=[];
  ths.forEach(function(x,i){if(x!==''&&x!==fix)r.push(i)});
  return r;
}
function apply(){
  m.querySelectorAll('.scroll[data-tn]').forEach(function(s){
    var t=s.querySelector('table'),ths=names(t),sw=wechsel(ths),ti=ths.indexOf('Titel');
    if(!sw.length)return;
    var k=((cur%sw.length)+sw.length)%sw.length;
    [].slice.call(t.rows).forEach(function(r,ri){
      [].slice.call(r.cells).forEach(function(c,i){
        c.style.display=(sw.indexOf(i)>-1&&i!==sw[k])?'none':'';
        if(i===ti&&ri>0){c.classList.add('tt');c.title=c.textContent}
      });
    });
    var l=s.previousElementSibling.querySelector('.cl');
    if(l)l.textContent=ths[sw[k]]+' ('+(k+1)+'/'+sw.length+')';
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
  if(c){cur+=Number(c.getAttribute('data-cs'));apply();return}
  var t=e.target.closest('td.tt');
  if(t)t.classList.toggle('open');
});
add();
})();
