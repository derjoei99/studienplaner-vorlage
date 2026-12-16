// Zusatz: schwebende Insel-Navigation unten, Wischen zwischen Seiten, Navigation per Seiten-ID.
// Rueckgaengig machen: die Zeile mit insel.js in index.html entfernen.
(function(){
  var T=[['home','\ud83c\udfe0','Home'],['heute','\ud83d\udcc5','Heute'],['kalender','\ud83d\uddd3','Kalender'],['t_notizen','\ud83d\udcdd','Notizen'],['timer','\u23f1','Timer'],['mehr','\u2630','Mehr']];
  document.head.insertAdjacentHTML('beforeend','<style>footer{display:none!important}main{padding-bottom:96px!important}#insel{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(12px + env(safe-area-inset-bottom));z-index:50;display:flex;gap:2px;padding:6px 8px;border-radius:28px;background:var(--bg,#fff);border:1px solid var(--bd,#bbb);box-shadow:0 4px 16px rgba(0,0,0,.25);max-width:calc(100vw - 16px)}#insel button{flex:none;min-width:48px;min-height:48px;border-radius:24px;border:0;background:transparent;font-size:1.3rem;line-height:1;padding:2px 6px;color:var(--ink,#1b1b1b)}#insel button span{display:block;font-size:.55rem;margin-top:2px}#insel button.a{background:var(--accbg,#e2efda);color:var(--acc,#217346);font-weight:700}</style>');
  var d=document.createElement('div');d.id='insel';
  d.innerHTML=T.map(function(t){return '<button type="button" data-i="'+t[0]+'" aria-label="'+t[2]+'">'+t[1]+'<span>'+t[2]+'</span></button>'}).join('');
  document.body.appendChild(d);
  function mark(){
    var s=window.SP&&SP.SEITEN[SP.seite],id=s?s[0]:'';
    d.querySelectorAll('button').forEach(function(b){b.classList.toggle('a',b.getAttribute('data-i')===id)});
  }
  d.addEventListener('click',function(ev){
    var b=ev.target.closest('button');if(!b||!window.SP)return;
    var id=b.getAttribute('data-i');
    if(id==='mehr'){var m=document.getElementById('mb');if(m)m.click();return}
    var i=SP.SEITEN.findIndex(function(s){return s[0]===id});
    if(i>=0){var ov=document.getElementById('ov');if(ov)ov.hidden=true;SP.go(i)}
  });
  var x0=0,y0=0,ok=false;
  document.addEventListener('touchstart',function(ev){
    var t=ev.touches[0];x0=t.clientX;y0=t.clientY;
    ok=ev.touches.length===1&&!ev.target.closest('textarea,input,select,.scroll,.ag-w,#insel,#ov,.tb,.seg');
  },{passive:true});
  document.addEventListener('touchend',function(ev){
    if(!ok||!window.SP)return;ok=false;
    var t=ev.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0;
    if(Math.abs(dx)<70||Math.abs(dx)<2*Math.abs(dy))return;
    var s=window.getSelection&&String(window.getSelection());if(s)return;
    SP.go(SP.seite+(dx<0?1:-1));
  },{passive:true});
  function start(){
    var m=document.querySelector('main');
    if(m)new MutationObserver(mark).observe(m,{childList:true});
    mark();
  }
  var n=0,iv=setInterval(function(){if(window.SP&&SP.SEITEN&&SP.SEITEN.length||++n>100){clearInterval(iv);start()}},100);
})();
