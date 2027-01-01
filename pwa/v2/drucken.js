// Zusatz: Druck-Baukasten. Bausteine per Ziehen anordnen, an- und abwaehlen, Zeitraum und Format waehlen, dann drucken.
// Nur auf Tabs, wo Drucken sinnvoll ist. Nutzt die Druckfunktion des Browsers (dort auch "Als PDF speichern").
// Die bestehende Kalender-PDF bleibt unveraendert. Rueckgaengig machen: die Zeile mit drucken.js in index.html entfernen.
(function(){
var main=document.querySelector('main');if(!main)return;
var TABS=['kalender','termine','erledigungen','fristen','fortschritt','heute'];
var BAU=[['ansicht','Aktuelle Ansicht'],['termine','Terminliste'],['aufgaben','Offene Aufgaben und Fristen'],['noten','Notenschnitt']];
var K='sp2-druckbau';
function esc(s){return String(s==null?'':s).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split('"').join('&quot;')}
function fd(s){return s?String(s).split('-').reverse().join('.'):''}
function tab(){var S=window.SP&&SP.SEITEN;var k=S&&S[SP.seite];return k||null}
function tabId(){var k=tab();return k?k[0]:''}
function lies(){try{return JSON.parse(localStorage.getItem(K)||'null')}catch(e){return null}}
function standard(){var kal=tabId()==='kalender';return{reihe:BAU.map(function(b){return b[0]}),an:{ansicht:true,termine:kal,aufgaben:!kal&&tabId()!=='fortschritt',noten:tabId()==='fortschritt'},quer:kal}}
function einst(){var e=lies()||{},s=standard(),t=tabId();var x=e[t]||s;BAU.forEach(function(b){if(x.reihe.indexOf(b[0])<0)x.reihe.push(b[0])});return x}
function speichern(x){var e=lies()||{};e[tabId()]=x;localStorage.setItem(K,JSON.stringify(e))}
function iso(d){return window.SPG?SPG.iso(d):d.toISOString().slice(0,10)}
// Sichtbarer Zeitraum im Kalender, sonst heute bis 30 Tage.
function zeitraum(){
  var l=[];
  main.querySelectorAll('[data-d],[data-agd]').forEach(function(e){var v=e.getAttribute('data-d')||e.getAttribute('data-agd');if(/^\d{4}-\d{2}-\d{2}$/.test(v))l.push(v)});
  main.querySelectorAll('[data-agm]').forEach(function(e){var v=e.getAttribute('data-agm');if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return;var d=new Date(v+'T12:00:00');l.push(v);l.push(iso(new Date(d.getFullYear(),d.getMonth()+1,0)))});
  if(l.length){l.sort();return{von:l[0],bis:l[l.length-1]}}
  var h=new Date(),b=new Date();b.setDate(b.getDate()+30);return{von:iso(h),bis:iso(b)};
}
function fachInfo(){var db=window.SPG&&SPG.daten()||{},f={};(db.fach||[]).forEach(function(x){f[x.id]=x});return{db:db,f:f}}
function farbe(f){return f&&typeof f.farbe==='string'&&/^#[0-9a-fA-F]{3,8}$/.test(f.farbe)?f.farbe:'#888888'}
function liste(arten,z){
  var I=fachInfo(),r=SPG.filtern(I.db,{von:z.von,bis:z.bis}).filter(function(x){return arten.indexOf(x.typ)>=0});
  if(arten.indexOf('erledigung')>=0&&arten.length===1)r=r.filter(function(x){return x.eintrag.status_eingabe!=='erledigt'});
  if(!r.length)return'<p>Keine Eintr\u00e4ge in diesem Zeitraum.</p>';
  var h='<table class="db-t"><thead><tr><th>Datum</th><th>Zeit</th><th>Titel</th><th>Fach</th><th>Art</th><th>Status</th></tr></thead><tbody>';
  r.forEach(function(x){var e=x.eintrag,f=I.f[e.fach_id],c=farbe(f);
    h+='<tr style="border-left:6px solid '+c+'"><td class="db-d">'+fd(x.datum)+'</td><td>'+esc(e.von?e.von+(e.bis?'\u2013'+e.bis:''):'')+'</td><td class="db-ti">'+esc(e.titel)+'</td><td>'+(f?esc(f.kurzname||f.name):'')+'</td><td>'+esc(e.art||(x.typ==='erledigung'?'Aufgabe':''))+'</td><td>'+esc(e.status_eingabe||'')+'</td></tr>'});
  return h+'</tbody></table>';
}
function modeKey(){var p=[];try{p=JSON.parse(localStorage.getItem('sp2-profile')||'[]')}catch(e){}var id=localStorage.getItem('sp2-aktiv')||(p[0]&&p[0].id)||'p0';return'sp2-excel-mode-'+id}
function inDetail(fn){var k=modeKey(),alt=localStorage.getItem(k);if(alt==='1'){fn();return}
  localStorage.setItem(k,'1');document.body.classList.add('excel-mode');if(window.SP&&SP.render)SP.render();
  setTimeout(function(){try{fn()}finally{if(alt==null)localStorage.removeItem(k);else localStorage.setItem(k,alt);document.body.classList.remove('excel-mode');if(window.SP&&SP.render)SP.render()}},350)}
function ansicht(){
  var c=document.createElement('div');
  Array.prototype.forEach.call(main.children,function(e){if(e.id==='druck-leiste'||e.id==='druck-bau'||e.id==='es')return;c.appendChild(e.cloneNode(true))});
  c.querySelectorAll('button:not(.fach-open),details,form,input[type=checkbox],select:not(.fach-zu),.sp-griff,.sp-zgriff,.kal-zeitfenster,.kal-hinweis').forEach(function(e){e.remove()});
  c.querySelectorAll('select.fach-zu').forEach(function(s){var o=s.options[s.selectedIndex];var sp=document.createElement('span');sp.textContent=o&&o.value?o.text:'';s.replaceWith(sp)});
  return c.innerHTML;
}
function block(id,z){
  var t=tab(),n=t&&(t[1]||t[0])||'';
  if(id==='ansicht')return'<section class="db-b">'+ansicht()+'</section>';
  if(id==='termine')return'<section class="db-b"><h2>Termine '+fd(z.von)+' bis '+fd(z.bis)+'</h2>'+liste(['termin'],z)+'</section>';
  if(id==='aufgaben')return'<section class="db-b"><h2>Offene Aufgaben und Fristen '+fd(z.von)+' bis '+fd(z.bis)+'</h2>'+liste(['erledigung'],z)+'</section>';
  if(id==='noten'){var s=SPG.notenschnitt();return'<section class="db-b"><h2>Notenschnitt</h2><p class="db-gross">'+(s.schnitt==null?'Noch keine Noten mit ECTS.':String(s.schnitt).replace('.',','))+'</p><p>'+s.faecher+' F\u00e4cher mit Note, '+String(s.ects).replace('.',',')+' ECTS gewichtet</p></section>'}
  return'';
}
function panel(){
  var x=einst(),z=zeitraum();
  var h='<div id="druck-bau" role="dialog" aria-label="Druck zusammenstellen"><div class="db-k"><b>Druck zusammenstellen</b><button type="button" data-db="zu" aria-label="Schlie\u00dfen">\u2715</button></div><p class="db-h">Bausteine ziehen, um die Reihenfolge zu \u00e4ndern. H\u00e4kchen w\u00e4hlt aus, was gedruckt wird.</p><ol id="db-l">';
  x.reihe.forEach(function(id){var b=BAU.filter(function(y){return y[0]===id})[0];if(!b)return;h+='<li data-id="'+id+'"><span class="db-g" aria-label="Ziehen">\u2630</span><label><input type="checkbox" data-db-an="'+id+'"'+(x.an[id]?' checked':'')+'> '+b[1]+'</label><button type="button" data-db-up="'+id+'" aria-label="Nach oben">\u2191</button><button type="button" data-db-dn="'+id+'" aria-label="Nach unten">\u2193</button></li>'});
  h+='</ol><div class="db-z"><label>Von<input type="date" id="db-von" value="'+z.von+'"></label><label>Bis<input type="date" id="db-bis" value="'+z.bis+'"></label><label class="db-q"><input type="checkbox" id="db-quer"'+(x.quer?' checked':'')+'> Querformat</label></div><div class="db-k"><button type="button" data-db="los" class="db-los">\u{1F5A8} Drucken</button><button type="button" data-db="reset">Zur\u00fccksetzen</button></div></div>';
  return h;
}
function leseListe(){var x=einst(),l=document.getElementById('db-l');if(!l)return x;x.reihe=Array.prototype.map.call(l.children,function(li){return li.getAttribute('data-id')});l.querySelectorAll('[data-db-an]').forEach(function(c){x.an[c.getAttribute('data-db-an')]=c.checked});var q=document.getElementById('db-quer');x.quer=!!(q&&q.checked);return x}
function drucken(){
  var x=leseListe();speichern(x);
  var zv=document.getElementById('db-von').value,zb=document.getElementById('db-bis').value;document.getElementById('druck-bau').remove();
  if(x.an.ansicht)inDetail(function(){fertig(x,zv,zb,ansicht())});else fertig(x,zv,zb,'');
}
function fertig(x,zv,zb,ans){
  var z={von:zv,bis:zb};if(z.bis<z.von){var t=z.von;z.von=z.bis;z.bis=t}
  var t=tab(),html='<div id="druck-aus">'+(x.an.ansicht&&ans?'':'<h1>'+esc(t&&(t[1]||t[0])||'Studienplaner')+'</h1>')+x.reihe.filter(function(id){return x.an[id]}).map(function(id){return id==='ansicht'?'<section class="db-b">'+ans+'</section>':block(id,z)}).join('')+'</div>';
  document.body.insertAdjacentHTML('beforeend',html+'<style id="druck-seite">@page{size:A4 '+(x.quer?'landscape':'portrait')+';margin:12mm}</style>');
  document.body.classList.add('druck');
  function weg(){document.body.classList.remove('druck');['druck-aus','druck-seite'].forEach(function(i){var e=document.getElementById(i);if(e)e.remove()});window.removeEventListener('afterprint',weg)}
  window.addEventListener('afterprint',weg);
  setTimeout(function(){window.print();setTimeout(weg,500)},50);
}
function leiste(){
  var da=main.querySelector('#druck-leiste'),soll=TABS.indexOf(tabId())>=0;
  if(da&&!soll)da.remove();if(da||!soll)return;
  main.insertAdjacentHTML('beforeend','<div id="druck-leiste"><button type="button" data-db="auf">\u{1F5A8} Druck zusammenstellen</button></div>');
}
// Ziehen mit Maus und Finger, Reihenfolge per Griff.
var zug=null;
document.addEventListener('pointerdown',function(e){var g=e.target.closest&&e.target.closest('#db-l .db-g');if(!g)return;e.preventDefault();zug=g.closest('li');zug.classList.add('db-drag');g.setPointerCapture&&g.setPointerCapture(e.pointerId)},true);
document.addEventListener('pointermove',function(e){if(!zug)return;var l=zug.parentElement;Array.prototype.some.call(l.children,function(li){if(li===zug)return false;var r=li.getBoundingClientRect();if(e.clientY>r.top&&e.clientY<r.bottom){l.insertBefore(zug,e.clientY<r.top+r.height/2?li:li.nextSibling);return true}return false})},true);
document.addEventListener('pointerup',function(){if(!zug)return;zug.classList.remove('db-drag');zug=null;speichern(leseListe())},true);
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-db],[data-db-up],[data-db-dn]');if(!b)return;e.preventDefault();
  var up=b.getAttribute('data-db-up'),dn=b.getAttribute('data-db-dn');
  if(up||dn){var li=b.closest('li'),l=li.parentElement;if(up&&li.previousElementSibling)l.insertBefore(li,li.previousElementSibling);if(dn&&li.nextElementSibling)l.insertBefore(li.nextElementSibling,li);speichern(leseListe());return}
  var w=b.getAttribute('data-db'),p=document.getElementById('druck-bau');
  if(w==='auf'){if(p)p.remove();document.body.insertAdjacentHTML('beforeend',panel())}
  else if(w==='zu'){if(p)p.remove()}
  else if(w==='reset'){var e2=lies()||{};delete e2[tabId()];localStorage.setItem(K,JSON.stringify(e2));if(p)p.remove();document.body.insertAdjacentHTML('beforeend',panel())}
  else if(w==='los')drucken();
},true);
document.addEventListener('change',function(e){if(e.target.closest&&e.target.closest('#druck-bau')&&(e.target.hasAttribute('data-db-an')||e.target.id==='db-quer'))speichern(leseListe())});
document.head.insertAdjacentHTML('beforeend','<style>#druck-leiste{margin:16px 0}#druck-leiste button{min-height:40px;padding:4px 12px;border-radius:10px}'
 +'#druck-bau{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:1200;width:min(420px,calc(100vw - 24px));max-height:calc(100vh - 40px);overflow:auto;background:var(--bg,#fff);color:var(--ink,#1b1b1b);border:1px solid var(--bd,#bbb);border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.3);padding:12px 14px}'
 +'#druck-bau .db-k{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:4px 0}#druck-bau .db-h{font-size:.85rem;opacity:.8;margin:4px 0 8px}#db-l{list-style:none;margin:0;padding:0}#db-l li{display:flex;align-items:center;gap:6px;padding:6px;margin:4px 0;border:1px solid var(--line,#ddd);border-radius:10px;background:var(--bg,#fff)}#db-l li.db-drag{outline:2px solid var(--acc,#217346);opacity:.8}#db-l label{flex:1;display:flex;align-items:center;gap:8px;min-height:36px}#db-l input{width:20px;height:20px;min-height:0}#db-l button{min-height:34px;min-width:34px;padding:0 6px}.db-g{display:inline-grid;place-items:center;width:36px;height:36px;border:1px solid var(--bd,#bbb);border-radius:8px;cursor:grab;touch-action:none;user-select:none}'
 +'.db-z{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.db-z label{display:flex;flex-direction:column;font-size:.85rem;gap:2px}.db-z .db-q{flex-direction:row;align-items:center;gap:6px}.db-z .db-q input{width:20px;height:20px;min-height:0}.db-los{font-weight:700;background:var(--acc,#217346);color:var(--onacc,#fff);border-color:var(--acc,#217346)}#druck-aus{display:none}'
 +'@media print{html{color-scheme:light!important;background:#fff!important}body.druck{background:#fff!important;color:#000!important}#druck-aus{--bg:#fff;--ink:#1b1b1b;--th:#e6e6e6;--line:#ccc;--bd:#999;--even:#f7f7f7;--bar:#f3f3f3;--acc:#1f4e79;--onacc:#fff;--accbg:#eef3f8;--accbd:#9fb6cc;color-scheme:light}body.druck>*:not(#druck-aus){display:none!important}body.druck #druck-aus{display:block;color:#000;background:#fff;font-size:11pt}#druck-aus *{-webkit-print-color-adjust:exact;print-color-adjust:exact}#druck-aus h1{font-size:16pt;margin:0 0 8px}#druck-aus h2{font-size:13pt;margin:14px 0 6px;color:#000}.db-b{margin-bottom:12px}.db-b .scroll,.db-b .ag-w{overflow:visible!important;max-height:none!important}.db-t{width:100%;border-collapse:collapse;font-size:11.5pt}.db-t th{background:#e6e6e6;text-align:left;padding:5px 6px;border-bottom:2px solid #000}.db-t td{padding:5px 6px;border-bottom:1px solid #bbb;vertical-align:top}.db-t tbody tr:nth-child(even) td{background:#f5f5f5}.db-d{white-space:nowrap;font-weight:700}.db-ti{font-weight:700}.db-gross{font-size:22pt;font-weight:700;margin:4px 0}tr{page-break-inside:avoid}}</style>');
new MutationObserver(function(){setTimeout(leiste,0)}).observe(main,{childList:true});
leiste();
})();
