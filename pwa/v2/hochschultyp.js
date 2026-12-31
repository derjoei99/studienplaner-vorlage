// Zusatz: Hochschultyp pro Profil (Einstellungen). Steuert die Auswahl bei "Art" und ob es Anmeldungen gibt.
// Rueckgaengig machen: die Zeile mit hochschultyp.js in index.html entfernen.
(function(){
var L=localStorage,ov=document.getElementById('ov');
if(!ov)return;
var HS=[["BFI Wien", "fh"], ["FH Technikum Wien", "fh"], ["HAW Campus Wien", "fh"], ["FH Vorarlberg", "fh"], ["CU Carinthia University of Applied Sciences", "fh"], ["HAW Wiener Neustadt", "fh"], ["HAW St. Pölten", "fh"], ["IMC Krems", "fh"], ["FH Salzburg", "fh"], ["HAW Kufstein Tirol", "fh"], ["FH Campus 02", "fh"], ["FH Joanneum", "fh"], ["FH Oberösterreich", "fh"], ["HAW Burgenland", "fh"], ["MCI Innsbruck", "fh"], ["FH Wien der WKW", "fh"], ["Lauder Business School", "fh"], ["fh Gesundheit", "fh"], ["Ferdinand Porsche FernFH", "fh"], ["FH für angewandte Militärwissenschaften", "fh"], ["FH Gesundheitsberufe OÖ", "fh"], ["Universität Wien", "uni"], ["Universität Graz", "uni"], ["Universität Innsbruck", "uni"], ["Universität Salzburg", "uni"], ["Universität Klagenfurt", "uni"], ["Johannes Kepler Universität Linz", "uni"], ["TU Wien", "uni"], ["TU Graz", "uni"], ["Montanuniversität Leoben", "uni"], ["BOKU Wien", "uni"], ["Veterinärmedizinische Universität Wien", "uni"], ["WU Wien", "uni"], ["Medizinische Universität Wien", "uni"], ["Medizinische Universität Graz", "uni"], ["Medizinische Universität Innsbruck", "uni"], ["Universität für Weiterbildung Krems", "uni"], ["ISTA", "uni"], ["Akademie der bildenden Künste Wien", "uni"], ["Universität für angewandte Kunst Wien", "uni"], ["Universität für Musik und darstellende Kunst Wien", "uni"], ["Universität Mozarteum Salzburg", "uni"], ["Kunstuniversität Graz", "uni"], ["Kunstuniversität Linz", "uni"]];
var TYPEN=[['uni','\u00d6ffentliche Universit\u00e4t'],['fh','Fachhochschule / HAW'],['ph','P\u00e4dagogische Hochschule'],['privatuni','Privatuniversit\u00e4t'],['privathochschule','Privathochschule']];
var BASIS=['Vor Ort','Online','Abgabe','Pr\u00fcfung','M\u00fcndliche Pr\u00fcfung','Pr\u00e4sentation'];
var ALLE=['Klausur','Online-Test','Haus\u00fcbung','Projektarbeit','Seminararbeit','Abschlussarbeit','Gruppenarbeit','Mitarbeit','Vorlesung','\u00dcbung','Anwesenheitspflicht'];
var ANM=['LV-Anmeldung','Pr\u00fcfungsanmeldung'];
function esc(s){return String(s==null?'':s).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split('"').join('&quot;')}
function profile(){try{return JSON.parse(L.getItem('sp2-profile')||'[]')}catch(e){return[]}}
function prof(){var l=profile(),a=L.getItem('sp2-aktiv');return l.find(function(x){return x.id===a})||l[0]||null}
function key(){var p=prof();return!p||p.id==='p0'?'planer-db':'sp2-db-'+p.id}
function anmeldungStandard(t){return t==='uni'||t==='ph'}
function typVon(name){var n=String(name||'').trim().toLowerCase(),r=HS.filter(function(h){return h[0].toLowerCase()===n})[0];return r?r[1]:''}
function box(){
  var p=prof();if(!p)return'';
  var t=p.typ||'',an=t==='privatuni'||t==='privathochschule'?!!p.anmeldung:anmeldungStandard(t);
  return'<div id="ht-box"><h2>Hochschule</h2><p>Der Typ bestimmt, welche Arten du bei Terminen ausw\u00e4hlen kannst.</p>'
   +'<label>Hochschule<input id="ht-name" list="ht-liste" value="'+esc(p.hs||'')+'" placeholder="Name eingeben oder ausw\u00e4hlen" autocomplete="off"></label>'
   +'<datalist id="ht-liste">'+HS.map(function(h){return'<option value="'+esc(h[0])+'">'}).join('')+'</datalist>'
   +'<label>Typ<select id="ht-typ"><option value="">Bitte w\u00e4hlen</option>'+TYPEN.map(function(x){return'<option value="'+x[0]+'"'+(x[0]===t?' selected':'')+'>'+x[1]+'</option>'}).join('')+'</select></label>'
   +'<label><input type="checkbox" id="ht-an"'+(an?' checked':'')+'> Anmeldungen (LV und Pr\u00fcfung) anzeigen</label>'
   +'<button type="button" id="ht-ok">Hochschule speichern</button><p id="ht-m" aria-live="polite"></p></div>';
}
function sperre(){
  var t=document.getElementById('ht-typ'),a=document.getElementById('ht-an');if(!t||!a)return;
  var v=t.value;
  if(v==='privatuni'||v==='privathochschule'){a.disabled=false}
  else{a.disabled=true;a.checked=anmeldungStandard(v)}
}
function einfuegen(){
  if(ov.dataset.mode!=='settings'||ov.querySelector('#ht-box'))return;
  var h=box();if(!h)return;
  var p=prof(),h2=ov.querySelector('h2');
  if(p&&!p.typ&&h2)h2.insertAdjacentHTML('afterend',h);else ov.insertAdjacentHTML('beforeend',h);
  sperre();
}
function artenAnwenden(typ,anmeldung){
  var db;try{db=JSON.parse(L.getItem(key())||'null')}catch(e){db=null}
  if(!db)return false;
  db.einstellung=db.einstellung||{};var li=db.einstellung.listen=db.einstellung.listen||{};
  var cur=Array.isArray(li.art)&&li.art.length?li.art.slice():BASIS.slice();
  ALLE.forEach(function(a){if(cur.indexOf(a)<0)cur.push(a)});
  ANM.forEach(function(a){var i=cur.indexOf(a);if(anmeldung){if(i<0)cur.push(a)}else if(i>=0)cur.splice(i,1)});
  li.art=cur;L.setItem(key(),JSON.stringify(db));return true;
}
ov.addEventListener('input',function(e){
  if(e.target.id!=='ht-name')return;
  var t=typVon(e.target.value),s=document.getElementById('ht-typ');
  if(t&&s){s.value=t;sperre()}
});
ov.addEventListener('change',function(e){if(e.target.id==='ht-typ')sperre()});
ov.addEventListener('click',function(e){
  if(!e.target.closest('#ht-ok'))return;
  var m=document.getElementById('ht-m'),name=document.getElementById('ht-name').value.trim(),typ=document.getElementById('ht-typ').value,an=document.getElementById('ht-an').checked;
  if(!typ){m.textContent='Bitte einen Typ w\u00e4hlen.';return}
  var l=profile(),a=L.getItem('sp2-aktiv'),p=l.find(function(x){return x.id===a})||l[0];
  if(!p){m.textContent='Kein Profil gefunden.';return}
  p.hs=name;p.typ=typ;p.anmeldung=(typ==='privatuni'||typ==='privathochschule')?an:anmeldungStandard(typ);
  L.setItem('sp2-profile',JSON.stringify(l));L.setItem('sp2-hs-gefragt-'+p.id,'1');
  var ok=artenAnwenden(typ,p.anmeldung);
  m.textContent=ok?'Gespeichert. Die Auswahl bei "Art" wurde angepasst.':'Hochschule gespeichert. Es sind noch keine Daten vorhanden, die Arten folgen sp\u00e4ter.';
  if(ok&&window.SP&&typeof SP.reloadFromStorage==='function')SP.reloadFromStorage();
});
new MutationObserver(function(){setTimeout(einfuegen,60)}).observe(ov,{childList:true});
einfuegen();
function ersteFrage(){var p=prof();if(!p||p.typ)return;var k='sp2-hs-gefragt-'+p.id;if(L.getItem(k))return;L.setItem(k,'1');var b=document.getElementById('mb');if(b)b.click()}
var n=0,iv=setInterval(function(){if(window.SP&&window.SP.SEITEN&&window.SP.P){clearInterval(iv);setTimeout(ersteFrage,600)}else if(++n>60)clearInterval(iv)},200);
})();
