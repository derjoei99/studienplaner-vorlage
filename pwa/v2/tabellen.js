(function(){
var m=document.querySelector('main');
var st=document.createElement('style');
st.textContent='.tnav{display:flex;align-items:center;justify-content:space-between;margin:2px 0}.tnav span{font-size:.8rem;color:#666}.tnav button{width:56px;min-height:36px;font-weight:700;color:#217346}';
document.head.appendChild(st);
function add(){
  m.querySelectorAll('.scroll:not([data-tn])').forEach(function(s){
    s.setAttribute('data-tn','1');
    var b=document.createElement('div');
    b.className='tnav';
    b.innerHTML='<button type="button" data-ts="-1">&lt;</button><span>Tabelle</span><button type="button" data-ts="1">&gt;</button>';
    s.parentNode.insertBefore(b,s);
    requestAnimationFrame(function(){b.style.display=s.scrollWidth>s.clientWidth+2?'flex':'none'});
  });
}
new MutationObserver(add).observe(m,{childList:true,subtree:true});
m.addEventListener('click',function(e){
  var t=e.target.closest('[data-ts]');
  if(!t)return;
  var s=t.parentNode.nextElementSibling;
  if(s)s.scrollBy({left:Number(t.getAttribute('data-ts'))*s.clientWidth*0.8,behavior:'smooth'});
});
add();
})();
