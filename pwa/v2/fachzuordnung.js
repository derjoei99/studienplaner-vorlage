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
function sel(d,cur,id){return'<select class="fach-zu" data-fzu="'+esc(id)+'" aria-label="Fach zuordnen" style="max-width:9em"><option value="">Kein Fach</option>'
  +(d.fach||[]).map(function(f){return'<option value="'+esc(f.id)+'"'+(f.id===cur?' selected':'')+'>'+esc(f.kurzname||f.name)+'</option>'}).join('')+'</select>'}
function einbauen(){var m=document.querySelector('main'),d=load();if(!m||!d)return;
  m.querySelectorAll('tr[data-eid]').forEach(function(r){
    var c=r.querySelector('td[data-excel-col="fach"]');if(!c||c.querySelector('select'))return;
    var x=finden(d,r.getAttribute('data-eid'));
    c.setAttribute('data-excel-readonly','');c.removeAttribute('contenteditable');
    c.innerHTML=sel(d,x?x.fach_id:'',r.getAttribute('data-eid'))})}
document.addEventListener('change',function(e){var s=e.target;if(!s||!s.classList||!s.classList.contains('fach-zu'))return;
  e.stopPropagation();var d=load();if(!d)return;var x=finden(d,s.getAttribute('data-fzu'));if(!x)return;
  x.fach_id=s.value||null;L.setItem(key(),JSON.stringify(d));
  if(window.SP&&SP.reloadFromStorage)SP.reloadFromStorage()},true);
function aufgaben(d){
  var l=(d.erledigung||[]).slice().sort(function(a,b){return String(a.erledigen_bis||a.datum||'')<String(b.erledigen_bis||b.datum||'')?-1:1});
  if(!l.length)return'<h2>Aufgaben</h2><p>Keine Aufgaben.</p>';
  return'<h2>Aufgaben</h2><div class="scroll"><table><tr><th>Datum</th><th>Fach</th><th>Titel</th><th>Status</th></tr>'+l.map(function(x){
    var dt=x.datum&&x.erledigen_bis&&x.datum!==x.erledigen_bis?fd(x.datum)+' \u2013 '+fd(x.erledigen_bis):fd(x.erledigen_bis||x.datum);
    return'<tr data-eid="'+esc('E'+x.id)+'"><td data-excel-col="datum" data-excel-readonly>'+dt+'</td><td data-excel-col="fach" data-excel-readonly></td><td data-excel-col="titel" data-excel-readonly>'+esc(x.titel)+'</td><td>'+esc(x.status_eingabe||'offen')+'</td></tr>'}).join('')+'</table></div>'}
async function start(){
  for(var i=0;i<100&&!(window.SP&&SP.P&&SP.ready);i++)await new Promise(function(r){setTimeout(r,100)});
  if(!(window.SP&&SP.P))return;
  await SP.ready;
  var o=SP.P.termine;
  if(o&&!o._fz){var n=function(){var h=o.apply(this,arguments),d=load();return d?h+aufgaben(d):h};n._fz=1;SP.P.termine=n;SP.render()}
  var m=document.querySelector('main');if(m)new MutationObserver(einbauen).observe(m,{childList:true,subtree:true});
  einbauen()}
start();
})();
