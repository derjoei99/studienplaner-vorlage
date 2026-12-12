
import*as C from './core.js';
import*as X from './xlsx-import.js';
const KEY='planer-db';
let db=JSON.parse(localStorage.getItem(KEY)||'null');
const $=s=>document.querySelector(s);
const FARBE={erledigt:['#548235','#fff'],'in Arbeit':['#FFFF00','#000'],offen:['#C00000','#fff'],überfällig:['#ED7D31','#fff'],abgesagt:['#FF7C80','#7F0000'],verschoben:['#9DC3E6','#1F3864']};
const FR=['Abgabe','Prüfung','Mündliche Prüfung','Präsentation'];
const ARTF={Abgabe:'#548235','Prüfung':'#ED7D31','Mündliche Prüfung':'#ED7D31','Präsentation':'#ED7D31','Vor Ort':'#2F5597',Online:'#9DC3E6'};
const MEHR=[['fristen','Fristen'],['wochenaufwand','Wochenaufwand'],['kalender','Kalender'],['erledigungen','Erledigungen'],['archiv','Archiv'],['einstellungen','Einstellungen']];
const save=()=>localStorage.setItem(KEY,JSON.stringify(db));
const ABO='planer-abo';
const aboCfg=()=>JSON.parse(localStorage.getItem(ABO)||'{}');
const aboSave=c=>localStorage.setItem(ABO,JSON.stringify(c));
async function aboHole(url){const u=url.trim().replace(/^webcal:/i,'https:');const r=await fetch(u,{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);const t=await r.text();if(!t.includes('BEGIN:VCALENDAR'))throw new Error('keine Kalenderdaten');return C.icsAbgleich(db,C.parseICS(t))}
const aboUebernehmen=r=>{r.neu.forEach((n,i)=>db.ereignis.push({...n,id:'A'+Date.now()+i,serie_id:''}));r.aenderung.forEach(a=>{const e=db.ereignis.find(x=>x.id===a.id);if(e)a.diff.forEach(d=>{e[d.feld]=d.neu})});save()};
async function aboAuto(){const c=aboCfg();if(!c.url||Date.now()-(c.zuletzt||0)<216e5)return;
  try{const r=await aboHole(c.url);aboSave({...c,zuletzt:Date.now()});
    if(r.neu.length||r.aenderung.length)$('main').insertAdjacentHTML('afterbegin',`<p>Kalender-Abo: ${r.neu.length} neue und ${r.aenderung.length} geänderte Termine. Öffne Terminliste und tippe auf Speichern und aktualisieren.</p>`)}catch(e){}}
const fmt=d=>new Intl.DateTimeFormat(undefined,{dateStyle:'medium'}).format(C.parse(d));
const fach=id=>db.fach.find(f=>f.id===id);
const chip=st=>{if(!FARBE[st])return st;const[b,f]=FARBE[st];const x=st==='abgesagt'?'text-decoration:line-through;':'';return `<span class="chip" style="background:${b};color:${f};${x}">${st}</span>`};
const jetzt=()=>new Date();
async function init(){
  if(!db){db=await (await fetch('data/beispiel.json')).json();save()}
  $('nav').insertAdjacentHTML('beforeend','<button data-v="mehr">Mehr</button>');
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
  return `<h2>Prüfung</h2>${f.length?`<table class="pb">${f.map(x=>`<tr style="background:#FFFF00;color:#000"><td data-l="Eintrag">${x.id}</td><td data-l="Fehler">${x.fehler}</td></tr>`).join('')}</table>`:'<p>Keine Fehler gefunden.</p>'}`},
termine(){const o=db.einstellung.listen;const opt=a=>a.map(x=>`<option>${x}</option>`).join('');const c=aboCfg();
  const hint=db.meta&&db.meta.beispiel?'<p><b>Beispieldaten aktiv.</b> Wähle unten deine Excel-Datei. Sie ersetzt die Beispieldaten ohne weitere Rückfrage.</p>':'';
  return `<h2>Terminliste</h2>${hint}<form id="f"><input type="date" name="datum" required><input type="time" name="von"><input type="time" name="bis"><select name="fach_id"><option value="">kein Fach</option>${db.fach.map(f=>`<option value="${f.id}">${f.name}</option>`).join('')}</select><input name="titel" placeholder="Titel"><select name="art">${opt(o.art)}</select><label>Serie jeden Samstag bis <input type="date" name="serie_bis"></label><button>Speichern</button></form>${tbl(C.events(db),false)}<hr><h3>Kalender-Abo</h3><input id="abou" type="url" placeholder="Abo-Link (https oder webcal)" value="${(c.url||'').replace(/"/g,'&quot;')}"> <button id="abos">Speichern und aktualisieren</button><p>${c.zuletzt?'Zuletzt geprüft: '+new Date(c.zuletzt).toLocaleString():'Noch nicht geprüft.'}</p><h3>Import und Export</h3><button id="ex">JSON exportieren</button><p>JSON-Sicherung laden</p><input type="file" id="im" accept=".json,application/json"><p>Kalenderdatei (.ics) laden</p><input type="file" id="ics" accept=".ics,text/calendar"><p>Excel-Datei laden</p><input type="file" id="xl"><div id="icsout"></div>`},
mehr(){return `<h2>Mehr</h2>${MEHR.map(([v,t])=>`<button class="mb" data-go="${v}" style="display:block;width:100%;margin:6px 0;text-align:left">${t}</button>`).join('')}`},
fristen(){const j=jetzt();
  const evs=C.events(db).filter(e=>FR.includes(e.art)&&!['erledigt','abgesagt'].includes(e.status_eingabe)).sort((a,b)=>C.ende(a)-C.ende(b));
  const rows=evs.map(e=>{const d=C.tageBis(C.ende(e),j),f=fach(e.fach_id);const col=d<0?'#7F0000':d<=3?'#C00000':d<=7?'#ED7D31':'#548235';
    return `<tr><td data-l="Datum">${fmt(e.datum)}</td><td data-l="Titel">${e.titel}</td><td data-l="Fach">${f?(f.kurzname||f.name):''}</td><td data-l="Countdown"><span class="chip" style="background:${col};color:#fff">${d<0?'überfällig':d===0?'heute':d+' Tage'}</span></td></tr>`}).join('');
  return `<h2>Fristen</h2>${evs.length?`<div class="scroll"><table><tr><th>Datum</th><th>Titel</th><th>Fach</th><th>Countdown</th></tr>${rows}</table></div>`:'<p>Keine offenen Fristen.</p>'}`},
wochenaufwand(){const w=C.wochenstunden(C.events(db));const ks=Object.keys(w).sort();const max=Math.max(1,...Object.values(w));
  return `<h2>Wochenaufwand</h2>${ks.length?`<div class="scroll"><table><tr><th>Woche ab</th><th>Stunden</th><th>Verlauf</th></tr>${ks.map(k=>`<tr><td data-l="Woche ab">${fmt(k)}</td><td data-l="Stunden">${w[k].toFixed(1)}</td><td data-l="Verlauf"><div style="width:120px"><div style="background:#2F5597;height:10px;width:${Math.round(w[k]/max*100)}%;min-width:2px"></div></div></td></tr>`).join('')}</table></div>`:'<p>Keine geplanten Stunden.</p>'}`},
kalender(){return `<h2>Kalender</h2><div><button id="kp">‹</button> <b id="km"></b> <button id="kn">›</button></div><div id="kg"></div><div id="kd"></div><p>Grün Abgabe, orange Prüfung, blau Vor Ort, hellblau Online, grau sonstige. Tippe auf einen Tag.</p>`},
erledigungen(){const l=(db.erledigung||[]).slice().sort((a,b)=>(a.erledigen_bis||a.datum||'').localeCompare(b.erledigen_bis||b.datum||''));
  return `<h2>Erledigungen</h2><form id="ef"><input name="titel" placeholder="Aufgabe" required><input type="date" name="bis" required><select name="fach_id"><option value="">kein Fach</option>${db.fach.map(f=>`<option value="${f.id}">${f.name}</option>`).join('')}</select><button>Speichern</button></form>${l.length?`<div class="scroll"><table><tr><th>Bis</th><th>Aufgabe</th><th>Fach</th><th>Status</th><th></th></tr>${l.map(x=>{const f=fach(x.fach_id),st=x.status_eingabe||'offen';return `<tr><td data-l="Bis">${fmt(x.erledigen_bis||x.datum)}</td><td data-l="Aufgabe">${x.titel}</td><td data-l="Fach">${f?(f.kurzname||f.name):''}</td><td data-l="Status">${chip(st)}</td><td><button class="tg" data-id="${x.id}">${st==='erledigt'?'wieder offen':'erledigt'}</button></td></tr>`}).join('')}</table></div>`:'<p>Noch keine Erledigungen.</p>'}`},
archiv(){const t=C.iso(jetzt());const l=C.events(db).filter(e=>e.datum<t||['erledigt','abgesagt'].includes(e.status_eingabe)).reverse();
  return `<h2>Archiv</h2>${l.length?tbl(l,false):'<p>Noch nichts archiviert.</p>'}`},
einstellungen(){const s=db.einstellung||{};const val=v=>Array.isArray(v)?v.join(', '):(v&&typeof v==='object'?JSON.stringify(v):v);
  const li=o=>Object.entries(o).map(([k,v])=>`<li>${k}: ${val(v)}</li>`).join('');
  const allg=Object.fromEntries(Object.entries(s).filter(([k])=>k!=='listen'));
  return `<h2>Einstellungen</h2><p>Überblick, die Werte stammen aus deiner Excel-Datei.</p><ul>${li(allg)}</ul><h3>Listen</h3><ul>${li(s.listen||{})}</ul><h3>Semester</h3><ul>${(db.semester||[]).map(x=>`<li>${x.name||x.art}: ${fmt(x.beginn)} bis ${fmt(x.ende)}</li>`).join('')}</ul>`}
};
const W={
mehr(){document.querySelectorAll('.mb').forEach(b=>b.onclick=()=>show(b.dataset.go))},
kalender(){let m=new Date(jetzt().getFullYear(),jetzt().getMonth(),1);
  const draw=()=>{const y=m.getFullYear(),mo=m.getMonth(),n=new Date(y,mo+1,0).getDate(),off=(m.getDay()+6)%7,evs=C.events(db),t=C.iso(jetzt());
    $('#km').textContent=new Intl.DateTimeFormat(undefined,{month:'long',year:'numeric'}).format(m);
    let h=['Mo','Di','Mi','Do','Fr','Sa','So'].map(x=>`<div style="text-align:center;color:#666">${x}</div>`).join('')+'<div></div>'.repeat(off);
    for(let d=1;d<=n;d++){const k=C.iso(new Date(y,mo,d));const es=evs.filter(e=>e.datum===k);
      h+=`<div class="kt" data-d="${k}" style="border:1px solid ${k===t?'#FFC000':'#ccc'};background:${k===t?'#FFF2CC':'#fff'};min-height:48px;padding:2px;border-radius:6px"><div>${d}</div><div>${es.slice(0,4).map(e=>`<span style="display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:2px;background:${ARTF[e.art]||'#999'}"></span>`).join('')}</div></div>`}
    $('#kg').innerHTML=`<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:3px">${h}</div>`;
    document.querySelectorAll('.kt').forEach(c=>c.onclick=()=>{const es=evs.filter(e=>e.datum===c.dataset.d);$('#kd').innerHTML=es.length?tbl(es,true):'<p>Keine Termine an diesem Tag.</p>'})};
  $('#kp').onclick=()=>{m=new Date(m.getFullYear(),m.getMonth()-1,1);draw()};
  $('#kn').onclick=()=>{m=new Date(m.getFullYear(),m.getMonth()+1,1);draw()};draw()},
erledigungen(){
  $('#ef').onsubmit=ev=>{ev.preventDefault();const d=Object.fromEntries(new FormData(ev.target));db.erledigung=db.erledigung||[];
    db.erledigung.push({id:'G'+Date.now(),datum:d.bis,erledigen_bis:d.bis,von:'',bis:'',fach_id:d.fach_id||null,titel:d.titel,status_eingabe:'offen'});save();show('erledigungen')};
  document.querySelectorAll('.tg').forEach(b=>b.onclick=()=>{const x=db.erledigung.find(y=>String(y.id)===b.dataset.id);if(x){x.status_eingabe=x.status_eingabe==='erledigt'?'offen':'erledigt';save();show('erledigungen')}})},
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
