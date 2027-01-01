// Zusatz: Jeden Tab so drucken, wie er gerade aussieht. Beim Kalender zusaetzlich mit Terminliste des sichtbaren Zeitraums.
// Nutzt die Druckfunktion des Browsers (dort auch "Als PDF speichern"). Die bestehende Kalender-PDF bleibt unveraendert.
// Rueckgaengig machen: die Zeile mit drucken.js in index.html entfernen.
(function(){
var main=document.querySelector('main');if(!main)return;
function esc(s){return String(s==null?'':s).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split('"').join('&quot;')}
function fd(s){return s?String(s).split('-').reverse().join('.'):''}
function seite(){var S=window.SP&&SP.SEITEN;if(!S)return null;return S[SP.seite]||null}
function aufKalender(){var k=seite();return!!k&&k[0]==='kalender'}
// Sichtbarer Zeitraum aus den Datumszellen der aktuellen Kalenderansicht.
function zeitraum(){
  var l=[];
  main.querySelectorAll('[data-d],[data-agd]').forEach(function(e){var v=e.getAttribute('data-d')||e.getAttribute('data-agd');if(/^\d{4}-\d{2}-\d{2}$/.test(v))l.push(v)});
  main.querySelectorAll('[data-agm]').forEach(function(e){var v=e.getAttribute('data-agm');if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return;var d=new Date(v+'T12:00:00');l.push(v);l.push(window.SPG.iso(new Date(d.getFullYear(),d.getMonth()+1,0)))});
  if(!l.length)return null;l.sort();return{von:l[0],bis:l[l.length-1]};
}
function terminliste(){
  if(!window.SPG)return'';var z=zeitraum();if(!z)return'';
  var db=SPG.daten()||{},fach={};(db.fach||[]).forEach(function(f){fach[f.id]=f});
  var r=SPG.filtern(db,{von:z.von,bis:z.bis});
  var h='<section id="druck-liste"><h2>Termine '+fd(z.von)+(z.bis!==z.von?' bis '+fd(z.bis):'')+'</h2>';
  if(!r.length)return h+'<p>Keine Termine in diesem Zeitraum.</p></section>';
  h+='<table><tr><th>Datum</th><th>Zeit</th><th>Titel</th><th>Fach</th><th>Art</th><th>Status</th></tr>';
  r.forEach(function(x){var e=x.eintrag,f=fach[e.fach_id],c=f&&typeof f.farbe==='string'?f.farbe:'';
    h+='<tr><td>'+fd(x.datum)+'</td><td>'+esc(e.von?e.von+(e.bis?'-'+e.bis:''):'')+'</td><td>'+esc(e.titel)+'</td><td>'+(f?'<span class="dl-dot" style="background:'+esc(c)+'"></span>'+esc(f.kurzname||f.name):'')+'</td><td>'+esc(e.art||(x.typ==='erledigung'?'Erledigung':''))+'</td><td>'+esc(e.status_eingabe||'')+'</td></tr>'});
  return h+'</table></section>';
}
function drucken(mitListe){
  var k=seite(),t=document.getElementById('druck-titel');if(t)t.remove();
  if(!main.querySelector('h1,h2'))main.insertAdjacentHTML('afterbegin','<h1 id="druck-titel">'+esc(k&&(k[1]||k[0])||'Studienplaner')+'</h1>');
  if(mitListe)main.insertAdjacentHTML('beforeend',terminliste());
  document.body.classList.add('druck');
  function weg(){document.body.classList.remove('druck');['druck-titel','druck-liste'].forEach(function(i){var e=document.getElementById(i);if(e)e.remove()});window.removeEventListener('afterprint',weg)}
  window.addEventListener('afterprint',weg);
  setTimeout(function(){window.print();setTimeout(weg,500)},50);
}
function leiste(){
  if(main.querySelector('#druck-leiste'))return;
  var h='<div id="druck-leiste"><button type="button" data-druck="1">\u{1F5A8} Drucken</button>'+(aufKalender()?'<button type="button" data-druck="2">\u{1F5A8} Ansicht mit Terminliste</button>':'')+'</div>';
  main.insertAdjacentHTML('beforeend',h);
}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-druck]');if(!b)return;e.preventDefault();drucken(b.getAttribute('data-druck')==='2')});
document.head.insertAdjacentHTML('beforeend','<style>#druck-leiste{display:flex;gap:8px;flex-wrap:wrap;margin:16px 0}#druck-leiste button{min-height:40px;padding:4px 12px;border-radius:10px}#druck-titel{display:none}#druck-liste table{width:100%;border-collapse:collapse;margin-top:6px}#druck-liste th,#druck-liste td{border:1px solid #999;padding:4px 6px;text-align:left;font-size:11pt}.dl-dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:5px;vertical-align:middle}'
 +'@media print{body.druck header,body.druck footer,body.druck #insel,body.druck #ov,body.druck #sp-version,body.druck #druck-leiste,body.druck #es,body.druck main button:not(.fach-open),body.druck main details,body.druck main input[type=checkbox],body.druck main form,body.druck main select:not(.fach-zu),body.druck .kal-zeitfenster,body.druck .kal-hinweis{display:none!important}body.druck #druck-titel{display:block;font-size:16pt;margin:0 0 8px}body.druck main{padding:0!important;margin:0!important;max-width:none!important}body.druck .scroll,body.druck .ag-w,body.druck .sheet-scroll{overflow:visible!important;max-height:none!important}body.druck *{-webkit-print-color-adjust:exact;print-color-adjust:exact}body.druck main select.fach-zu{appearance:none;-webkit-appearance:none;border:0;padding:0;min-height:0;height:auto;background:none;font-size:inherit;max-width:none}body.druck table{page-break-inside:auto}body.druck tr{page-break-inside:avoid}#druck-liste{page-break-before:auto;margin-top:14px}}</style>');
new MutationObserver(function(){setTimeout(leiste,0)}).observe(main,{childList:true});
leiste();
})();
