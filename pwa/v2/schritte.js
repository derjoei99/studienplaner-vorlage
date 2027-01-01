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
var D=null;
// Zugeordnete Aufgaben (Feld gehoert_zu an der Erledigung) zaehlen als ToDos des Eintrags.
function kinder(id){return D?(D.erledigung||[]).filter(function(y){return y.gehoert_zu===id}):[]}
function zahl(x,id){var l=Array.isArray(x.schritte)?x.schritte:[],k=kinder(id);return(l.filter(function(s){return s.erledigt}).length+k.filter(function(y){return y.status_eingabe==='erledigt'}).length)+'/'+(l.length+k.length)}
function wahl(id){if(!D)return'';var frei=(D.erledigung||[]).filter(function(y){return!y.gehoert_zu&&'E'+y.id!==id&&!kinder('E'+y.id).length});if(!frei.length)return'';
  return'<select class="todo-zu" data-kind-add="'+esc(id)+'" aria-label="Aufgabe als ToDo zuordnen"><option value="">+ Aufgabe als ToDo zuordnen</option>'+frei.map(function(y){return'<option value="'+esc(y.id)+'">'+esc(y.titel)+(y.erledigen_bis?' ('+fd(y.erledigen_bis)+')':'')+'</option>'}).join('')+'</select>'}
function block(x,id){var l=Array.isArray(x.schritte)?x.schritte:[],k=kinder(id);
  return'<div class="schritte" data-sid="'+esc(id)+'">'
   +(l.length?'<ul>'+l.map(function(s){return'<li><label><input type="checkbox" data-schritt-ok="'+esc(s.id)+'"'+(s.erledigt?' checked':'')+'> <span'+(s.erledigt?' class="ok"':'')+'>'+esc(s.titel)+'</span>'+(s.bis?' <small>bis '+fd(s.bis)+'</small>':'')+'</label><button type="button" data-schritt-ed="'+esc(s.id)+'" aria-label="ToDo '+esc(s.titel)+' bearbeiten" title="Bearbeiten">\u270e</button><button type="button" data-schritt-del="'+esc(s.id)+'" aria-label="ToDo '+esc(s.titel)+' l\u00f6schen">\u2715</button></li>'}).join('')+'</ul>':'')
   +(k.length?'<ul class="todo-kinder">'+k.map(function(y){var ok=y.status_eingabe==='erledigt';return'<li><label><input type="checkbox" data-kind-ok="'+esc(y.id)+'"'+(ok?' checked':'')+'> <span'+(ok?' class="ok"':'')+'>'+esc(y.titel)+'</span> <small>Aufgabe'+(y.erledigen_bis?' bis '+fd(y.erledigen_bis):'')+'</small></label><button type="button" data-ed="E'+esc(y.id)+'" aria-label="'+esc(y.titel)+' bearbeiten" title="Bearbeiten">\u270e</button><button type="button" data-ziel="E'+esc(y.id)+'" aria-label="Zum Eintrag '+esc(y.titel)+'" title="Zum Eintrag">\u2197</button><button type="button" data-kind-los="'+esc(y.id)+'" aria-label="Zuordnung von '+esc(y.titel)+' l\u00f6sen">\u21a9</button></li>'}).join('')+'</ul>':'')
   +(!l.length&&!k.length?'<p class="schritte-leer">Noch keine ToDos.</p>':'')
   +wahl(id)
   +'<form class="schritt-neu"><input name="titel" placeholder="Neues ToDo" required autocomplete="off"><input type="date" name="bis" aria-label="Bis (optional)"><button aria-label="ToDo hinzuf\u00fcgen">+</button></form></div>'}
