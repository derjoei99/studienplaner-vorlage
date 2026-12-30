// Zusatz: Fristen-Seite zeigt auch die neuen Arten (Klausur, Hausuebung, Projektarbeit, Anmeldungen ...).
// Rueckgaengig machen: die Zeile mit fristen-arten.js in index.html entfernen.
import*as C from '../core.js';
(function(){
var L=localStorage,main=document.querySelector('main');
if(!main)return;
var FA=['Klausur','Online-Test','Haus\u00fcbung','Projektarbeit','Seminararbeit','Abschlussarbeit','LV-Anmeldung','Pr\u00fcfungsanmeldung'];
function esc(s){return String(s==null?'':s).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split('"').join('&quot;')}
function profile(){try{return JSON.parse(L.getItem('sp2-profile')||'[]')}catch(e){return[]}}
function key(){var l=profile(),a=L.getItem('sp2-aktiv'),p=l.find(function(x){return x.id===a})||l[0];return!p||p.id==='p0'?'planer-db':'sp2-db-'+p.id}
function load(){try{return JSON.parse(L.getItem(key())||'null')}catch(e){return null}}
function fmt(d){return d?new Intl.DateTimeFormat('de-AT',{day:'2-digit',month:'2-digit',year:'numeric'}).format(C.parse(d)):''}
function label(e){return e.beginn&&e.beginn<e.datum?fmt(e.beginn)+' \u2013 '+fmt(e.datum):fmt(e.datum)}
function zeile(e,fach,jetzt){
  var d=C.tageBis(C.ende(e),jetzt),f=fach[e.fach_id],c=d<0?'#7F0000':d<=3?'#C00000':d<=7?'#ED7D31':'#548235';
  return'<tr data-eid="'+esc(e.id)+'"><td>'+label(e)+'</td><td>'+esc(e.titel)+'</td><td>'+(f?esc(f.kurzname||f.name):'')+'</td><td><span class="chip" style="background:'+c+';color:#fff">'+(d<0?'\u00fcberf\u00e4llig':d===0?'heute':d+' Tage')+'</span></td></tr>';
}
function ergaenzen(){
  var h=main.querySelector('h2');if(!h||h.textContent!=='Fristen')return;
  var d=load();if(!d)return;
  var alle=C.events(d),byId={},fach={},jetzt=new Date();
  alle.forEach(function(e){byId[e.id]=e});(d.fach||[]).forEach(function(f){fach[f.id]=f});
  var neu=alle.filter(function(e){return FA.indexOf(e.art)>=0&&['erledigt','abgesagt'].indexOf(e.status_eingabe)<0&&!main.querySelector('tr[data-eid="'+String(e.id).split('"').join('')+'"]')});
  if(!neu.length)return;
  var tab=main.querySelector('table');
  if(!tab){
    var p=Array.prototype.filter.call(main.querySelectorAll('p'),function(x){return x.textContent==='Keine offenen Fristen.'})[0];
    var html='<div class="scroll"><table><tr><th>Datum</th><th>Titel</th><th>Fach</th><th>Countdown</th></tr></table></div>';
    if(p)p.insertAdjacentHTML('afterend',html);else main.insertAdjacentHTML('beforeend',html);
    if(p)p.remove();
    tab=main.querySelector('table');
  }
  neu.sort(function(a,b){return C.ende(a)-C.ende(b)}).forEach(function(e){
    var rows=Array.prototype.slice.call(tab.querySelectorAll('tr[data-eid]')),ref=null,i;
    for(i=0;i<rows.length;i++){var o=byId[rows[i].getAttribute('data-eid')];if(o&&C.ende(o)>C.ende(e)){ref=rows[i];break}}
    var tmp=document.createElement('tbody');tmp.innerHTML=zeile(e,fach,jetzt);
    var tr=tmp.firstElementChild;
    if(ref)ref.parentNode.insertBefore(tr,ref);else(rows.length?rows[rows.length-1].parentNode:tab).appendChild(tr);
  });
}
new MutationObserver(ergaenzen).observe(main,{childList:true,subtree:true});
ergaenzen();
})();
