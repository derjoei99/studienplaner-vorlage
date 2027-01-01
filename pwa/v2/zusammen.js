// Zusatz: Eintraege duplizieren (Knopf neben Bearbeiten) und doppelte Termine zusammenfuehren (z. B. aus Excel-Import und CIS-Stundenplan).
// Entfernte Duplikate werden in db.abo_ignoriert gemerkt, damit ein Kalender-Abo sie nicht neu anlegt.
// Rueckgaengig machen: die Zeile mit zusammen.js in index.html entfernen.
(function(){
var L=localStorage,main=document.querySelector('main');if(!main)return;
function profile(){try{return JSON.parse(L.getItem('sp2-profile')||'[]')}catch(e){return[]}}
function key(){var l=profile(),a=L.getItem('sp2-aktiv'),p=l.find(function(x){return x.id===a})||l[0];return!p||p.id==='p0'?'planer-db':'sp2-db-'+p.id}
function load(){try{return JSON.parse(L.getItem(key())||'null')}catch(e){return null}}
function save(d){L.setItem(key(),JSON.stringify(d));if(window.SP&&SP.reloadFromStorage)SP.reloadFromStorage()}
function esc(s){return String(s==null?'':s).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split('"').join('&quot;')}
function fd(s){return s?String(s).split('-').reverse().join('.'):''}
function seite(){var S=window.SP&&SP.SEITEN;var k=S&&S[SP.seite];return k?k[0]:''}
function norm(s){return String(s||'').trim().replace(/\s+/g,' ').toLocaleLowerCase()}
function ekey(e){return[e.datum||'',e.von||'',e.bis_datum||e.datum||'',e.bis||'',norm(e.titel)].join('|')}

// ---------- Duplizieren ----------
function finde(d,eid){eid=String(eid);if(eid.charAt(0)==='E'){var id=eid.slice(1),x=(d.erledigung||[]).filter(function(y){return String(y.id)===id})[0];if(x)return{liste:d.erledigung,x:x,erl:true}}
  var e=(d.ereignis||[]).filter(function(y){return String(y.id)===eid})[0];return e?{liste:d.ereignis,x:e,erl:false}:null}
function duplizieren(eid){
  var d=load();if(!d)return;var f=finde(d,eid);if(!f)return;
  var k=JSON.parse(JSON.stringify(f.x)),n=Date.now();
  k.id=(f.erl?'G':'T')+n;k.titel=(k.titel||'')+' (Kopie)';k.status_eingabe='offen';k.ext_uid='';k.serie_id='';k.verschoben_auf='';k.quelle=f.erl?(k.quelle||'Erledigung'):'App';
  if(Array.isArray(k.schritte))k.schritte=k.schritte.map(function(s,i){return Object.assign({},s,{id:'S'+n+'-'+i,erledigt:false})});
  var i=f.liste.indexOf(f.x);f.liste.splice(i+1,0,k);save(d);
  var neu=(f.erl?'E':'')+k.id;
  setTimeout(function(){var b=main.querySelector('[data-ed="'+neu+'"]');if(b){b.scrollIntoView({block:'center'});b.click()}},300);
}
function knoepfe(){main.querySelectorAll('td.ac').forEach(function(td){var ed=td.querySelector('[data-ed]');if(!ed||td.querySelector('[data-dup]'))return;
  ed.insertAdjacentHTML('afterend',' <button type="button" data-dup="'+esc(ed.getAttribute('data-ed'))+'" aria-label="Eintrag duplizieren" title="Duplizieren" style="min-height:32px;min-width:32px;padding:0 6px">\u29c9</button>')})}

// ---------- Duplikate finden ----------
function woerter(s){return norm(s).replace(/[^a-z0-9\u00e4\u00f6\u00fc\u00df ]/g,' ').split(' ').filter(function(w){return w.length>=3})}
function aehnlich(a,b){var x=norm(a.titel),y=norm(b.titel);if(!x||!y)return false;if(x.indexOf(y)>=0||y.indexOf(x)>=0)return true;
  var A=woerter(a.titel),B=woerter(b.titel);if(!A.length||!B.length)return false;var s=0;A.forEach(function(w){if(B.indexOf(w)>=0)s++});return s/Math.min(A.length,B.length)>=.6}
function passt(a,b){return a.datum===b.datum&&(a.von||'')===(b.von||'')&&(a.bis||'')===(b.bis||'')&&(a.art||'')===(b.art||'')&&(!a.fach_id||!b.fach_id||a.fach_id===b.fach_id)&&aehnlich(a,b)}
function gruppen(d){var l=(d.ereignis||[]).filter(function(e){return e.status_eingabe!=='abgesagt'}),frei=l.slice(),out=[];
  while(frei.length){var a=frei.shift(),g=[a];frei=frei.filter(function(b){if(g.some(function(x){return passt(x,b)})){g.push(b);return false}return true});if(g.length>1)out.push(g)}
  return out}
function fuelle(e){return(e.fach_id?3:0)+(e.notiz?1:0)+(Array.isArray(e.schritte)?e.schritte.length:0)+(e.ext_uid?2:0)+Math.min(2,norm(e.titel).length/40)}
var RANG={offen:0,verschoben:1,'in Arbeit':2,abgegeben:3,erledigt:4};
function zusammen(d,ids,behalte){
  var l=d.ereignis,k=l.filter(function(e){return e.id===behalte})[0];if(!k)return;
  var weg=l.filter(function(e){return ids.indexOf(e.id)>=0&&e.id!==behalte});
  d.abo_ignoriert=d.abo_ignoriert||[];
  weg.forEach(function(e){
    if(!k.fach_id&&e.fach_id)k.fach_id=e.fach_id;
    if(!k.von&&e.von){k.von=e.von;k.bis=e.bis}
    if(e.notiz&&String(k.notiz||'').indexOf(e.notiz)<0)k.notiz=[k.notiz,e.notiz].filter(Boolean).join(' | ');
    if(Array.isArray(e.schritte)&&e.schritte.length)k.schritte=(k.schritte||[]).concat(e.schritte);
    if((RANG[e.status_eingabe]||0)>(RANG[k.status_eingabe]||0))k.status_eingabe=e.status_eingabe;
    if(!k.ext_uid&&e.ext_uid)k.ext_uid=e.ext_uid;
    d.abo_ignoriert.push(ekey(e));if(e.ext_uid)d.abo_ignoriert.push('uid:'+e.ext_uid);
    (d.erledigung||[]).forEach(function(y){if(y.gehoert_zu===e.id)y.gehoert_zu=k.id});
  });
  d.ereignis=l.filter(function(e){return weg.indexOf(e)<0});
}
function panel(){
  var d=load();if(!d)return;var g=gruppen(d),fach={};(d.fach||[]).forEach(function(f){fach[f.id]=f.kurzname||f.name});
  var h='<div id="zf" role="dialog" aria-label="Duplikate zusammenf\u00fchren"><div class="zf-k"><b>Duplikate ('+g.length+')</b><button type="button" data-zf="zu" aria-label="Schlie\u00dfen">\u2715</button></div>';
  if(!g.length)h+='<p>Keine doppelten Termine gefunden.</p>';
  else h+='<p class="zf-h">Gleiches Datum, gleiche Zeit, gleiche Art und \u00e4hnlicher Titel. W\u00e4hle, welcher Eintrag bleibt. Fach, Notizen, ToDos und der weiteste Status werden \u00fcbernommen.</p>';
  g.forEach(function(gr,i){var best=gr.slice().sort(function(a,b){return fuelle(b)-fuelle(a)})[0];
    h+='<fieldset class="zf-g" data-ids="'+esc(gr.map(function(e){return e.id}).join(','))+'"><legend>'+fd(gr[0].datum)+(gr[0].von?' '+esc(gr[0].von)+(gr[0].bis?'\u2013'+esc(gr[0].bis):''):'')+' \u00b7 '+esc(gr[0].art||'')+'</legend>';
    gr.forEach(function(e){h+='<label><input type="radio" name="zf'+i+'" value="'+esc(e.id)+'"'+(e===best?' checked':'')+'> <span><b>'+esc(e.titel)+'</b><small>'+esc(e.quelle||'')+(fach[e.fach_id]?' \u00b7 '+esc(fach[e.fach_id]):' \u00b7 kein Fach')+' \u00b7 '+esc(e.status_eingabe||'')+'</small></span></label>'});
    h+='<button type="button" data-zf="eins">Zusammenf\u00fchren</button></fieldset>'});
  if(g.length>1)h+='<div class="zf-k"><button type="button" data-zf="alle" class="zf-los">Alle '+g.length+' zusammenf\u00fchren</button></div>';
  var p=document.getElementById('zf');if(p)p.remove();document.body.insertAdjacentHTML('beforeend',h+'</div>');
}
function leiste(){
  var da=main.querySelector('#zf-leiste'),soll=seite()==='termine';if(da&&!soll)da.remove();if(da||!soll)return;
  var d=load();if(!d)return;var n=gruppen(d).length;if(!n)return;
  var h2=main.querySelector('h2');if(h2)h2.insertAdjacentHTML('afterend','<div id="zf-leiste"><button type="button" data-zf="auf">'+n+' m\u00f6gliche Duplikate pr\u00fcfen</button></div>');
}
function gruppeAnwenden(fs,d){var ids=fs.getAttribute('data-ids').split(','),r=fs.querySelector('input:checked');if(r)zusammen(d,ids,r.value)}
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-dup],[data-zf]');if(!b)return;e.preventDefault();e.stopPropagation();
  if(b.hasAttribute('data-dup')){duplizieren(b.getAttribute('data-dup'));return}
  var w=b.getAttribute('data-zf'),d;
  if(w==='auf')panel();
  else if(w==='zu'){var p=document.getElementById('zf');if(p)p.remove()}
  else if(w==='eins'){d=load();gruppeAnwenden(b.closest('fieldset'),d);save(d);panel();var l=main.querySelector('#zf-leiste');if(l)l.remove();leiste()}
  else if(w==='alle'){d=load();document.querySelectorAll('#zf fieldset').forEach(function(fs){gruppeAnwenden(fs,d)});save(d);panel();var l2=main.querySelector('#zf-leiste');if(l2)l2.remove();leiste()}
},true);
document.head.insertAdjacentHTML('beforeend','<style>#zf-leiste{margin:6px 0}#zf-leiste button{min-height:38px;padding:4px 12px;border-radius:10px;border-color:#ED7D31}#zf{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:1200;width:min(520px,calc(100vw - 24px));max-height:calc(100vh - 40px);overflow:auto;background:var(--bg,#fff);color:var(--ink,#1b1b1b);border:1px solid var(--bd,#bbb);border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.3);padding:12px 14px}.zf-k{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:4px 0}.zf-h{font-size:.85rem;opacity:.8}.zf-g{border:1px solid var(--line,#ddd);border-radius:10px;margin:8px 0;padding:6px 10px}.zf-g legend{font-weight:700;padding:0 4px}.zf-g label{display:flex;gap:8px;align-items:flex-start;margin:6px 0}.zf-g input{width:20px;height:20px;min-height:0;margin-top:2px}.zf-g small{display:block;opacity:.75}.zf-g button{min-height:34px;margin-top:4px}.zf-los{font-weight:700;background:var(--acc,#217346);color:var(--onacc,#fff);border-color:var(--acc,#217346)}</style>');
new MutationObserver(function(){setTimeout(function(){knoepfe();leiste()},0)}).observe(main,{childList:true,subtree:true});
knoepfe();leiste();
window.SPZ={gruppen:gruppen,zusammen:zusammen};
})();
