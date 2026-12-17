(function(){
  var m=document.querySelector('main'),cur=0;
  var st=document.createElement('style');
  st.textContent='.tnav{display:flex;align-items:center;justify-content:space-between;gap:6px;margin:2px 0}.tnav span.cl{flex:1;min-width:0;font-size:.9rem;font-weight:600;color:var(--acc,#217346);line-height:1.25;overflow-wrap:anywhere}.tnav button{min-width:42px;min-height:36px;font-weight:700;color:var(--acc,#217346)}.tnav button:disabled{opacity:.3}.scroll table{min-width:0}td.tt{white-space:normal;max-width:46vw;overflow-wrap:anywhere;line-height:1.25}body.excel-mode .scroll[data-tn][data-excel="1"]{border:1px solid var(--accbd,#a9d08e);border-radius:6px}body.excel-mode .scroll[data-tn][data-excel="1"] table{min-width:max-content}body.excel-mode .scroll[data-tn][data-excel="1"] td[contenteditable="true"],body.excel-mode .scroll[data-tn][data-excel="1"] [data-excel-value][contenteditable="true"]{cursor:text;background:var(--bg,#fff);outline:none}body.excel-mode .scroll[data-tn][data-excel="1"] td[contenteditable="true"]:focus,body.excel-mode .scroll[data-tn][data-excel="1"] [data-excel-value][contenteditable="true"]:focus{outline:2px solid var(--acc,#217346);outline-offset:-2px;background:var(--accbg,#e2efda)}';
  document.head.appendChild(st);
  function modeKey(){var p=[];try{p=JSON.parse(localStorage.getItem('sp2-profile')||'[]')}catch(e){}var id=localStorage.getItem('sp2-aktiv')||(p[0]&&p[0].id)||'p0';return'sp2-excel-mode-'+id}
  function isExcel(){return localStorage.getItem(modeKey())==='1'}
  function names(t){return[].slice.call(t.rows[0].cells).map(function(c){return c.textContent.trim()})}
  function wechsel(ths){var fix=ths.indexOf('Titel')>-1?'Titel':'Fach',r=[];ths.forEach(function(x,i){if(x!==''&&x!==fix)r.push(i)});return r}
  function maxK(){var mx=0;m.querySelectorAll('.scroll[data-tn]').forEach(function(s){var t=s.querySelector('table');if(!t||!t.rows.length)return;var n=wechsel(names(t)).length;if(n-1>mx)mx=n-1});return mx}
  function editNode(c,enabled){var value=c.querySelector('[data-excel-value]'),node=value||c;if(value){c.removeAttribute('contenteditable');c.removeAttribute('tabindex')}node.contentEditable=enabled?'true':'false';if(enabled){node.tabIndex=0;node.spellcheck=false}else node.removeAttribute('tabindex')}
  function apply(){
    var detailed=isExcel();document.body.classList.toggle('excel-mode',detailed);
    m.querySelectorAll('.scroll[data-tn]').forEach(function(s){
      var t=s.querySelector('table');if(!t||!t.rows.length)return;
      var ths=names(t),sw=wechsel(ths),ti=ths.indexOf('Titel'),nav=s.previousElementSibling,l=nav&&nav.querySelector('.cl'),tog=nav&&nav.querySelector('[data-excel]');
      s.dataset.excel=detailed?'1':'0';
      if(tog){tog.textContent=detailed?'Zur Kompaktansicht':'Zur Detailansicht';tog.setAttribute('aria-label',detailed?'Zur Kompaktansicht wechseln; besser auf dem Handy':'Zur Detailansicht wechseln; besser auf dem Laptop');tog.title=detailed?'Kompaktansicht: besser auf dem Handy':'Detailansicht: besser auf dem Laptop';tog.removeAttribute('aria-pressed')}
      if(detailed){
        [].slice.call(t.rows).forEach(function(r){[].slice.call(r.cells).forEach(function(c){c.style.display='';c.classList.remove('tt');editNode(c,!!c.dataset.excelCol&&!c.hasAttribute('data-excel-readonly'))})});
        if(l)l.textContent='Detailansicht · besser auf dem Laptop';
        var prev=nav&&nav.querySelector('[data-cs="-1"]'),next=nav&&nav.querySelector('[data-cs="1"]');if(prev)prev.disabled=true;if(next)next.disabled=true;
        return;
      }
      if(!sw.length)return;
      var k=Math.max(0,Math.min(cur,sw.length-1));
      [].slice.call(t.rows).forEach(function(r,ri){[].slice.call(r.cells).forEach(function(c,i){c.style.display=(sw.indexOf(i)>-1&&i!==sw[k])?'none':'';c.classList.toggle('tt',i===ti&&ri>0);editNode(c,false)})});
      if(l)l.textContent='Kompaktansicht · besser auf dem Handy · '+ths[sw[k]]+' ('+(k+1)+'/'+sw.length+')';
      var p=nav&&nav.querySelector('[data-cs="-1"]'),n=nav&&nav.querySelector('[data-cs="1"]');if(p)p.disabled=k===0;if(n)n.disabled=k>=sw.length-1;
    });
  }
  function add(){var neu=false;m.querySelectorAll('.scroll:not([data-tn])').forEach(function(s){s.setAttribute('data-tn','1');var b=document.createElement('div');b.className='tnav';b.innerHTML='<button type="button" data-cs="-1" aria-label="Vorherige Tabellenspalte">&lt;</button><span class="cl"></span><button type="button" data-cs="1" aria-label="Nächste Tabellenspalte">&gt;</button><button type="button" data-excel aria-label="Zur Detailansicht wechseln; besser auf dem Laptop" title="Detailansicht: besser auf dem Laptop">Zur Detailansicht</button>';s.parentNode.insertBefore(b,s);neu=true});if(neu)apply()}
  new MutationObserver(add).observe(m,{childList:true,subtree:true});
  m.addEventListener('click',function(e){var x=e.target.closest('button[data-excel]');if(x){localStorage.setItem(modeKey(),isExcel()?'0':'1');cur=0;apply();return}var c=e.target.closest('[data-cs]');if(c&&!c.disabled){cur=Math.max(0,Math.min(maxK(),cur+Number(c.getAttribute('data-cs'))));apply()}});
  m.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.closest('[contenteditable="true"]')){e.preventDefault();e.target.blur()}});
  add();
})();
