// Zusatz: "ToDos" je Art ein- oder ausschalten. Standard: FH-Profile aus, alle anderen an.
// Rueckgaengig machen: die Zeile mit todo-arten.js in index.html entfernen.
(function(){
var L=localStorage,ov=document.getElementById('ov'),main=document.querySelector('main');
if(!ov||!main)return;
var STD=['Vor Ort','Online','Abgabe','Pr\u00fcfung','M\u00fcndliche Pr\u00fcfung','Pr\u00e4sentation','Klausur','Online-Test','Haus\u00fcbung','Projektarbeit','Seminararbeit','Abschlussarbeit','Gruppenarbeit','Mitarbeit','Vorlesung','\u00dcbung','Anwesenheitspflicht','LV-Anmeldung','Pr\u00fcfungsanmeldung'];
function esc(s){return String(s==null?'':s).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split('"').join('&quot;')}
function profile(){try{return JSON.parse(L.getItem('sp2-profile')||'[]')}catch(e){return[]}}
function prof(){var l=profile(),a=L.getItem('sp2-aktiv');return l.find(function(x){return x.id===a})||l[0]||null}
function key(){var p=prof();return!p||p.id==='p0'?'planer-db':'sp2-db-'+p.id}
function db(){try{return JSON.parse(L.getItem(key())||'null')}catch(e){return null}}
function sk(){var p=prof();return'sp2-todoart-'+(p?p.id:'p0')}
function einst(){try{return JSON.parse(L.getItem(sk())||'{}')||{}}catch(e){return{}}}
function erlaubt(art){
  if(!art||art==='Planung')return true;
  var e=einst();if(Object.prototype.hasOwnProperty.call(e,art))return!!e[art];
  var p=prof();return!(p&&p.typ==='fh');
}
function arten(){var d=db(),l=d&&d.einstellung&&d.einstellung.listen&&d.einstellung.listen.art;return Array.isArray(l)&&l.length?l:STD}
function markieren(){
  var d=db();if(!d)return;
  var evs={};(d.ereignis||[]).forEach(function(e){evs[e.id]=e});
  main.querySelectorAll('tr[data-eid],article[data-eid]').forEach(function(r){
    var e=evs[r.getAttribute('data-eid')];
    if(!e)return;
    if(erlaubt(e.art)){if(r.hasAttribute('data-notodo'))r.removeAttribute('data-notodo')}
    else if(!r.hasAttribute('data-notodo'))r.setAttribute('data-notodo','1');
  });
}
function box(){
  var e=einst();
  return'<div id="ta-box"><h2>ToDos je Art</h2><p>Bei welchen Arten soll der Knopf "ToDos" erscheinen? Bei FH ist er standardm\u00e4\u00dfig aus, sonst an.</p>'
   +arten().map(function(a){return'<label style="display:block"><input type="checkbox" data-ta="'+esc(a)+'"'+(erlaubt(a)?' checked':'')+'> '+esc(a)+'</label>'}).join('')+'</div>';
}
function einfuegen(){
  if(ov.dataset.mode!=='settings'||ov.querySelector('#ta-box'))return;
  ov.insertAdjacentHTML('beforeend',box());
}
ov.addEventListener('change',function(e){
  var c=e.target;if(!c||!c.hasAttribute||!c.hasAttribute('data-ta'))return;
  var x=einst();x[c.getAttribute('data-ta')]=c.checked;L.setItem(sk(),JSON.stringify(x));markieren();
});
document.head.insertAdjacentHTML('beforeend','<style>[data-notodo] .todo-tog,[data-notodo].todo-box,[data-notodo] .todo-box{display:none!important}</style>');
new MutationObserver(function(){setTimeout(einfuegen,60)}).observe(ov,{childList:true});
new MutationObserver(markieren).observe(main,{childList:true,subtree:true});
einfuegen();markieren();
})();
