
import*as C from './core.js';
import*as X from './xlsx-import.js';
const KEY='planer-db';
let db=JSON.parse(localStorage.getItem(KEY)||'null');
const $=s=>document.querySelector(s);
const FARBE={erledigt:['#548235','#fff'],'in Arbeit':['#FFFF00','#000'],offen:['#C00000','#fff'],überfällig:['#ED7D31','#fff'],abgesagt:['#FF7C80','#7F0000'],verschoben:['#9DC3E6','#1F3864']};
const save=()=>localStorage.setItem(KEY,JSON.stringify(db));
const ABO='planer-abo';
const aboCfg=()=>JSON.parse(localStorage.getItem(ABO)||'{}');
const aboSave=c=>localStorage.setItem(ABO,JSON.stringify(c));
async function aboHole(url){const u=url.trim().replace(/^webcal:/i,'https:');const r=await fetch(u,{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);const t=await r.text();if(!t.includes('BEGIN:VCALENDAR'))throw new Error('keine Kalenderdaten');return C.icsAbgleich(db,C.parseICS(t))}
const aboUebernehmen=r=>{r.neu.forEach((n,i)=>db.ereignis.push({...n,id:'A'+Date.now()+i,serie_id:''}));r.aenderung.forEach(a=>{const e=db.ereignis.find(x=>x.id===a.id);if(e)a.diff.forEach(d=>{e[d.feld]=d.neu})});save()};
async function aboAuto(){const c=aboCfg();if(!c.url||Date.now()-(c.zuletzt||0)<216e5)return;
  try{const r=await aboHole(c.url);aboSave({...c,zuletzt:Date.now()});
    if(r.neu.length||r.aenderung.length)$('main').insertAdjacentHTML('afterbegin',`<p>Kalender-Abo: ${r.neu.length} neue und ${r.aenderung.length} geänderte Termine. Öffne Termine und tippe auf Speichern und aktualisieren.</p>`)}catch(e){}}
const fmt=d=>new Intl.DateTimeFormat(undefined,{dateStyle:'medium'}).format(C.parse(d));
const fach=id=>db.fach.find(f=>f.id===id);
const chip=st=>{const[b,f]=FARBE[st];const x=st==='abgesagt'?'text-decoration:line-through;':'';return `<span class="chip" style="background:${b};color:${f};${x}">${st}</span>`};
const jetzt=()=>new Date();
async function init(){
  if(!db){db=await (await fetch('data/beispiel.json')).json();save()}
  document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>show(b.dataset.v));
  show(db.meta&&db.meta.beispiel?'termine':'heute');
  if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
  aboAuto();
}
function show(v){$('main').innerHTML=V[v]();if(W[v])W[v]()}
const row=(e,short)=>{const f=fach(e.fach_id);const st=C.anzeigeStatus(e,jetzt(),db.einstellung);
  const n=f?(short?(f.kurzname||f.name):f.name):'';const fc=st==='erledigt'?'#548235':(f?f.farbe:'inherit');
  return `<tr class="${st==='abgesagt'?'abg':''}"><td data-l="Datum">${fmt(e.datum)}</td><td data-l="Zeit">${e.von}${e.bis?'-'+e.bis:''}</td><td data-l="Fach" style="color:${fc}">${n}</td><td data-l="Titel">${e.titel}</td><td data-l="Art">${e.art}</td><td data-l="Status">${chip(st)}</td></tr>`};
