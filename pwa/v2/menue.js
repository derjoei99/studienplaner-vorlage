(function(){
var ov=document.getElementById('ov');if(!ov)return;
var st=document.createElement('style');
st.textContent='#dm h3{margin:16px 0 4px}#dm .r{margin:10px 0}#dm .r b{display:block}#dm .r small{display:block;opacity:.7;margin-bottom:4px}#dm input,#dm button{margin:2px 4px 2px 0}#dm p:empty{display:none}';
document.head.appendChild(st);
function el(t,h){var e=document.createElement(t);if(h)e.innerHTML=h;return e}
function zeile(titel,hinweis,knoten){
  var r=el('div');r.className='r';
  r.appendChild(el('b',titel));
  if(hinweis)r.appendChild(el('small',hinweis));
  knoten.forEach(function(n){if(n)r.appendChild(n)});
  return r;
}
function umbauen(){
  if(ov.querySelector('#dm'))return;
  var g=function(id){return ov.querySelector('#'+id)};
  if(!g('ics')||!g('xp')||!g('xf'))return;
  var kopf=Array.prototype.find.call(ov.children,function(c){return c.tagName==='H2'&&c.textContent.trim()==='Daten'});
  if(!kopf)return;
  var imp=g('imp'),impP=imp?imp.parentNode:null;
  var xp=g('xp'),ics=g('ics');xp.textContent='Sicherung (.json)';ics.textContent='Kalender (.ics)';
  var xpi=g('xpi');if(xpi)xpi.textContent='Sicherung einspielen (.json)';
  var dm=el('div');dm.id='dm';
  dm.appendChild(el('h2','Daten'));
  dm.appendChild(el('h3','\u2B07 Herunterladen'));
  dm.appendChild(zeile('Sicherung','Alle Daten dieses Profils und der App als Datei, ohne Cloud-Zugang.',[xp]));
  dm.appendChild(zeile('Kalender','Termine f\u00fcr Google, Outlook oder Apple Kalender.',[ics]));
  dm.appendChild(el('h3','\u2B06 Hochladen aus Datei'));
  dm.appendChild(zeile('Sicherung wiederherstellen','Ersetzt alle Daten durch eine gespeicherte .json-Datei. Ältere Sicherungen funktionieren auch.',[xpi,g('xi')]));
  dm.appendChild(zeile('Excel-Datei (.xlsx)','Studienplaner-Mappe von deinem Ger\u00e4t einlesen.',[g('xf')]));
  dm.appendChild(zeile('Kalender-Datei (.ics)','F\u00fcgt nur neue Termine hinzu, nichts wird \u00fcberschrieben.',[g('if')]));
  dm.appendChild(el('h3','\ud83d\udd04 Online abrufen'));
  dm.appendChild(zeile('Excel aus eigener Cloud','Adresse und Passwort, optional.',[g('cu'),g('pw'),g('cl')]));
  dm.appendChild(zeile('Kalender-Abo','Adresse (https:// oder webcal://), gleicht nur neue Termine ab.',[g('au'),g('ab')]));
  var rs=g('rs');
  if(rs){dm.appendChild(el('h3','\u26A0 Zur\u00fccksetzen'));dm.appendChild(zeile('Alle lokalen Daten l\u00f6schen','Vorher eine Sicherung herunterladen.',[rs]))}
  var ak=el('div');ak.hidden=true;['sx','sf','sm'].forEach(function(i){if(g(i))ak.appendChild(g(i))});dm.appendChild(ak);
  dm.appendChild(g('cm')||el('p'));
  dm.appendChild(g('xpm')||el('p'));
  var alt=[],n=kopf;
  while(n&&n!==impP){alt.push(n);n=n.nextSibling}
  alt.forEach(function(x){if(x.parentNode===ov)ov.removeChild(x)});
  if(impP&&impP.parentNode===ov)ov.insertBefore(dm,impP);else ov.appendChild(dm);
}
new MutationObserver(function(){setTimeout(umbauen,0)}).observe(ov,{childList:true});
})();
