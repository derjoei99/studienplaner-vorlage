// Unteraufgaben (Schritte) fuer Abgaben in der Fach-Detailansicht.
// Schritte liegen als optionales Feld "schritte" direkt an der Abgabe und zaehlen nicht extra beim Fach.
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
function block(x,id){var l=Array.isArray(x.schritte)?x.schritte:[],n=l.filter(function(s){return s.erledigt}).length;
  return'<div class="schritte" data-sid="'+esc(id)+'"><div class="schritte-kopf"><b>Schritte</b><span>'+n+'/'+l.length+'</span></div>'
   +(l.length?'<ul>'+l.map(function(s){return'<li><label><input type="checkbox" data-schritt-ok="'+esc(s.id)+'"'+(s.erledigt?' checked':'')+'> <span'+(s.erledigt?' class="ok"':'')+'>'+esc(s.titel)+'</span>'+(s.bis?' <small>bis '+fd(s.bis)+'</small>':'')+'</label><button type="button" data-schritt-del="'+esc(s.id)+'" aria-label="Schritt '+esc(s.titel)+' l\u00f6schen">\u2715</button></li>'}).join('')+'</ul>':'')
   +'<form class="schritt-neu"><input name="titel" placeholder="Neuer Schritt" required autocomplete="off"><input type="date" name="bis" aria-label="Bis (optional)"><button>+</button></form></div>'}
function einbauen(){var m=document.querySelector('main'),d;if(!m)return;
  var a=m.querySelectorAll('article.fach-entry[data-kat="Abgaben"]');if(!a.length)return;d=load();if(!d)return;
  a.forEach(function(r){if(r.querySelector('.schritte'))return;var id=r.getAttribute('data-eid'),x=finden(d,id);if(x)r.insertAdjacentHTML('beforeend',block(x,id))})}
function aendern(id,fn){var d=load();if(!d)return;var x=finden(d,id);if(!x)return;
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
document.head.insertAdjacentHTML('beforeend','<style>.schritte{margin-top:8px;border-top:1px dashed var(--accbd,#a9d08e);padding-top:6px}.schritte-kopf{display:flex;justify-content:space-between;font-size:.85rem}.schritte ul{list-style:none;margin:4px 0;padding:0}.schritte li{display:flex;align-items:center;gap:6px;min-height:36px}.schritte li label{flex:1}.schritte li input{width:20px;height:20px;min-height:0;vertical-align:middle}.schritte li .ok{text-decoration:line-through;opacity:.6}.schritte li button{min-height:32px;padding:0 10px}.schritt-neu{display:flex;gap:6px;flex-wrap:wrap}.schritt-neu input[name=titel]{flex:1 1 140px;min-height:36px}.schritt-neu input[type=date]{min-height:36px}.schritt-neu button{min-height:36px;min-width:44px}</style>');
var n=0,iv=setInterval(function(){var m=document.querySelector('main');if(m){clearInterval(iv);new MutationObserver(einbauen).observe(m,{childList:true,subtree:true});einbauen()}else if(++n>100)clearInterval(iv)},100);
})();
