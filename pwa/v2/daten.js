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
function escHtml(value){return String(value==null?'':value).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function validDate(value){if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;var d=new Date(value+'T00:00:00Z');return !isNaN(d.getTime())&&d.toISOString().slice(0,10)===value}
function listOptions(values,current,placeholder){
  var list=Array.isArray(values)?values.map(String):[];current=String(current||'');
  if(current&&list.indexOf(current)<0)list.unshift(current);
  return '<option value="">'+escHtml(placeholder)+'</option>'+list.map(function(value){return '<option value="'+escHtml(value)+'"'+(value===current?' selected':'')+'>'+escHtml(value)+'</option>'}).join('');
}
function editErledigung(e,id,db){
  var dialog=$('#sp2-erl-editor');
  if(!dialog){
    dialog=document.createElement('dialog');dialog.id='sp2-erl-editor';document.body.appendChild(dialog);
    var style=document.createElement('style');style.textContent='#sp2-erl-editor{width:min(460px,calc(100vw - 28px));max-height:90vh;border:1px solid var(--bd,#888);border-radius:16px;padding:20px;color:var(--ink,#1b1b1b);background:var(--bg,#fff);box-shadow:0 12px 48px #0004}#sp2-erl-editor::backdrop{background:#0007}#sp2-erl-editor form{display:grid;gap:12px}#sp2-erl-editor h2{margin:0 0 4px;font-size:1.2rem}#sp2-erl-editor label{display:grid;gap:5px;font-size:.92rem}#sp2-erl-editor input,#sp2-erl-editor select{box-sizing:border-box;width:100%;min-height:42px;padding:8px;border:1px solid var(--bd,#888);border-radius:8px;background:var(--bg,#fff);color:var(--ink,#1b1b1b)}#sp2-erl-editor .sp2-edit-dates{display:grid;grid-template-columns:1fr 1fr;gap:10px}#sp2-erl-editor .sp2-edit-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:4px}#sp2-erl-editor button{min-height:42px;padding:8px 14px;border-radius:8px}';document.head.appendChild(style);
  }
  var fach=db.fach||[],fachId=String(e.fach_id||''),fachOptions='<option value="">Keine Zuordnung</option>';
  if(fachId&&!fach.some(function(f){return String(f.id)===fachId}))fachOptions+='<option value="'+escHtml(fachId)+'" selected>Unbekannte Zuordnung ('+escHtml(fachId)+')</option>';
  fachOptions+=fach.map(function(f){var id=String(f.id);return '<option value="'+escHtml(id)+'"'+(id===fachId?' selected':'')+'>'+escHtml(f.name||id)+'</option>'}).join('');
  var listen=(db.einstellung&&db.einstellung.listen)||{},kategorien=listen.kategorie||['Abgabe','Prüfung','Lernen','Sonstiges'],bereiche=listen.bereich||['Hausaufgabe','Lektüre','Projekt','Prüfungsvorbereitung','Sonstiges'];
  dialog.innerHTML='<form id="sp2-erl-form" data-id="'+escHtml(id)+'"><h2>Erledigung bearbeiten</h2><label>Titel<input name="titel" required value="'+escHtml(e.titel||'')+'"></label><div class="sp2-edit-dates"><label>Beginn (optional)<input type="date" name="datum" value="'+escHtml(e.datum&&e.datum!==e.erledigen_bis?e.datum:'')+'"></label><label>Frist<input type="date" name="erledigen_bis" required value="'+escHtml(e.erledigen_bis||e.datum||'')+'"></label></div><label>Fach / Modul<select name="fach_id">'+fachOptions+'</select></label><label>Kategorie<select name="kategorie">'+listOptions(kategorien,e.kategorie,'Keine Kategorie')+'</select></label><label>Art / Bereich<select name="bereich">'+listOptions(bereiche,e.bereich,'Kein Bereich')+'</select></label><div class="sp2-edit-actions"><button type="button" data-erl-cancel>Abbrechen</button><button type="submit">Speichern</button></div></form>';
  if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');
}
document.addEventListener('click',function(ev){
  var cancel=ev.target.closest('[data-erl-cancel]');if(cancel){var dlg=cancel.closest('dialog');if(dlg&&dlg.open)dlg.close();return}
  var b=ev.target.closest('[data-del],[data-ed]');if(!b)return;
  var del=b.hasAttribute('data-del'),id=b.getAttribute(del?'data-del':'data-ed');
  var db=dbl();if(!db)return;
  var f=finde(db,id);if(!f)return;
  var e=f.arr[f.i];
  if(del){
    if(!confirm('Eintrag "'+(e.titel||'')+'" l\u00f6schen?'))return;
    f.arr.splice(f.i,1);
  }else{
    if(f.erl){editErledigung(e,id,db);return}
    var t=prompt('Titel',e.titel||'');if(t===null||!t.trim())return;
    var d=prompt('Datum (JJJJ-MM-TT)',e.datum||'');
    if(d===null||!validDate(d)){alert('Bitte das Datum so eingeben: 2026-12-31');return}
    var bg=null;if(['Abgabe','Pr\u00fcfung','M\u00fcndliche Pr\u00fcfung','Pr\u00e4sentation'].indexOf(e.art)>=0){bg=prompt('Beginn (optional, JJJJ-MM-TT, leer = kein Beginn)',e.beginn||'');if(bg===null)return;bg=bg.trim();if(bg&&(!validDate(bg)||bg>d)){alert('Der Beginn muss ein g\u00fcltiges Datum am oder vor dem Datum sein.');return}}
    e.titel=t.trim();e.datum=d;if(bg!==null){if(bg&&bg<d)e.beginn=bg;else delete e.beginn}
  }
  localStorage.setItem(key(),JSON.stringify(db));
  try{sessionStorage.setItem('sp2-seite',String(window.SP?window.SP.seite:0))}catch(x){}
  location.reload();
});
document.addEventListener('submit',function(ev){
  var form=ev.target;if(form.id!=='sp2-erl-form')return;ev.preventDefault();
  var title=form.elements.titel.value.trim(),from=form.elements.datum.value,to=form.elements.erledigen_bis.value;
  if(!from)from=to;if(!title||!validDate(from)||!validDate(to)||to<from){alert('Bitte Titel und Frist eingeben; die Frist muss am oder nach dem Beginn liegen.');return}
  var db=dbl(),f=db&&finde(db,form.getAttribute('data-id'));if(!f||!f.erl){alert('Diese Erledigung wurde nicht gefunden.');return}
  var e=f.arr[f.i];e.titel=title;e.datum=from;e.erledigen_bis=to;e.fach_id=form.elements.fach_id.value||null;e.kategorie=form.elements.kategorie.value||'';e.bereich=form.elements.bereich.value||'';
  localStorage.setItem(key(),JSON.stringify(db));
  try{sessionStorage.setItem('sp2-seite',String(window.SP?window.SP.seite:0))}catch(x){}
  var dialog=$('#sp2-erl-editor');if(dialog&&dialog.open)dialog.close();location.reload();
});
})();
