// Zusatz: Sicherung (JSON) sowie Bearbeiten und Loeschen von Eintraegen.
// Rueckgaengig machen: die Zeile mit daten.js in index.html entfernen.
(function(){
var $=function(s){return document.querySelector(s)};
function profile(){try{return JSON.parse(localStorage.getItem('sp2-profile')||'[]')}catch(e){return[]}}
function prof(){var l=profile();return l.find(function(p){return p.id===localStorage.getItem('sp2-aktiv')})||l[0]||{id:'p0'}}
function key(){var p=prof();return p.id==='p0'?'planer-db':'sp2-db-'+p.id}
function dbl(){try{return JSON.parse(localStorage.getItem(key())||'null')}catch(e){return null}}
function erlaubt(k){return k==='planer-db'||k.indexOf('sp2-db-')===0||k.indexOf('sp2-eigene')===0}

// Nach Bearbeiten oder Loeschen auf derselben Seite bleiben statt zurueck auf Home
var seite0=null;try{seite0=sessionStorage.getItem('sp2-seite');sessionStorage.removeItem('sp2-seite')}catch(e){}
if(seite0!==null){
  var versuche=0,warte=setInterval(function(){
    versuche++;
    var bereit=window.SP&&window.SP.SEITEN&&window.SP.SEITEN.length>=9&&document.querySelector('#dots .ft');
    if(bereit||versuche>40){clearInterval(warte);if(window.SP&&window.SP.go)window.SP.go(Number(seite0)||0)}
  },100);
}

// Alte Cloud-Zeile aus dem Menue entfernen; vorhandene Schluessel und Zugangsdaten unangetastet lassen.
function cloudWeg(){
  var cu=$('#cu');if(!cu)return;
  var r=cu.closest('.r');
  if(r){r.remove();return}
  ['cu','pw','cl'].forEach(function(id){var x=$('#'+id);if(x)x.remove()});
}
new MutationObserver(function(){setTimeout(cloudWeg,50)}).observe($('#ov'),{childList:true});

// Menue: Sicherung speichern und wiederherstellen
new MutationObserver(function(){
  var m=$('#cm');
  if(m&&!$('#sx'))m.insertAdjacentHTML('afterend','<h2>Sicherung</h2><p>Alle Profile als Datei sichern oder wiederherstellen:</p><button id="sx">Sicherung speichern (.json)</button><input id="sf" type="file" accept=".json,application/json" aria-label="Sicherung wiederherstellen"><p id="sm" aria-live="polite"></p>');
}).observe($('#ov'),{childList:true});

document.addEventListener('click',function(ev){
  if(!ev.target.closest('#sx'))return;
  var out={version:1,profile:profile(),aktiv:localStorage.getItem('sp2-aktiv')||'',daten:{}};
  for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(erlaubt(k))out.daten[k]=localStorage.getItem(k)}
  var a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(out)],{type:'application/json'}));
  a.download='studienplaner-sicherung-'+new Date().toISOString().slice(0,10)+'.json';
  a.click();
  var s=$('#sm');if(s)s.textContent='Sicherung gespeichert ('+Object.keys(out.daten).length+' Datensaetze). Passwoerter sind nicht enthalten.';
});

document.addEventListener('change',async function(ev){
  if(ev.target.id!=='sf'||!ev.target.files[0])return;
  var s=$('#sm');
  try{
    var o=JSON.parse(await ev.target.files[0].text());
    if(o.version!==1||!o.daten||typeof o.daten!=='object')throw new Error('keine gueltige Sicherung');
    var ks=Object.keys(o.daten).filter(erlaubt);
    if(!ks.length)throw new Error('keine Daten enthalten');
    if(!confirm('Alle lokalen Daten durch die Sicherung ersetzen? ('+ks.length+' Datensaetze)'))return;
    ks.forEach(function(k){localStorage.setItem(k,o.daten[k])});
    if(Array.isArray(o.profile))localStorage.setItem('sp2-profile',JSON.stringify(o.profile));
    if(o.aktiv)localStorage.setItem('sp2-aktiv',o.aktiv);
    if(s)s.textContent='Sicherung geladen. Seite wird neu geladen ...';
    setTimeout(function(){location.reload()},600);
  }catch(e){if(s)s.textContent='Sicherung nicht lesbar: '+e.message}
});

