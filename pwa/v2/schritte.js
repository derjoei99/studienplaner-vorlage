// ToDos je Aufgabe: Fach -> Aufgabe -> ToDos (Fach-Detailansicht und Alle Termine).
// ToDos liegen als optionales Feld "schritte" direkt am Eintrag und zaehlen nicht extra beim Fach.
// Rueckgaengig machen: die Zeile mit schritte.js in index.html entfernen.
(function(){
var L=localStorage;
function key(){var p=[],a=L.getItem('sp2-aktiv');try{p=JSON.parse(L.getItem('sp2-profile')||'[]')}catch(e){}
  var pr=p.find(function(x){return x.id===a})||p[0];return!pr||pr.id==='p0'?'planer-db':'sp2-db-'+pr.id}
function load(){try{return JSON.parse(L.getItem(key())||'null')}catch(e){return null}}
function esc(s){return String(s==null?'':s).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split('"').join('&quot;')}
function fd(s){return s?String(s).split('-').reverse().join('.'):''}
function finden(d,id){id=String(id);
  if(id.charAt(0)==='E'){var x=(d.erledigung||[]).filter(function(y){return'E'+y.id===id})[0];if(x)return x}
  return(d.ereignis||[]).filter(function(e){return e.id===id})[0]||null}
function zahl(x){var l=Array.isArray(x.schritte)?x.schritte:[];return l.filter(function(s){return s.erledigt}).length+'/'+l.length}
function block(x,id){var l=Array.isArray(x.schritte)?x.schritte:[];
  return'<div class="schritte" data-sid="'+esc(id)+'">'
   +(l.length?'<ul>'+l.map(function(s){return'<li><label><input type="checkbox" data-schritt-ok="'+esc(s.id)+'"'+(s.erledigt?' checked':'')+'> <span'+(s.erledigt?' class="ok"':'')+'>'+esc(s.titel)+'</span>'+(s.bis?' <small>bis '+fd(s.bis)+'</small>':'')+'</label><button type="button" data-schritt-del="'+esc(s.id)+'" aria-label="ToDo '+esc(s.titel)+' l\u00f6schen">\u2715</button></li>'}).join('')+'</ul>':'<p class="schritte-leer">Noch keine ToDos.</p>')
   +'<form class="schritt-neu"><input name="titel" placeholder="Neues ToDo" required autocomplete="off"><input type="date" name="bis" aria-label="Bis (optional)"><button aria-label="ToDo hinzuf\u00fcgen">+</button></form></div>'}
var offen={},offenT={};
function aufTermine(){var k=window.SP&&SP.SEITEN&&SP.SEITEN[SP.seite];return!!k&&k[0]==='termine'}
// Hierarchie: Fach -> Aufgabe (jeder Eintrag des Fachs) -> eigene ToDos.
function einbauen(){var m=document.querySelector('main'),d;if(!m)return;
  var a=m.querySelectorAll('article.fach-entry[data-eid]');
  if(a.length&&(d=load()))a.forEach(function(r){if(r.querySelector('.todo-box'))return;var id=r.getAttribute('data-eid'),x=finden(d,id);if(!x)return;
    r.insertAdjacentHTML('beforeend','<details class="todo-box" data-sopen="'+esc(id)+'"'+(offen[id]?' open':'')+'><summary>ToDos '+zahl(x)+'</summary>'+block(x,id)+'</details>')});
  // Jede Terminliste (Heute, Alle Termine, Erledigungen, Fristen, Kalender): Knopf "ToDos x/y" in der Statusspalte, darunter aufklappbare Zeile.
  m.querySelectorAll('tr.schritte-tr').forEach(function(t){var p=t.previousElementSibling,id=t.getAttribute('data-for');if(!p||p.getAttribute('data-eid')!==id||!offenT[id])t.remove()});
  var rs=m.querySelectorAll('tr[data-eid]');if(!rs.length)return;d=d||load();if(!d)return;
  rs.forEach(function(r){var id=r.getAttribute('data-eid'),x=finden(d,id);if(!x)return;
    var sc=r.querySelector('.status-cell')||r.lastElementChild;if(sc&&!sc.querySelector('[data-todo-tog]'))sc.insertAdjacentHTML('beforeend','<button type="button" class="todo-tog" data-todo-tog="'+esc(id)+'" aria-expanded="'+!!offenT[id]+'">ToDos '+zahl(x)+'</button>');
    var nx=r.nextElementSibling;if(!offenT[id]||(nx&&nx.classList.contains('schritte-tr')))return;
    r.insertAdjacentHTML('afterend','<tr class="schritte-tr" data-for="'+esc(id)+'"><td data-excel-readonly colspan="'+r.children.length+'">'+block(x,id)+'</td></tr>')})}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-todo-tog]');if(!b)return;e.preventDefault();e.stopPropagation();
  var id=b.getAttribute('data-todo-tog');offenT[id]=!offenT[id];b.setAttribute('aria-expanded',String(offenT[id]));einbauen()},true);
