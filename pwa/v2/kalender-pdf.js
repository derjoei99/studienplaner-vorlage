// Zusatz: Kalender als PDF drucken. Beliebiger Zeitraum, Hoch- oder Querformat, mit Fachfarben oder schwarzweiss.
// Rueckgaengig machen: die Zeile mit kalender-pdf.js in index.html entfernen.
import*as C from '../core.js';
(function(){
var L=localStorage,main=document.querySelector('main');
if(!main)return;
function profile(){try{return JSON.parse(L.getItem('sp2-profile')||'[]')}catch(e){return[]}}
function key(){var l=profile(),a=L.getItem('sp2-aktiv'),p=l.find(function(x){return x.id===a})||l[0];return!p||p.id==='p0'?'planer-db':'sp2-db-'+p.id}
function load(){try{return JSON.parse(L.getItem(key())||'null')}catch(e){return null}}
function esc(s){return String(s==null?'':s).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split('"').join('&quot;')}
function p2(n){return String(n).padStart(2,'0')}
function iso(d){return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())}
function okDatum(s){return/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(new Date(s+'T00:00:00').getTime())}
function farbe(f){var c=f&&f.farbe;return typeof c==='string'&&/^#[0-9a-fA-F]{3,8}$/.test(c)?c:'#666666'}
function seiteHtml(y,m,von,bis,map,fach,farbig,quer){
  var n=new Date(y,m+1,0).getDate(),off=(new Date(y,m,1).getDay()+6)%7,zellen=[],i,h='';
  for(i=0;i<off;i++)zellen.push(null);
  for(i=1;i<=n;i++)zellen.push(y+'-'+p2(m+1)+'-'+p2(i));
  while(zellen.length%7)zellen.push(null);
  var titel=new Intl.DateTimeFormat('de-AT',{month:'long',year:'numeric'}).format(new Date(y,m,1));
  h+='<section class="pg"><h1>'+esc(titel)+'</h1><table><tr>'+['Mo','Di','Mi','Do','Fr','Sa','So'].map(function(x){return'<th>'+x+'</th>'}).join('')+'</tr>';
  for(i=0;i<zellen.length;i+=7){
    h+='<tr>';
    zellen.slice(i,i+7).forEach(function(k){
      if(!k){h+='<td class="leer"></td>';return}
      var aus=k<von||k>bis,evs=aus?[]:(map[k]||[]).slice().sort(function(a,b){return String(a.von||'').localeCompare(String(b.von||''))||String(a.titel||'').localeCompare(String(b.titel||''))});
      h+='<td class="'+(aus?'aus':'')+'"><b>'+Number(k.slice(8))+'</b>'+evs.map(function(e){
        var f=fach[e.fach_id],c=farbe(f),z=e.von?esc(e.von)+(e.bis?'-'+esc(e.bis):'')+' ':'',ab=e.status_eingabe==='abgesagt'?' abg':'';
        var st=farbig?'background:'+c+';color:#fff;':'border:1px solid #000;';
        return'<div class="ev'+ab+'" style="'+st+'">'+z+esc(e.titel||'')+(f?' \u00b7 '+esc(f.kurzname||f.name):'')+'</div>'}).join('')+'</td>';
    });
    h+='</tr>';
  }
  return h+'</table></section>';
}
function dokument(von,bis,quer,farbig,db){
  var map={},fach={};
  C.events(db).forEach(function(e){var t=e.art==='Planung'?(e.frist||e.datum):e.datum;if(!t||t<von||t>bis)return;(map[t]=map[t]||[]).push(e)});
  (db.fach||[]).forEach(function(f){fach[f.id]=f});
  var cur=new Date(Number(von.slice(0,4)),Number(von.slice(5,7))-1,1),end=new Date(Number(bis.slice(0,4)),Number(bis.slice(5,7))-1,1),s='',z=0;
  while(cur<=end&&z<60){s+=seiteHtml(cur.getFullYear(),cur.getMonth(),von,bis,map,fach,farbig,quer);cur=new Date(cur.getFullYear(),cur.getMonth()+1,1);z++}
  var zh=quer?'24mm':'36mm';
  return'<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Kalender '+esc(von)+' bis '+esc(bis)+'</title><style>'
   +'@page{size:A4 '+(quer?'landscape':'portrait')+';margin:10mm}'
   +'*{box-sizing:border-box}body{font-family:Arial,sans-serif;margin:0;color:#000;-webkit-print-color-adjust:exact;print-color-adjust:exact}'
   +'.pg{page-break-after:always}.pg:last-child{page-break-after:auto}h1{font-size:18px;margin:0 0 6px}'
   +'table{width:100%;border-collapse:collapse;table-layout:fixed}th{border:1px solid #444;background:#eee;font-size:11px;padding:3px}'
   +'td{border:1px solid #444;vertical-align:top;height:'+zh+';padding:2px;font-size:9px;overflow:hidden}td b{display:block;font-size:11px}td.aus{background:#f3f3f3;color:#888}td.leer{background:#fafafa}'
   +'.ev{border-radius:3px;padding:1px 3px;margin-top:2px;overflow:hidden;word-break:break-word}.ev.abg{text-decoration:line-through;opacity:.7}'
   +'.np{margin:10px 0}@media print{.np{display:none}}'
   +'</style></head><body><div class="np"><button onclick="window.print()" style="font-size:16px;padding:10px 16px">Drucken / Als PDF speichern</button></div>'+s+'</body></html>';
}
function einfuegen(){
  if(!main.querySelector('[data-cm]')||main.querySelector('#kp-box'))return;
  var seg=main.querySelector('.seg');if(!seg)return;
  var h=new Date(),a=iso(new Date(h.getFullYear(),h.getMonth(),1)),b=iso(new Date(h.getFullYear(),h.getMonth()+1,0));
  seg.insertAdjacentHTML('beforebegin','<details class="neu" id="kp-box"><summary>Kalender drucken / als PDF</summary><div style="display:grid;gap:8px;margin-top:8px">'
   +'<label class="range-label">Von<input type="date" id="kp-von" value="'+a+'"></label>'
   +'<label class="range-label">Bis (inklusive)<input type="date" id="kp-bis" value="'+b+'"></label>'
   +'<label class="range-label">Format<select id="kp-fmt"><option value="quer">Querformat</option><option value="hoch">Hochformat</option></select></label>'
   +'<label class="range-label">Farben<select id="kp-far"><option value="farbe">Fachfarben</option><option value="sw">Schwarzweiss</option></select></label>'
   +'<button type="button" id="kp-go" style="min-height:44px;font-weight:700">Vorschau und Drucken</button>'
   +'<p id="kp-m" aria-live="polite"></p></div></details>');
}
document.addEventListener('click',function(ev){
  if(!ev.target.closest('#kp-go'))return;
  var von=document.getElementById('kp-von').value,bis=document.getElementById('kp-bis').value,m=document.getElementById('kp-m');
  if(!okDatum(von)||!okDatum(bis)||bis<von){m.textContent='Bitte einen gueltigen Zeitraum waehlen (Bis nicht vor Von).';return}
  var db=load();if(!db){m.textContent='Keine Daten vorhanden.';return}
  var html;try{html=dokument(von,bis,document.getElementById('kp-fmt').value==='quer',document.getElementById('kp-far').value==='farbe',db)}catch(e){m.textContent='Fehler: '+e.message;return}
  var w=window.open('','_blank');
  if(!w){m.textContent='Pop-ups sind blockiert. Bitte fuer diese Seite erlauben.';return}
  w.document.open();w.document.write(html);w.document.close();w.focus();
  setTimeout(function(){try{w.print()}catch(e){}},500);
  m.textContent='Im Druckdialog "Als PDF speichern" waehlen.';
});
new MutationObserver(einfuegen).observe(main,{childList:true});
einfuegen();
})();