var offen={},offenT={};
function aufTermine(){var k=window.SP&&SP.SEITEN&&SP.SEITEN[SP.seite];return!!k&&k[0]==='termine'}
// Hierarchie: Fach -> Aufgabe (jeder Eintrag des Fachs) -> eigene ToDos.
function einbauen(){var m=document.querySelector('main'),d;if(!m)return;D=load();
  var a=m.querySelectorAll('article.fach-entry[data-eid]');
  if(a.length&&(d=load()))a.forEach(function(r){if(r.querySelector('.todo-box'))return;var id=r.getAttribute('data-eid'),x=finden(d,id);if(!x)return;
    r.insertAdjacentHTML('beforeend','<details class="todo-box" data-sopen="'+esc(id)+'"'+(offen[id]?' open':'')+'><summary>ToDos '+zahl(x,id)+'</summary>'+block(x,id)+'</details>')});
  // Jede Terminliste (Heute, Alle Termine, Erledigungen, Fristen, Kalender): Knopf "ToDos x/y" in der Statusspalte, darunter aufklappbare Zeile.
  m.querySelectorAll('tr.schritte-tr').forEach(function(t){var p=t.previousElementSibling,id=t.getAttribute('data-for');if(!p||p.getAttribute('data-eid')!==id||!offenT[id])t.remove()});
  var rs=m.querySelectorAll('tr[data-eid]');if(!rs.length)return;d=d||load();if(!d)return;
  rs.forEach(function(r){var id=r.getAttribute('data-eid'),x=finden(d,id);if(!x)return;
    var sc=r.querySelector('.status-cell')||r.lastElementChild;if(sc&&!sc.querySelector('[data-todo-tog]'))sc.insertAdjacentHTML('beforeend','<button type="button" class="todo-tog" data-todo-tog="'+esc(id)+'" aria-expanded="'+!!offenT[id]+'">ToDos '+zahl(x,id)+'</button>');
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
function kindAendern(cid,fn){var d=load();if(!d)return;var y=(d.erledigung||[]).filter(function(z){return z.id===cid})[0];if(!y)return;if(y.gehoert_zu)offen[y.gehoert_zu]=true;fn(y,d);if(y.gehoert_zu)offen[y.gehoert_zu]=true;L.setItem(key(),JSON.stringify(d));if(window.SP&&SP.reloadFromStorage)SP.reloadFromStorage()}
document.addEventListener('change',function(e){var c=e.target;if(!c||!c.hasAttribute)return;
  if(c.hasAttribute('data-kind-ok')){e.stopPropagation();var v=c.checked;kindAendern(c.getAttribute('data-kind-ok'),function(y){y.status_eingabe=v?'erledigt':'offen'})}
  else if(c.hasAttribute('data-kind-add')&&c.value){e.stopPropagation();var pid=c.getAttribute('data-kind-add');kindAendern(c.value,function(y,d){var p=finden(d,pid);if(!y.fach_id&&p&&p.fach_id)y.fach_id=p.fach_id;y.gehoert_zu=pid})}},true);
document.addEventListener('click',function(e){var c=e.target.closest&&e.target.closest('[data-kind-los]');if(!c)return;e.preventDefault();e.stopPropagation();
  kindAendern(c.getAttribute('data-kind-los'),function(y){delete y.gehoert_zu})},true);
document.addEventListener('submit',function(e){var f=e.target;if(!f||!f.classList||!f.classList.contains('schritt-neu'))return;e.preventDefault();e.stopPropagation();
  var b=f.closest('.schritte'),t=String(f.titel.value||'').trim(),bis=String(f.bis.value||'');if(!t)return;
  aendern(b.getAttribute('data-sid'),function(l){l.push({id:'S'+Date.now(),titel:t,bis:bis,erledigt:false})})},true);
// ToDo bearbeiten: Zeile wird zum Formular (Titel und Bis-Datum).
document.addEventListener('click',function(e){var c=e.target.closest&&e.target.closest('[data-schritt-ed],[data-schritt-abbr]');if(!c)return;e.preventDefault();e.stopPropagation();
  var li=c.closest('li');
  if(c.hasAttribute('data-schritt-abbr')){li.innerHTML=li._alt;return}
  var sid=c.getAttribute('data-schritt-ed'),d=load(),x=d&&finden(d,c.closest('.schritte').getAttribute('data-sid'));
  var t=x&&(x.schritte||[]).filter(function(s){return s.id===sid})[0];if(!t)return;
  li._alt=li.innerHTML;
  li.innerHTML='<form class="schritt-edit" data-schritt="'+esc(sid)+'"><input name="titel" required autocomplete="off" aria-label="Titel" value="'+esc(t.titel)+'"><input type="date" name="bis" aria-label="Bis (optional)" value="'+esc(t.bis||'')+'"><button>Speichern</button><button type="button" data-schritt-abbr>Abbrechen</button></form>';
  li.querySelector('input').focus()},true);
document.addEventListener('submit',function(e){var f=e.target;if(!f||!f.classList||!f.classList.contains('schritt-edit'))return;e.preventDefault();e.stopImmediatePropagation();
  var t=String(f.titel.value||'').trim(),bis=String(f.bis.value||''),sid=f.getAttribute('data-schritt'),box=f.closest('.schritte'),id=box.getAttribute('data-sid');if(!t)return;
  aendern(id,function(l){l.forEach(function(s){if(s.id===sid){s.titel=t;s.bis=bis}})});
  var d=load(),x=d&&finden(d,id);if(x&&box.isConnected){D=d;box.outerHTML=block(x,id)}},true);
// Sprung zum urspruenglichen Eintrag (Erledigungen oder Alle Termine).
function springe(ziel){if(!window.SP||!SP.go)return;var art=ziel.charAt(0)==='E'?'erledigungen':'termine';
  var nr=Object.keys(SP.SEITEN).filter(function(k){return SP.SEITEN[k][0]===art})[0];if(nr===undefined)return;SP.go(+nr);
  setTimeout(function(){var b=Array.prototype.filter.call(document.querySelectorAll('main [data-ed]'),function(x){return x.getAttribute('data-ed')===ziel&&!x.closest('.schritte')})[0];if(!b)return;
    var r=b.closest('tr,article,li')||b;r.scrollIntoView({block:'center'});r.style.outline='3px solid var(--acc,#217346)';setTimeout(function(){r.style.outline=''},3000)},500)}
document.addEventListener('click',function(e){var c=e.target.closest&&e.target.closest('[data-ziel]');if(!c)return;e.preventDefault();e.stopPropagation();springe(c.getAttribute('data-ziel'))},true);
// Aufgaben, die zu einem Eintrag gehoeren, bekommen dort einen Link dorthin.
function verlinken(){var m=document.querySelector('main'),d=load();if(!m||!d)return;
  m.querySelectorAll('[data-ed^="E"]').forEach(function(b){if(b.closest('.schritte')||b.parentNode.querySelector('.zum-eintrag'))return;
    var id=b.getAttribute('data-ed'),y=(d.erledigung||[]).filter(function(z){return'E'+z.id===id})[0],p=y&&y.gehoert_zu&&finden(d,y.gehoert_zu);if(!p)return;
    b.insertAdjacentHTML('afterend',' <button type="button" class="zum-eintrag" data-ziel="'+esc(y.gehoert_zu)+'" title="Zum Eintrag: '+esc(p.titel)+'" aria-label="Zum Eintrag '+esc(p.titel)+'" style="min-height:32px;min-width:32px;padding:0 6px">\u2197</button>')})}
var vm=document.querySelector('main');if(vm){new MutationObserver(function(){setTimeout(verlinken,0)}).observe(vm,{childList:true,subtree:true});verlinken()}
document.head.insertAdjacentHTML('beforeend','<style>.schritt-edit{display:flex;gap:6px;flex-wrap:wrap;flex:1}.schritt-edit input[name=titel]{flex:1 1 140px;min-height:36px}.schritt-edit input[type=date]{min-height:36px}.todo-box{margin-top:8px;border-top:1px dashed var(--accbd,#a9d08e);padding-top:4px}.todo-box summary{cursor:pointer;min-height:36px;display:flex;align-items:center;font-size:.9rem;font-weight:600;color:var(--acc,#217346)}.schritte{padding-top:4px}.schritte-leer{font-size:.85rem;opacity:.7;margin:4px 0}.todo-tog{min-height:32px;padding:0 10px;margin-left:6px;font-size:.8rem;border-radius:16px}.schritte ul{list-style:none;margin:4px 0;padding:0}.schritte li{display:flex;align-items:center;gap:6px;min-height:36px}.schritte li label{flex:1}.schritte li input{width:20px;height:20px;min-height:0;vertical-align:middle}.schritte li .ok{text-decoration:line-through;opacity:.6}.schritte li button{min-height:32px;padding:0 10px}.todo-zu{margin:4px 0;min-height:36px;max-width:100%}.schritt-neu{display:flex;gap:6px;flex-wrap:wrap}.schritt-neu input[name=titel]{flex:1 1 140px;min-height:36px}.schritt-neu input[type=date]{min-height:36px}.schritt-neu button{min-height:36px;min-width:44px}</style>');
var n=0,iv=setInterval(function(){var m=document.querySelector('main');if(m){clearInterval(iv);new MutationObserver(einbauen).observe(m,{childList:true,subtree:true});einbauen()}else if(++n>100)clearInterval(iv)},100);
})();