document.addEventListener('toggle',function(e){var t=e.target;if(t&&t.getAttribute&&t.hasAttribute('data-sopen'))offen[t.getAttribute('data-sopen')]=t.open},true);
function aendern(id,fn){offen[id]=true;var d=load();if(!d)return;var x=finden(d,id);if(!x)return;
  x.schritte=Array.isArray(x.schritte)?x.schritte:[];fn(x.schritte,x);if(!x.schritte.length)delete x.schritte;
  L.setItem(key(),JSON.stringify(d));if(window.SP&&SP.reloadFromStorage)SP.reloadFromStorage()}
document.addEventListener('change',function(e){var c=e.target;if(!c||!c.hasAttribute||!c.hasAttribute('data-schritt-ok'))return;e.stopPropagation();
  var b=c.closest('.schritte'),sid=c.getAttribute('data-schritt-ok'),v=c.checked;
  aendern(b.getAttribute('data-sid'),function(l){l.forEach(function(s){if(s.id===sid)s.erledigt=v})})},true);
document.addEventListener('click',function(e){var c=e.target.closest&&e.target.closest('[data-schritt-del]');if(!c)return;e.preventDefault();e.stopPropagation();
  var b=c.closest('.schritte'),sid=c.getAttribute('data-schritt-del');
  aendern(b.getAttribute('data-sid'),function(l){var i=l.findIndex(function(s){return s.id===sid});if(i>=0)l.splice(i,1)})},true);
document.addEventListener('submit',function(e){var f=e.target;if(!f||!f.classList||!f.classList.contains('schritt-neu'))return;e.preventDefault();e.stopPropagation();
  var b=f.closest('.schritte'),t=String(f.titel.value||'').trim(),bis=String(f.bis.value||'');if(!t)return;
  aendern(b.getAttribute('data-sid'),function(l){l.push({id:'S'+Date.now(),titel:t,bis:bis,erledigt:false})})},true);
document.head.insertAdjacentHTML('beforeend','<style>.todo-box{margin-top:8px;border-top:1px dashed var(--accbd,#a9d08e);padding-top:4px}.todo-box summary{cursor:pointer;min-height:36px;display:flex;align-items:center;font-size:.9rem;font-weight:600;color:var(--acc,#217346)}.schritte{padding-top:4px}.schritte-leer{font-size:.85rem;opacity:.7;margin:4px 0}.todo-tog{min-height:32px;padding:0 10px;margin-left:6px;font-size:.8rem;border-radius:16px}.schritte ul{list-style:none;margin:4px 0;padding:0}.schritte li{display:flex;align-items:center;gap:6px;min-height:36px}.schritte li label{flex:1}.schritte li input{width:20px;height:20px;min-height:0;vertical-align:middle}.schritte li .ok{text-decoration:line-through;opacity:.6}.schritte li button{min-height:32px;padding:0 10px}.schritt-neu{display:flex;gap:6px;flex-wrap:wrap}.schritt-neu input[name=titel]{flex:1 1 140px;min-height:36px}.schritt-neu input[type=date]{min-height:36px}.schritt-neu button{min-height:36px;min-width:44px}</style>');
var n=0,iv=setInterval(function(){var m=document.querySelector('main');if(m){clearInterval(iv);new MutationObserver(einbauen).observe(m,{childList:true,subtree:true});einbauen()}else if(++n>100)clearInterval(iv)},100);
})();
