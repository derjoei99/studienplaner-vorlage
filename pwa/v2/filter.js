// Zusatz: Sortieren und Filtern wie in Excel. In jeder Spaltenueberschrift ein Knopf mit A-Z, Z-A, Suche und Werteliste.
// Einstellungen werden pro Tab und Tabelle gespeichert und nach jedem Neuaufbau wieder angewendet.
// Rueckgaengig machen: die Zeile mit filter.js in index.html entfernen.
(function(){
var main=document.querySelector('main');if(!main)return;
var K='sp2-tabfilter',LEER='(leer)';
function lies(){try{return JSON.parse(localStorage.getItem(K)||'{}')}catch(e){return{}}}
function schreib(o){localStorage.setItem(K,JSON.stringify(o))}
function esc(s){return String(s==null?'':s).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split('"').join('&quot;')}
function seite(){var S=window.SP&&SP.SEITEN;var k=S&&S[SP.seite];return k?k[0]:'?'}
function tabName(t){var e=t.closest('.scroll,.sheet-scroll,section')||t;while(e&&e!==main){var p=e.previousElementSibling;while(p){if(/^H[1-4]$/.test(p.tagName))return p.textContent.trim();var h=p.querySelector&&p.querySelector('h2,h3');if(h&&!p.classList.contains('tnav'))return h.textContent.trim();p=p.previousElementSibling}e=e.parentElement}return''}
function tKey(t){return seite()+'|'+tabName(t)}
function kopf(th){var c=th.cloneNode(true);c.querySelectorAll('.tf-btn,.sp-griff').forEach(function(x){x.remove()});return c.textContent.trim()}
function kopfzeile(t){return t.querySelector('tr')}
function spalte(t,name){var h=kopfzeile(t);if(!h)return-1;var l=Array.prototype.slice.call(h.children);for(var i=0;i<l.length;i++)if(l[i].tagName==='TH'&&kopf(l[i])===name)return i;return-1}
// Datenzeilen mit angehaengten Zusatzzeilen (z. B. ToDos), die beim Sortieren mitwandern.
function gruppen(t){var out=[],g=null;Array.prototype.forEach.call(t.querySelectorAll('tr'),function(r){if(r===kopfzeile(t)||r.closest('table')!==t)return;if(r.classList.contains('schritte-tr')&&g){g.push(r);return}if(!r.querySelector('td'))return;g=[r];out.push(g)});return out}
function wert(td){if(!td)return'';var s=td.querySelector('select');if(s){var o=s.options[s.selectedIndex];return o&&o.value!==''?o.text.trim():''}
  var v=td.querySelector('[data-excel-value]');var c=(v||td).cloneNode(true);c.querySelectorAll('button,small,.sp-zgriff,.sp-griff,input').forEach(function(x){x.remove()});return c.textContent.replace(/\s+/g,' ').trim()}
function schl(v){var m=/^(\d{2})\.(\d{2})\.(\d{4})/.exec(v);if(m)return[0,m[3]+m[2]+m[1]];m=/^(\d{1,2}):(\d{2})/.exec(v);if(m)return[0,'T'+String(m[1]).padStart(2,'0')+m[2]];var n=Number(String(v).replace(',','.'));if(v!==''&&!isNaN(n))return[1,n];return[2,v.toLocaleLowerCase('de')]}
function vergleich(a,b){var x=schl(a),y=schl(b);if(a===''&&b!=='')return 1;if(b===''&&a!=='')return-1;if(x[0]!==y[0])return x[0]-y[0];if(x[0]===1)return x[1]-y[1];return String(x[1]).localeCompare(String(y[1]),'de')}
function anwenden(t){
  var o=lies()[tKey(t)];var gs=gruppen(t);if(!gs.length)return;
  var aktiv={};
  // Filter
  gs.forEach(function(g){var weg=false;if(o&&o.f)Object.keys(o.f).forEach(function(n){var i=spalte(t,n);if(i<0)return;aktiv[n]=1;var v=wert(g[0].children[i])||LEER;if(o.f[n].indexOf(v)>=0)weg=true});
    g.forEach(function(r){if(weg){r.dataset.tfAus='1';r.style.display='none'}else if(r.dataset.tfAus){delete r.dataset.tfAus;r.style.display=''}})});
  // Sortierung
  if(o&&o.s){var i=spalte(t,o.s);if(i>=0){
    var soll=gs.slice().sort(function(a,b){var c=vergleich(wert(a[0].children[i]),wert(b[0].children[i]));return o.d==='za'?-c:c});
    var ist=gs.map(function(g){return g[0]}),neu=soll.map(function(g){return g[0]});
    if(ist.some(function(r,k){return r!==neu[k]})){var p=gs[0][0].parentNode;soll.forEach(function(g){g.forEach(function(r){p.appendChild(r)})})}
    aktiv[o.s]=1}}
  Array.prototype.forEach.call(kopfzeile(t).children,function(th){var b=th.querySelector('.tf-btn');if(!b)return;var n=kopf(th);var an=!!aktiv[n];b.classList.toggle('an',an);var sym=o&&o.s===n?(o.d==='za'?'\u25bc':'\u25b2'):(an?'\u29e9':'\u25be');if(b.dataset.i!==sym)b.dataset.i=sym});
}
function einbauen(){
  main.querySelectorAll('table').forEach(function(t){
    var h=kopfzeile(t);if(!h||!h.querySelector('th'))return;
    Array.prototype.forEach.call(h.children,function(th){if(th.tagName!=='TH'||th.querySelector('.tf-btn')||!kopf(th)||/^Aktionen$/.test(kopf(th)))return;
      var g=th.querySelector('.sp-griff'),b=document.createElement('button');b.type='button';b.className='tf-btn';b.dataset.i='\u25be';b.setAttribute('aria-label','Sortieren und filtern: '+kopf(th));
      if(g)th.insertBefore(b,g);else th.appendChild(b)});
    anwenden(t);
  });
}
// Auswahlfenster
var offen=null;
function fenster(th){
  var t=th.closest('table'),n=kopf(th),i=spalte(t,n),o=lies()[tKey(t)]||{},aus=(o.f&&o.f[n])||[];
  var z={};gruppen(t).forEach(function(g){var v=wert(g[0].children[i])||LEER;z[v]=(z[v]||0)+1});
  var werte=Object.keys(z).sort(function(a,b){return a===LEER?1:b===LEER?-1:vergleich(a,b)});
  offen={t:t,n:n};
  var h='<div id="tf" role="dialog" aria-label="Sortieren und filtern"><b>'+esc(n)+'</b>'
   +'<div class="tf-r"><button type="button" data-tf="az">A\u2192Z sortieren</button><button type="button" data-tf="za">Z\u2192A sortieren</button></div>'
   +'<input type="search" id="tf-q" placeholder="Suchen" autocomplete="off">'
   +'<label class="tf-all"><input type="checkbox" id="tf-all"'+(aus.length?'':' checked')+'> (Alle ausw\u00e4hlen)</label><div id="tf-l">'
   +werte.map(function(v){return'<label><input type="checkbox" value="'+esc(v)+'"'+(aus.indexOf(v)<0?' checked':'')+'> <span>'+esc(v)+'</span> <small>'+z[v]+'</small></label>'}).join('')
   +'</div><div class="tf-r"><button type="button" data-tf="reset">Filter l\u00f6schen</button><span></span><button type="button" data-tf="ok" class="tf-ok">OK</button></div>'
   +'<button type="button" data-tf="allesweg" class="tf-klein">Alle Filter und Sortierung dieser Tabelle l\u00f6schen</button></div>';
  zu();document.body.insertAdjacentHTML('beforeend',h);
  var f=document.getElementById('tf'),r=th.getBoundingClientRect(),w=Math.min(280,innerWidth-16);
  f.style.left=Math.max(8,Math.min(r.left,innerWidth-w-8))+'px';f.style.top=Math.min(r.bottom+4,innerHeight-f.offsetHeight-8)+'px';f.style.width=w+'px';
}
function zu(){var f=document.getElementById('tf');if(f)f.remove();}
function speichere(fn){var a=lies(),k=tKey(offen.t),o=a[k]||{};fn(o);if(!o.f||!Object.keys(o.f).length)delete o.f;if(!o.s)delete o.s,delete o.d;if(Object.keys(o).length)a[k]=o;else delete a[k];schreib(a);anwenden(offen.t)}
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('.tf-btn');
  if(b){e.preventDefault();e.stopPropagation();fenster(b.closest('th'));return}
  var f=document.getElementById('tf');if(!f)return;
  if(!e.target.closest('#tf')){zu();return}
  var x=e.target.closest('[data-tf]');if(!x)return;e.preventDefault();
  var w=x.getAttribute('data-tf'),n=offen.n;
  if(w==='az'||w==='za'){speichere(function(o){o.s=n;o.d=w});zu()}
  else if(w==='reset'){speichere(function(o){if(o.f)delete o.f[n]});zu()}
  else if(w==='allesweg'){speichere(function(o){delete o.f;delete o.s;delete o.d});zu()}
  else if(w==='ok'){var aus=Array.prototype.filter.call(f.querySelectorAll('#tf-l input'),function(c){return!c.checked}).map(function(c){return c.value});
    speichere(function(o){o.f=o.f||{};if(aus.length)o.f[n]=aus;else delete o.f[n]});zu()}
},true);
document.addEventListener('input',function(e){if(e.target.id!=='tf-q')return;var q=e.target.value.toLocaleLowerCase('de');document.querySelectorAll('#tf-l label').forEach(function(l){l.style.display=l.textContent.toLocaleLowerCase('de').indexOf(q)>=0?'':'none'})});
document.addEventListener('change',function(e){if(e.target.id==='tf-all'){var v=e.target.checked;document.querySelectorAll('#tf-l label').forEach(function(l){if(l.style.display!=='none')l.querySelector('input').checked=v})}});
document.addEventListener('keydown',function(e){if(e.key==='Escape')zu()});
document.head.insertAdjacentHTML('beforeend','<style>.tf-btn::after{content:attr(data-i)}.tf-btn{min-height:0!important;min-width:0!important;height:22px;width:22px;padding:0!important;margin-left:4px;border-radius:5px;font-size:.75rem;line-height:1;vertical-align:middle;opacity:.55}.tf-btn.an{opacity:1;background:var(--acc,#217346);color:var(--onacc,#fff);border-color:var(--acc,#217346)}th:hover .tf-btn{opacity:1}'
 +'#tf{position:fixed;z-index:1250;background:var(--bg,#fff);color:var(--ink,#1b1b1b);border:1px solid var(--bd,#bbb);border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.3);padding:10px;display:flex;flex-direction:column;gap:6px;max-height:70vh}#tf .tf-r{display:flex;gap:6px;align-items:center}#tf .tf-r span{flex:1}#tf .tf-r button{min-height:34px;padding:0 8px;border-radius:8px;font-size:.85rem}#tf input[type=search]{min-height:34px}'
 +'#tf-l{overflow:auto;max-height:40vh;border:1px solid var(--line,#ddd);border-radius:8px;padding:4px 6px}#tf label{display:flex;align-items:center;gap:6px;min-height:30px;font-size:.9rem}#tf label input{width:18px;height:18px;min-height:0;flex:none}#tf label span{flex:1;overflow-wrap:anywhere}#tf label small{opacity:.6}.tf-ok{font-weight:700;background:var(--acc,#217346);color:var(--onacc,#fff);border-color:var(--acc,#217346)}.tf-klein{min-height:30px;font-size:.78rem;opacity:.8;border-radius:8px}@media print{.tf-btn{display:none}}</style>');
var plan=0;new MutationObserver(function(){if(plan)return;plan=setTimeout(function(){plan=0;einbauen()},30)}).observe(main,{childList:true,subtree:true});
einbauen();
})();
