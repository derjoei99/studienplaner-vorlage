// Schwebende App-Insel: Einstellungen links, persoenliche Schnellzugriffe und Menue rechts.
(function(){
  var DEFAULT=['home','heute','kalender','t_notizen','timer'];
  var d=document.createElement('nav');d.id='insel';d.setAttribute('aria-label','Schnellzugriff');
  document.body.appendChild(d);
  document.head.insertAdjacentHTML('beforeend','<style>footer{display:none!important}main{padding-bottom:96px!important}#insel{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(12px + env(safe-area-inset-bottom));z-index:50;display:flex;align-items:center;gap:2px;padding:6px 8px;border-radius:28px;background:var(--bg,#fff);border:1px solid var(--bd,#bbb);box-shadow:0 4px 16px rgba(0,0,0,.25);max-width:calc(100vw - 16px);overflow-x:auto;scrollbar-width:none}#insel::-webkit-scrollbar{display:none}#insel button{flex:none;min-width:48px;min-height:48px;border-radius:24px;border:0;background:transparent;font-size:1.3rem;line-height:1;padding:2px 6px;color:var(--ink,#1b1b1b)}#insel button span{display:block;font-size:.55rem;margin-top:2px}#insel button.a{background:var(--accbg,#e2efda);color:var(--acc,#217346);font-weight:700}#insel button[data-i=settings],#insel button[data-i=mehr]{font-size:1.25rem}#insel button:focus-visible{outline:3px solid var(--acc,#217346);outline-offset:1px}#insel-tools{margin-top:14px;padding-top:8px;border-top:1px solid var(--line,#ddd)}#insel-tools summary{min-height:42px;display:flex;align-items:center;font-weight:700;color:var(--acc,#217346)}#insel-tools .is-row{display:grid;grid-template-columns:1fr auto auto auto;align-items:center;gap:5px;padding:4px 0;border-bottom:1px solid var(--line,#ddd)}#insel-tools .is-row label{display:flex;gap:8px;align-items:center;min-height:40px}#insel-tools input{width:20px;height:20px;min-height:0}#insel-tools button{min-width:38px;min-height:38px;padding:2px 8px}#insel-tools .is-note{font-size:.82rem;opacity:.75}</style>');
  function pages(){return window.SP&&Array.isArray(SP.SEITEN)?SP.SEITEN.map(function(s){return{id:s[0],name:s[1]||'Studienfortschritt',icon:s[2]||'📄'}}):[]}
  function key(){return'sp2-insel-'+(window.SP&&SP.prof?SP.prof().id:'p0')}
  function read(){var p=pages(),saved;try{saved=JSON.parse(localStorage.getItem(key())||'null')}catch(e){}
    if(!Array.isArray(saved))saved=DEFAULT.slice();
    var valid=new Set(p.map(function(x){return x.id}));return saved.filter(function(x,i){return typeof x==='string'&&valid.has(x)&&saved.indexOf(x)===i})
  }
  function save(list){localStorage.setItem(key(),JSON.stringify(list));draw();settings()}
  function btn(id,icon,label,active){return'<button type="button" data-i="'+id+'" aria-label="'+label+'"'+(active?' aria-current="page" class="a"':'')+'>'+icon+'<span>'+label+'</span></button>'}
  function draw(){var p=pages(),prefs=read(),current=window.SP&&SP.SEITEN[SP.seite]?SP.SEITEN[SP.seite][0]:'';
    d.innerHTML=btn('settings','⚙','Einstellungen',false)+prefs.map(function(id){var x=p.find(function(y){return y.id===id});return x?btn(id,x.icon,x.name,id===current):''}).join('')+btn('mehr','⋯','Menü',false);
  }
  function settings(){var ov=document.getElementById('ov'),tiles=ov&&ov.querySelector('.tiles');if(!tiles)return;
    var box=ov.querySelector('#insel-tools');if(!box){box=document.createElement('details');box.id='insel-tools';box.innerHTML='<summary>Schnellzugriffe anpassen</summary><p class="is-note">Auswahl und Reihenfolge der Symbole in der unteren Leiste. Alle Bereiche bleiben über ⋯ erreichbar.</p><div class="is-list"></div>';tiles.insertAdjacentElement('afterend',box)}
    var list=box.querySelector('.is-list'),p=pages(),prefs=read();list.innerHTML=p.map(function(x){var i=prefs.indexOf(x.id),on=i>=0;return'<div class="is-row" data-pref="'+x.id+'"><label><input type="checkbox" data-toggle="'+x.id+'" '+(on?'checked':'')+'><span>'+x.icon+' '+x.name+'</span></label><button type="button" data-move="-1" data-id="'+x.id+'" aria-label="'+x.name+' nach oben" '+(!on||i===0?'disabled':'')+'>↑</button><button type="button" data-move="1" data-id="'+x.id+'" aria-label="'+x.name+' nach unten" '+(!on||i===prefs.length-1?'disabled':'')+'>↓</button><span>'+(on?i+1:'')+'</span></div>'}).join('');
  }
  function mark(){draw()}
  d.addEventListener('click',function(ev){var b=ev.target.closest('button');if(!b)return;var id=b.getAttribute('data-i'),ov=document.getElementById('ov');
    if(id==='mehr'){
      if(ov&&!ov.hidden){ov.hidden=true;return}
      var menuButton=document.getElementById('mb');if(menuButton)menuButton.click();return;
    }
    if(id==='settings'){
      if(!ov||ov.hidden){var settingsButton=document.getElementById('mb');if(settingsButton)settingsButton.click()}
      setTimeout(function(){var box=document.getElementById('insel-tools'),th=document.getElementById('th');if(box){box.open=true;box.scrollIntoView({block:'start',behavior:'smooth'})}else if(th)th.scrollIntoView({block:'start',behavior:'smooth'})},120);return;
    }
    if(!window.SP)return;var i=SP.SEITEN.findIndex(function(s){return s[0]===id});if(i>=0){if(ov)ov.hidden=true;SP.go(i)}
  });
  document.addEventListener('click',function(ev){var ov=document.getElementById('ov');if(!ov)return;
    var toggle=ev.target.closest('[data-toggle]');if(toggle){var prefs=read(),id=toggle.getAttribute('data-toggle');if(toggle.checked){if(prefs.indexOf(id)<0)prefs.push(id)}else prefs=prefs.filter(function(x){return x!==id});save(prefs);return}
    var move=ev.target.closest('[data-move]');if(move&&!move.disabled){var list=read(),i=list.indexOf(move.getAttribute('data-id')),j=i+Number(move.getAttribute('data-move'));if(i>=0&&j>=0&&j<list.length){var v=list[i];list[i]=list[j];list[j]=v;save(list)}}
  });
  var ov=document.getElementById('ov');if(ov){new MutationObserver(function(){settings();var b=document.getElementById('mb');if(b)b.setAttribute('aria-expanded',String(!ov.hidden))}).observe(ov,{childList:true,attributes:true,attributeFilter:['hidden']})}
  var main=document.querySelector('main');if(main)new MutationObserver(mark).observe(main,{childList:true});
  var n=0,iv=setInterval(function(){if(window.SP&&SP.SEITEN&&SP.SEITEN.length||++n>100){clearInterval(iv);draw();settings()}},100);
  var x0=0,y0=0,ok=false;
  document.addEventListener('touchstart',function(ev){var t=ev.touches[0];x0=t.clientX;y0=t.clientY;ok=ev.touches.length===1&&!ev.target.closest('textarea,input,select,.scroll,.ag-w,#insel,#ov,.tb,.seg')},{passive:true});
  document.addEventListener('touchend',function(ev){if(!ok||!window.SP)return;ok=false;var t=ev.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0;if(Math.abs(dx)<70||Math.abs(dx)<2*Math.abs(dy))return;var s=window.getSelection&&String(window.getSelection());if(s)return;SP.go(SP.seite+(dx<0?1:-1))},{passive:true});
})();