// Tabellen: Knoepfe zum Bearbeiten und Loeschen je Zeile
function addButtons(){
  document.querySelectorAll('main table').forEach(function(t){
    if(!t.querySelector('input[data-t]')||t.querySelector('.ac'))return;
    var h=t.querySelector('tr');if(h)h.insertAdjacentHTML('beforeend','<th class="ac"><span class="sr">Aktionen</span></th>');
    t.querySelectorAll('tr').forEach(function(r){
      var c=r.querySelector('input[data-t]');if(!c)return;
      var id=c.getAttribute('data-t').split('"').join('&quot;');
      r.insertAdjacentHTML('beforeend','<td class="ac"><button data-ed="'+id+'" aria-label="Eintrag bearbeiten" style="min-height:32px;min-width:32px;padding:0 6px">\u270E</button> <button data-del="'+id+'" aria-label="Eintrag l\u00f6schen" style="min-height:32px;min-width:32px;padding:0 6px">\uD83D\uDDD1</button></td>');
    });
  });
}
new MutationObserver(addButtons).observe($('main'),{childList:true});
addButtons();
document.head.insertAdjacentHTML('beforeend','<style>.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}</style>');

function finde(db,id){
  if(id.charAt(0)==='E'){var i=(db.erledigung||[]).findIndex(function(y){return 'E'+y.id===id});if(i>=0)return{arr:db.erledigung,i:i,erl:true}}
  var j=(db.ereignis||[]).findIndex(function(y){return y.id===id});
  return j>=0?{arr:db.ereignis,i:j,erl:false}:null;
}
document.addEventListener('click',function(ev){
  var b=ev.target.closest('[data-del],[data-ed]');if(!b)return;
  var del=b.hasAttribute('data-del'),id=b.getAttribute(del?'data-del':'data-ed');
  var db=dbl();if(!db)return;
  var f=finde(db,id);if(!f)return;
  var e=f.arr[f.i];
  if(del){
    if(!confirm('Eintrag "'+(e.titel||'')+'" l\u00f6schen?'))return;
    f.arr.splice(f.i,1);
  }else{
    var t=prompt('Titel',e.titel||'');if(t===null||!t.trim())return;
    if(f.erl){
      var a=prompt('Von (JJJJ-MM-TT)',e.datum||e.erledigen_bis||'');if(a===null)return;
      var b=prompt('Bis (JJJJ-MM-TT)',e.erledigen_bis||e.datum||a);if(b===null)return;
      if(!/^\d{4}-\d{2}-\d{2}$/.test(a)||!/^\d{4}-\d{2}-\d{2}$/.test(b)||isNaN(Date.parse(a))||isNaN(Date.parse(b))||b<a){alert('Bitte einen gültigen Zeitraum eingeben; Bis muss am oder nach Von liegen.');return}
      e.titel=t.trim();e.datum=a;e.erledigen_bis=b;
    }else{
      var d=prompt('Datum (JJJJ-MM-TT)',e.datum||'');
      if(d===null||!/^\d{4}-\d{2}-\d{2}$/.test(d)||isNaN(Date.parse(d))){alert('Bitte das Datum so eingeben: 2026-12-31');return}
      e.titel=t.trim();e.datum=d;
    }
  }
  localStorage.setItem(key(),JSON.stringify(db));
  try{sessionStorage.setItem('sp2-seite',String(window.SP?window.SP.seite:0))}catch(x){}
  location.reload();
});
})();