const tbl=(evs,short)=>`<div class="scroll"><table><tr><th>Datum</th><th>Zeit</th><th>Fach</th><th>Titel</th><th>Art</th><th>Status</th></tr>${evs.map(e=>row(e,short)).join('')}</table></div>`;
const V={
heute(){const evs=C.events(db),t=C.iso(jetzt());const h=evs.filter(e=>e.datum===t);const n=C.naechster(evs,jetzt());
  return `<h2>Heute</h2>${h.length?tbl(h,true):'<p>Heute stehen keine Termine an.</p>'}<p>Nächster Termin: ${n?fmt(n.datum)+' '+n.von+' '+n.titel:'keiner'}</p>`},
zeitraum(){return `<h2>Zeitraum</h2><select id="zr"><option value="woche">Woche</option><option value="monat">Monat</option><option value="semester">Semester</option><option value="jahr">Jahr</option></select><div id="zo"></div>`},
fortschritt(){const fs=C.fortschritt(db,C.events(db),jetzt(),db.einstellung);
  return `<h2>Studienfortschritt</h2><p>ECTS-Countdown: ${C.ectsCountdown(fs)}</p><div class="scroll"><table><tr><th>Fach</th><th>ECTS</th><th>Status</th><th>Offen</th><th>Note</th></tr>${fs.map(x=>`<tr><td data-l="Fach" style="color:${x.erledigt?'#548235':x.fach.farbe}">${x.fach.name}</td><td data-l="ECTS">${x.fach.ects}</td><td data-l="Status">${chip(x.erledigt?'erledigt':'offen')}</td><td data-l="Offen">${x.offen}</td><td data-l="Note">${x.note}</td></tr>`).join('')}</table></div>`},
pruefblatt(){const f=C.pruefblatt(db,C.events(db));
  return `<h2>Prüfblatt</h2>${f.length?`<table class="pb">${f.map(x=>`<tr style="background:#FFFF00;color:#000"><td data-l="Eintrag">${x.id}</td><td data-l="Fehler">${x.fehler}</td></tr>`).join('')}</table>`:'<p>Keine Fehler gefunden.</p>'}`},
termine(){const o=db.einstellung.listen;const opt=a=>a.map(x=>`<option>${x}</option>`).join('');const c=aboCfg();
  const hint=db.meta&&db.meta.beispiel?'<p><b>Beispieldaten aktiv.</b> Wähle unten deine Excel-Datei. Sie ersetzt die Beispieldaten ohne weitere Rückfrage.</p>':'';
  return `<h2>Termine</h2>${hint}<form id="f"><input type="date" name="datum" required><input type="time" name="von"><input type="time" name="bis"><select name="fach_id"><option value="">kein Fach</option>${db.fach.map(f=>`<option value="${f.id}">${f.name}</option>`).join('')}</select><input name="titel" placeholder="Titel"><select name="art">${opt(o.art)}</select><label>Serie jeden Samstag bis <input type="date" name="serie_bis"></label><button>Speichern</button></form>${tbl(C.events(db),false)}<hr><h3>Kalender-Abo</h3><input id="abou" type="url" placeholder="Abo-Link (https oder webcal)" value="${(c.url||'').replace(/"/g,'&quot;')}"> <button id="abos">Speichern und aktualisieren</button><p>${c.zuletzt?'Zuletzt geprüft: '+new Date(c.zuletzt).toLocaleString():'Noch nicht geprüft.'}</p><h3>Import und Export</h3><button id="ex">JSON exportieren</button> <input type="file" id="im" accept=".json"> <input type="file" id="ics" accept=".ics"> <input type="file" id="xl" accept=".xlsx"><div id="icsout"></div>`}
};
const W={
zeitraum(){const draw=()=>{const a=$('#zr').value,j=jetzt(),evs=C.events(db);
  const z=a==='semester'?C.semesterZeitraum(db,j):C.zeitraum(a,j);if(!z){$('#zo').innerHTML='<p>Kein laufendes Semester.</p>';return}
  const sel=evs.filter(e=>C.beginn(e)>=z.a&&C.beginn(e)<=z.b),c=C.kennzahlen(sel,j,db.einstellung),n=C.naechster(sel,j),ab=C.naechster(sel,j,'Abgabe');
  const li=o=>Object.entries(o).map(([k,v])=>`<li>${k}: ${v}</li>`).join('');
  $('#zo').innerHTML=`<p>Tage bis Ende: ${C.tageBis(z.b,j)}</p><p>Einträge gesamt: ${c.gesamt}, erledigt: ${c.erledigt}, Fortschritt: ${Math.round(c.fortschritt*100)} Prozent</p><p>Nächster Termin: ${n?fmt(n.datum)+' '+n.von+' '+n.titel:'keiner'}</p><p>Nächste Abgabe: ${ab?fmt(ab.datum)+' '+ab.titel:'keine'}</p><h3>Nach Art</h3><ul>${li(c.art)}</ul><h3>Nach Status</h3><ul>${li(c.status)}</ul>${tbl(sel,true)}`};
  $('#zr').onchange=draw;draw()},
termine(){
  $('#f').onsubmit=ev=>{ev.preventDefault();const d=Object.fromEntries(new FormData(ev.target));const bis=d.serie_bis;delete d.serie_bis;
    const b={...d,fach_id:d.fach_id||null,status_eingabe:'offen',verschoben_auf:'',quelle:'manuell',notiz:'',id:'T'+Date.now()};
    if(bis){const sid='SER'+Date.now();db.ereignis.push(...C.serie({...b,serie_id:sid},bis,6))}else db.ereignis.push(b);
    save();show('termine')};
  $('#ex').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db,null,1)],{type:'application/json'}));a.download='planer.json';a.click()};
  $('#im').onchange=async e=>{db=JSON.parse(await e.target.files[0].text());save();show('termine')};
  $('#abos').onclick=async()=>{const url=$('#abou').value.trim(),o=$('#icsout');
    if(!url){aboSave({});o.innerHTML='<p>Abo-Link entfernt.</p>';return}
    o.innerHTML='<p>Lade Kalender ...</p>';
    try{const r=await aboHole(url);aboSave({url,zuletzt:Date.now()});
      o.innerHTML=`<p>${r.neu.length} neu, ${r.aenderung.length} geändert, ${r.gleich} unverändert</p><ul>${r.aenderung.map(a=>`<li>${a.id}: ${a.diff.map(d=>`${d.feld} ${d.alt} zu ${d.neu}`).join(', ')}</li>`).join('')}</ul>${r.neu.length||r.aenderung.length?'<button id="aok">Übernehmen</button>':''}`;
      if($('#aok'))$('#aok').onclick=()=>{aboUebernehmen(r);show('termine')}}
    catch(err){o.innerHTML=`<p>Abruf nicht möglich (${err.message}). Der Anbieter erlaubt den Zugriff aus dem Browser eventuell nicht. Lade stattdessen die .ics-Datei.</p>`}};
  $('#xl').onchange=async e=>{const s=await X.readXlsx(e.target.files[0]);const m=X.mapWorkbook(s,db.einstellung.listen);const r=X.mergeImport(db,m);
    $('#icsout').innerHTML=`<p>${r.neu.fach.length} neue Fächer, ${r.neu.ereignis.length} neue Termine, ${r.vorhanden} bereits vorhanden</p><ul>${m.hinweise.concat(r.konflikte).map(x=>`<li>${x}</li>`).join('')}</ul><button id="okx">Neue übernehmen</button>`;
    $('#okx').onclick=()=>{X.applyMerge(db,r);save();show('termine')};
    if(db.meta&&db.meta.beispiel){X.ersetzeBeispiel(db,m);save();show('heute')}};
  $('#ics').onchange=async e=>{const r=C.icsAbgleich(db,C.parseICS(await e.target.files[0].text()));
    $('#icsout').innerHTML=`<p>${r.neu.length} neu, ${r.aenderung.length} geändert, ${r.gleich} unverändert</p><button id="ok">Neue übernehmen</button><ul>${r.aenderung.map(a=>`<li>${a.id}: ${a.diff.map(d=>`${d.feld} ${d.alt} zu ${d.neu}`).join(', ')}</li>`).join('')}</ul>`;
    $('#ok').onclick=()=>{r.neu.forEach((n,i)=>db.ereignis.push({...n,id:'I'+Date.now()+i,serie_id:''}));save();show('termine')}}
}};
init();
