(function(){
var L=localStorage,msg='';
function key(){var p=[],a=L.getItem('sp2-aktiv');try{p=JSON.parse(L.getItem('sp2-profile')||'[]')}catch(e){}
  var pr=p.find(function(x){return x.id===a})||p[0];return!pr||pr.id==='p0'?'planer-db':'sp2-db-'+pr.id}
function load(){try{return JSON.parse(L.getItem(key())||'null')}catch(e){return null}}
function esc(s){return String(s==null?'':s).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split('"').join('&quot;')}
function iso(d){var p=function(n){return String(n).padStart(2,'0')};return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())}
var KAT=['HWN','Bewerbungen','Gesundheit & Arzt','Beh\u00f6rden & Post','Finanzen & Vertr\u00e4ge'];
function seite(){
  var d=load();if(!d)return'<h2>Erfassen</h2><p>Noch keine Daten vorhanden.</p>';
  var l=d.einstellung&&d.einstellung.listen,kat=(l&&l.kategorie)||KAT,fach=d.fach||[];
  var fo='<option value="">Erledigungen (ohne Fach)</option>'+fach.map(function(f){return'<option value="'+esc(f.id)+'">'+esc(f.name)+'</option>'}).join('');
  var ko='<option value="">Keine Kategorie</option>'+kat.map(function(k){return'<option>'+esc(k)+'</option>'}).join('');
  var neu=(d.erledigung||[]).filter(function(x){return String(x.id).charAt(0)==='G'}).slice(-5).reverse().map(function(x){
    var f=fach.filter(function(y){return y.id===x.fach_id})[0];
    return'<li>'+esc(x.titel)+(x.kategorie?' \u00b7 '+esc(x.kategorie):'')+(f?' \u00b7 '+esc(f.name):'')+'</li>'}).join('');
  var zu='<option value="">Eigenst\u00e4ndige Aufgabe</option>'+(d.ereignis||[]).map(function(x){return'<option value="'+esc(x.id)+'">'+esc(x.titel)+' ('+esc(x.art||'Termin')+')</option>'}).join('')+(d.erledigung||[]).filter(function(x){return!x.gehoert_zu}).map(function(x){return'<option value="E'+esc(x.id)+'">'+esc(x.titel)+' (Aufgabe)</option>'}).join('');
  var m=msg;msg='';
  return'<h2>Erfassen</h2><form id="erf" style="display:grid;gap:8px"><input name="titel" placeholder="Aufgabe" required autocomplete="off">'
   +'<label>Kategorie<select name="kategorie">'+ko+'</select></label>'
   +'<label>Hinzuf\u00fcgen zu<select name="fach_id">'+fo+'</select></label>'
   +'<label>Beginn (optional)<input type="date" name="beginn"></label>'
   +'<label>Frist<input type="date" name="frist" required></label>'
   +'<label>Geh\u00f6rt zu (optional)<select name="gehoert_zu">'+zu+'</select></label>'
   +'<label>ToDos (optional, eins pro Zeile)<textarea name="todos" rows="3" placeholder="z. B. Gliederung&#10;Quellen suchen"></textarea></label>'
   +'<button type="submit" style="min-height:48px;font-weight:700">Speichern</button></form>'
   +(m?'<p role="status"><b>'+esc(m)+'</b></p>':'')
   +(neu?'<h2>Zuletzt erfasst</h2><ul>'+neu+'</ul>':'')}
document.addEventListener('submit',function(e){
  if(!e.target||e.target.id!=='erf')return;e.preventDefault();
  var d=load();if(!d)return;var f=new FormData(e.target),t=String(f.get('titel')||'').trim();if(!t)return;
  var fr=String(f.get('frist')||''),bg=String(f.get('beginn')||'');if(!fr)return;if(bg&&bg>fr){msg='Der Beginn muss am oder vor der Frist liegen.';window.SP.render();return}var h=bg||fr;
  d.erledigung=d.erledigung||[];
  d.erledigung.push({id:'G'+Date.now(),datum:h,erledigen_bis:fr,von:'',bis:'',fach_id:f.get('fach_id')||null,kategorie:String(f.get('kategorie')||''),bereich:'',titel:t,status_eingabe:'offen'});
  var neu=d.erledigung[d.erledigung.length-1],gz=String(f.get('gehoert_zu')||''),td=String(f.get('todos')||'').split(/\r?\n/).map(function(s){return s.trim()}).filter(Boolean);
  if(gz){neu.gehoert_zu=gz;if(!neu.fach_id){var pz=gz.charAt(0)==='E'?(d.erledigung||[]).filter(function(y){return'E'+y.id===gz})[0]:(d.ereignis||[]).filter(function(y){return y.id===gz})[0];if(pz&&pz.fach_id)neu.fach_id=pz.fach_id}}
  if(td.length)neu.schritte=td.map(function(s,i){return{id:'S'+Date.now()+i,titel:s,bis:'',erledigt:false}});
  L.setItem(key(),JSON.stringify(d));msg='Gespeichert: '+t;
  Promise.resolve(window.SP.reloadFromStorage()).then(function(){var i=document.querySelector('#erf [name=titel]');if(i)i.focus()})},true);
async function start(){
  for(var i=0;i<100&&!(window.SP&&SP.SEITEN&&SP.P);i++)await new Promise(function(r){setTimeout(r,100)});
  if(!(window.SP&&SP.SEITEN&&SP.P))return;
  await SP.ready;
  if(SP._erf)return;SP._erf=1;
  function einhaengen(){SP.P.erfassen=seite;if(SP.SEITEN.some(function(s){return s[0]==='erfassen'}))return;
    var i=SP.SEITEN.findIndex(function(s){return s[0]==='home'});SP.SEITEN.splice(i>=0?i+1:1,0,['erfassen','Erfassen','\u270d\ufe0f'])}
  var alt=SP.vorRender;SP.vorRender=function(){if(alt)alt.apply(this,arguments);einhaengen()};
  einhaengen();SP.render()}
start();
})();
