import*as C from '../core.js';
import*as X from '../xlsx-import.js';
const $=s=>document.querySelector(s);
let readyResolve;
const ready=new Promise(resolve=>{readyResolve=resolve});
const esc=s=>String(s??'').split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split('"').join('&quot;');
const KEY='planer-db',ART='sp2-art',EIG='sp2-eigene',PW='planer-cloud',CU='sp2-cloud-url';
const ARTEN=['Bachelor','Master','Diplom','Doktorat','Projektmanagement'];
const SEITEN=[['heute','Heute','📅'],['termine','Alle Termine','📋'],['erledigungen','Erledigungen','✅'],['kalender','Kalender','🗓'],['fortschritt','','📈'],['fristen','Fristen','⏰']];
const FARBE={erledigt:['#548235','#fff'],'in Arbeit':['#FFFF00','#000'],abgegeben:['#4472C4','#fff'],offen:['#C00000','#fff'],überfällig:['#ED7D31','#fff'],abgesagt:['#FF7C80','#7F0000'],verschoben:['#9DC3E6','#1F3864']};
const FR=['Abgabe','Prüfung','Mündliche Prüfung','Präsentation'];
let db=null,seite=0,cal={m:'monat',d:new Date(),sel:''};
const PL='sp2-profile',AK='sp2-aktiv';
const profile=()=>{let l=JSON.parse(localStorage.getItem(PL)||'null');if(!l){l=[{id:'p0',name:'Profil 1',art:localStorage.getItem(ART)||''}];localStorage.setItem(PL,JSON.stringify(l))}return l};
const setP=l=>localStorage.setItem(PL,JSON.stringify(l));
const prof=()=>profile().find(p=>p.id===localStorage.getItem(AK))||profile()[0];
const key=()=>prof().id==='p0'?KEY:'sp2-db-'+prof().id;
const save=()=>localStorage.setItem(key(),JSON.stringify(db));
const art=()=>prof().art||'';
const eig=()=>JSON.parse(localStorage.getItem(EIG+prof().id)||'[]');
const KALZEIT=()=>'sp2-kalender-zeitfenster-'+prof().id;
function zeitfenster(){let z;try{z=JSON.parse(localStorage.getItem(KALZEIT())||'null')}catch(e){}let von=z?Number(z.von):NaN,bis=z?Number(z.bis):NaN;if(!Number.isInteger(von)||von<0||von>23)von=8;if(!Number.isInteger(bis)||bis<1||bis>24||bis<=von)bis=Math.min(24,Math.max(18,von+1));return{von,bis}}
const wort=()=>art()==='Projektmanagement'?'Arbeitspaket':'Fach';
const jetzt=()=>new Date();
const fmt=d=>d?new Intl.DateTimeFormat('de-AT',{day:'2-digit',month:'2-digit',year:'numeric'}).format(C.parse(d)):'';
const fach=id=>db.fach.find(f=>f.id===id);
const name=i=>SEITEN[i][1]||(art()==='Projektmanagement'?'Projektfortschritt':'Studienfortschritt');
const chip=st=>{if(!FARBE[st])return esc(st);const[b,f]=FARBE[st];return `<span class="chip" style="background:${b};color:${f}">${esc(st)}</span>`};
const stat=e=>C.anzeigeStatus(e,jetzt(),db.einstellung);
const quelleLabel=q=>q==='manuell'?'App':q==='CIS-Import'?'Kalenderimport':q==='ICS-Import'?'Kalender':q==='Excel-Import'?'Excel':q||'';
const statusSelect=e=>{const current=e.status_eingabe||'offen',extra=db.einstellung.listen&&db.einstellung.listen.status||[],values=[...new Set(['offen','in Arbeit','abgegeben','erledigt','abgesagt','verschoben',...extra,current])];return `<select class="status-edit" data-status="${esc(e.id)}" aria-label="Status für ${esc(e.titel||'Eintrag')}">${values.map(v=>`<option value="${esc(v)}"${v===current?' selected':''}>${esc(v)}</option>`).join('')}</select>`};
const FACH_RING_STATUS=[
  {key:'erledigt',label:'Erledigt',color:'#65c982'},
  {key:'abgegeben',label:'Abgegeben',color:'#78a9ed'},
  {key:'in Arbeit',label:'In Arbeit',color:'#e5b45e'},
  {key:'offen',label:'Offen',color:'#9da8a1'},
  {key:'verschoben',label:'Verschoben',color:'#63c7d4'},
  {key:'abgesagt',label:'Abgesagt',color:'#78838c'},
  {key:'überfällig',label:'Überfällig',color:'#ff6b6b'},
  {key:'Sonstige',label:'Sonstige',color:'#b58bdc'}
];
const FACH_NOTEN={'1':['🥳','Sehr gut'],'2':['🙂','Gut'],'3':['🤨','Befriedigend'],'4':['😬','Genügend'],'5':['😅','Nicht genügend']};
function fachKategorie(e){
  const art=String(e.art||'').toLocaleLowerCase('de-AT'),bereich=String(e.bereich||'').toLocaleLowerCase('de-AT');
  if(e.art==='Planung'&&/abgabe/.test(bereich))return'Abgaben';
  if(e.art==='Planung'&&/prüfung/.test(bereich))return'Prüfungen';
  if(e.art==='Planung')return'Aufgaben';
  if(/abgabe/.test(art))return'Abgaben';
  if(/prüfung|klausur|examen|präsentation/.test(art))return'Prüfungen';
  return'Termine';
}
function fachRingHtml(evs){
  const d=C.fachStatusVerteilung(evs,jetzt(),db.einstellung),circ=2*Math.PI*58;let offset=0;
  const seg=FACH_RING_STATUS.map(x=>{
    const n=d.status[x.key]||0,arc=d.gesamt?circ*n/d.gesamt:0,gap=n&&d.gesamt>1?Math.min(2,arc/4):0;
    const out=`<circle class="fach-ring-segment" cx="80" cy="80" r="58" stroke="${x.color}" stroke-dasharray="${Math.max(0,arc-gap)} ${circ}" stroke-dashoffset="${-offset}" aria-label="${x.label}: ${n} von ${d.gesamt}"/>`;
    offset+=arc;return out;
  }).join('');
  const legend=FACH_RING_STATUS.map(x=>{const n=d.status[x.key]||0,p=d.gesamt?Math.round(n/d.gesamt*100):0;return `<div><i class="fach-ring-dot" style="background:${x.color}"></i><span>${esc(x.label)}</span><b>${n} · ${p}%</b></div>`}).join('');
  return `<section class="fach-card" aria-labelledby="fach-ring-heading"><h3 id="fach-ring-heading">Statusverteilung</h3><p class="fach-muted">${d.gesamt} zugeordnete Einträge · Anteile nach aktuellem Status</p><div class="fach-ring-layout"><div class="fach-ring-wrap"><svg class="fach-ring-svg" viewBox="0 0 160 160" role="img" aria-label="Statusverteilung aller zugeordneten Einträge"><title>Statusverteilung aller zugeordneten Einträge</title><circle class="fach-ring-track" cx="80" cy="80" r="58"/><g transform="rotate(-90 80 80)">${seg}</g></svg><div class="fach-ring-center"><strong>${d.gesamt}</strong><span>Einträge</span></div></div><div class="fach-ring-legend" aria-label="Statusanteile">${legend}</div></div><p class="fach-ring-note">Besucht zählt als Erledigt · Anstehend zählt als In Arbeit.</p></section>`;
}
function fachNotenHtml(f){
  const notes=(db.note||[]).filter(x=>x.fach_id===f.id).slice().sort((a,b)=>(Number(a.versuch)||0)-(Number(b.versuch)||0));
  const latest=notes[notes.length-1]||null,grade=latest?String(latest.note??'').trim():'',info=FACH_NOTEN[grade],attempt=latest?(Number(latest.versuch)||1):1;
  const result=info?`<div class="fach-grade-result ${grade==='5'?'fail':'pass'}"><span class="fach-grade-emoji">${info[0]}</span><div><b>Note ${esc(grade)} – ${info[1]}</b><span>${Number(grade)<=4?'Bestanden':'Nicht bestanden'} · Versuch ${attempt}</span></div></div>`:latest?`<div class="fach-grade-result"><span class="fach-grade-emoji">📝</span><div><b>Note ${esc(grade)}</b><span>Eingetragene Bewertung · Versuch ${attempt}</span></div></div>`:'<p class="fach-muted">Noch keine Note eingetragen.</p>';
  const custom=grade&&!FACH_NOTEN[grade]?`<option value="${esc(grade)}" selected>${esc(grade)} (bestehende Bewertung)</option>`:'';
  const options=Object.entries(FACH_NOTEN).map(([v,x])=>`<option value="${v}"${grade===v?' selected':''}>${v} – ${x[1]}</option>`).join('');
  return `<section class="fach-card" aria-labelledby="fach-grade-heading"><h3 id="fach-grade-heading">Prüfungsergebnis</h3><p class="fach-muted">Österreichische Hochschulnotenskala · 1–4 bestanden, 5 nicht bestanden.</p>${result}<form id="nof" class="fach-note-form"><input type="hidden" name="fach_id" value="${esc(f.id)}"><label>Note<select name="note"><option value=""${grade?'':' selected'}>Note wählen</option>${custom}${options}</select></label><label>Versuch<input type="number" name="versuch" min="1" max="9" value="${attempt}"></label><button type="submit">Speichern</button></form></section>`;
}
function fachDetailHtml(x,uni,sn){
  const f=x.fach,all=C.events(db).filter(e=>e.fach_id===f.id),filter=cal.fachFilter||'Alle';
  const kinds=['Alle','Termine','Aufgaben','Abgaben','Prüfungen'],shown=all.filter(e=>filter==='Alle'||fachKategorie(e)===filter);
  const buttons=kinds.map(k=>`<button type="button" data-fach-filter="${k}" class="${filter===k?'a':''}" aria-pressed="${filter===k}">${k}</button>`).join('');
  const rows=shown.slice().sort((a,b)=>C.ende(a)-C.ende(b)).map(e=>{
    const k=fachKategorie(e),label=e.art==='Planung'?k:e.art||k,d=datumLabel(e),time=e.von?` · ${esc(e.von)}${e.bis?'–'+esc(e.bis):''}`:'',note=e.notiz?`<p class="fach-entry-note">${esc(e.notiz)}</p>`:'';
    return `<article class="fach-entry"><div class="fach-entry-top"><b>${esc(e.titel||'Ohne Titel')}</b><span class="fach-entry-kind">${esc(label)}</span></div><div class="fach-entry-meta">${e.art==='Planung'?'Fällig':'Termin'}: ${esc(d)}${time}</div>${note}<div class="status-cell">${statusSelect(e)}${chip(stat(e))}</div></article>`;
  }).join('');
  const back='Zurück zum Fortschritt',ects=uni?`<span class="badge">${esc(String(Number(f.ects)||0))} ECTS</span>`:'';
  return `<button type="button" class="fach-detail-back" data-fach-back>‹ ${back}</button><section class="fach-detail-head"><div><h2>${esc(f.name)}</h2><div class="fach-detail-meta"><span class="badge">${esc(sn(f.semester_id||''))}</span>${ects}</div></div><span class="badge">${all.length} Einträge</span></section><div class="fach-detail-grid">${fachRingHtml(all)}${uni?fachNotenHtml(f):''}</div><section class="fach-card" aria-labelledby="fach-items-heading"><div class="fach-list-heading"><div><h3 id="fach-items-heading">Aufgaben, Abgaben, Termine &amp; Prüfungen</h3><p class="fach-muted">Einträge, die diesem Fach zugeordnet sind</p></div><span class="badge">${shown.length} Einträge</span></div><div class="fach-filters" role="group" aria-label="Einträge filtern">${buttons}</div><div class="fach-entries">${rows||'<p class="fach-muted">Für diese Ansicht gibt es keine Einträge.</p>'}</div></section>`;
}
const datumLabel=e=>e.art==='Planung'&&e.frist&&e.datum!==e.frist?`${fmt(e.datum)} – ${fmt(e.frist)}`:fmt(e.datum);
function row(e){const f=fach(e.fach_id),st=stat(e);
  const meta=[e.kategorie,e.bereich,quelleLabel(e.quelle)].filter(Boolean).map(esc).join(' · ');
  return `<tr data-eid="${esc(e.id)}" class="${st==='abgesagt'?'abg':''}"><td><input type="checkbox" data-t="${esc(e.id)}" ${e.status_eingabe==='erledigt'?'checked':''} aria-label="${esc(e.titel)} erledigt"></td><td data-excel-col="datum">${datumLabel(e)}</td><td data-excel-col="zeit">${esc(e.von)}${e.bis?'-'+esc(e.bis):''}</td><td data-excel-col="fach" style="color:${f?f.farbe:'inherit'}">${f?esc(f.kurzname||f.name):''}</td><td data-excel-col="titel"><span data-excel-value>${esc(e.titel)}</span>${meta?`<small class="src">${meta}</small>`:''}</td><td data-excel-col="art"${e.art==='Planung'?' data-excel-readonly':''}>${esc(e.art)}</td><td><div class="status-cell">${statusSelect(e)}${chip(st)}</div></td></tr>`}
const tbl=evs=>evs.length?`<div class="scroll"><table><tr><th></th><th>Datum</th><th>Zeit</th><th>Fach</th><th>Titel</th><th>Art</th><th>Status</th></tr>${evs.map(row).join('')}</table></div>`:'<p>Keine Einträge.</p>';
const opt=a=>a.map(x=>`<option>${esc(x)}</option>`).join('');
const fachOpt=()=>`<option value="">Keine Zuordnung</option>${db.fach.map(f=>`<option value="${esc(f.id)}">${esc(f.name)}</option>`).join('')}`;
const arten=()=>(db.einstellung.listen&&db.einstellung.listen.art)||['Vor Ort','Online','Abgabe','Prüfung','Präsentation'];
const selectOpts=(a,label)=>`<option value="">${esc(label)}</option>${a.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('')}`;
const taskKategorien=()=>(db.einstellung.listen&&db.einstellung.listen.kategorie)||['HWN','Bewerbungen','Gesundheit & Arzt','Behörden & Post','Finanzen & Verträge'];
const taskBereiche=()=>(db.einstellung.listen&&db.einstellung.listen.bereich)||['Abgabe','Alltag','Präsentationsvorbereitung','Prüfungsvorbereitung','Planung','Reserve','Lernen','Lesen','Schreiben','Recherche','Gruppenarbeit','Besprechung','Software & Tools','Audio & Medien'];
const neuForm=(datum='',abbrechen=false,zeit={})=>`<details class="neu"${abbrechen?' open':''}><summary>Neuer Eintrag</summary><form id="nf"><input type="date" name="datum" value="${esc(datum)}" required><input type="time" name="von" value="${esc(zeit.von||'')}"><input type="time" name="bis" value="${esc(zeit.bis||'')}"><select name="fach_id">${fachOpt()}</select><input name="titel" placeholder="Titel" required><select name="art">${opt(arten())}</select><button>Speichern</button>${abbrechen?'<button type="button" id="kal-cancel">Abbrechen</button>':''}</form></details>`;
const addT=d=>{const x=new Date(d);return x};
function zeitr(){const m=cal.m,d=cal.d,y=d.getFullYear(),mo=d.getMonth();
  if(m==='tag')return{a:C.iso(d),b:C.iso(d),t:fmt(C.iso(d))};
  if(m==='3tage'){const a=d,b=new Date(y,mo,d.getDate()+2);return{a:C.iso(a),b:C.iso(b),t:fmt(C.iso(a))+' bis '+fmt(C.iso(b))}};
  if(m==='woche'){const wd=(d.getDay()+6)%7,a=new Date(y,mo,d.getDate()-wd),b=new Date(y,mo,d.getDate()-wd+6);return{a:C.iso(a),b:C.iso(b),t:fmt(C.iso(a))+' bis '+fmt(C.iso(b))}}
  if(m==='monat')return{a:C.iso(new Date(y,mo,1)),b:C.iso(new Date(y,mo+1,0)),t:new Intl.DateTimeFormat('de-AT',{month:'long',year:'numeric'}).format(d)};
  if(m==='semester'){const z=C.semesterZeitraum(db,d);return z?{a:C.iso(z.a),b:C.iso(z.b),t:'Semester '+fmt(C.iso(z.a))+' bis '+fmt(C.iso(z.b))}:{a:'',b:'',t:'Kein Semester in diesem Zeitraum'}}
  if(m==='jahr')return{a:y+'-01-01',b:y+'-12-31',t:String(y)};
  const e=eig()[Number(m.slice(1))];return e?{a:e.a,b:e.b,t:e.n+': '+fmt(e.a)+' bis '+fmt(e.b)}:{a:'',b:'',t:''};
}
function grid(y,mo,mini,evs){const n=new Date(y,mo+1,0).getDate(),off=(new Date(y,mo,1).getDay()+6)%7,t=C.iso(jetzt());
  let h=['Mo','Di','Mi','Do','Fr','Sa','So'].map(x=>`<div>${x}</div>`).join('')+'<div></div>'.repeat(off);
  for(let i=1;i<=n;i++){const k=C.iso(new Date(y,mo,i));h+=`<div class="kt${k===t?' h':''}${k===cal.sel&&!mini?' s':''}" data-d="${k}">${i}${evs.some(e=>e.datum===k)?'<i></i>':''}</div>`}
  return `<div class="mg${mini?' mini':''}">${h}</div>`}
function lernlastHtml(){
  const ref=cal.loadDate?C.parse(cal.loadDate):jetzt(),mo=new Date(ref.getFullYear(),ref.getMonth(),ref.getDate()-((ref.getDay()+6)%7)),so=new Date(mo.getFullYear(),mo.getMonth(),mo.getDate()+6),von=C.iso(mo),bis=C.iso(so),l=C.lernlast(C.events(db),von,bis),max=Math.max(1,...l.tage.map(x=>x.geplant)),fmtH=n=>Number(n).toLocaleString('de-AT',{maximumFractionDigits:1});
  const tage=l.tage.map(x=>{const d=C.parse(x.datum),a=x.geplant?(.08+x.geplant/max*.3).toFixed(2):'0.03';return `<div class="ll-day" style="background:rgba(33,115,70,${a})"><b>${esc(new Intl.DateTimeFormat('de-AT',{weekday:'short'}).format(d))} ${fmt(x.datum).slice(0,5)}</b><strong>${fmtH(x.geplant)} h</strong><small>${fmtH(x.erledigt)} h erledigt</small></div>`}).join('');
  const rows=l.faecher.slice().sort((a,b)=>b.geplant-a.geplant).map(x=>{const f=fach(x.fach_id),p=x.geplant?Math.min(100,Math.round(x.erledigt/x.geplant*100)):0;return `<tr><td>${esc(f?f.name:x.fach_id)}</td><td>${fmtH(x.geplant)} h</td><td>${fmtH(x.erledigt)} h</td><td><div class="ll-course-bar"><i style="width:${p}%"></i><span>${p}%</span></div></td></tr>`}).join('');
  return `<div class="ll-week"><button type="button" data-lweek="-1" aria-label="Vorige Woche">‹</button><b>${fmt(von)} – ${fmt(bis)}</b><button type="button" data-lweek="1" aria-label="Nächste Woche">›</button></div><div class="ll-stats"><div><b>${fmtH(l.geplant)} h</b><span>geplante Kurszeit</span></div><div><b>${fmtH(l.erledigt)} h</b><span>als erledigt/abgegeben markiert</span></div></div><h2>Lernlast je Tag</h2><div class="ll-heat">${tage}</div><h2>Nach Fach</h2>${rows?`<div class="scroll"><table><tr><th>Fach</th><th>Geplant</th><th>Erledigt</th><th>Anteil erledigt</th></tr>${rows}</table></div>`:'<p>In dieser Woche gibt es keine zeitlich erfassten Fachtermine mit Von–Bis.</p>'}<p class="ll-note">Berechnet aus Fachterminen mit Von–Bis. „Erledigt“ zählt Termine, die im Planer als erledigt oder abgegeben markiert sind; das ist keine gemessene Fokuszeit. Erledigungen ohne Zeitangabe und der nicht fachbezogene Pomodoro-Timer zählen nicht mit.</p>`;
}
const P={
heute(){const t=C.iso(jetzt()),evs=C.events(db),lim=C.iso(new Date(jetzt().getFullYear(),jetzt().getMonth(),jetzt().getDate()+7));
  const tag=evs.filter(e=>e.datum===t),auf=evs.filter(e=>e.art==='Planung'&&e.status_eingabe!=='erledigt'&&(e.frist||e.datum)<=lim),n=C.naechster(evs,jetzt());
  return `<h2>${new Intl.DateTimeFormat('de-AT',{dateStyle:'full'}).format(jetzt())}</h2><h2>Termine heute</h2>${tbl(tag)}<h2>Aufgaben (bis 7 Tage)</h2>${tbl(auf)}<p>Nächster Termin: ${n?fmt(n.datum)+' '+esc(n.von)+' '+esc(n.titel):'keiner'}</p>`},
termine(){return `<h2>Alle Termine</h2>${neuForm()}${tbl(C.events(db).filter(e=>e.art!=='Planung'))}`},
  erledigungen(){return `<h2>Erledigungen</h2><details class="neu"><summary>Neue Aufgabe</summary><form id="ef"><input name="titel" placeholder="Aufgabe" required><label class="range-label">Von<input type="date" name="datum" required></label><label class="range-label">Bis<input type="date" name="erledigen_bis" required></label><label class="range-label">Kategorie<select name="kategorie">${selectOpts(taskKategorien(),'Kategorie wählen')}</select></label><label class="range-label">Art / Bereich<select name="bereich">${selectOpts(taskBereiche(),'Art der Erledigung wählen')}</select></label><label class="range-label">${art()==='Projektmanagement'?'Arbeitspaket':'Fach / Modul'}<select name="fach_id">${fachOpt()}</select></label><button>Speichern</button></form></details>${tbl(C.events(db).filter(e=>e.art==='Planung'))}`},
kalender(){const z=zeitr(),m=cal.m,d=cal.d,evs=C.events(db),E=eig(),zf=zeitfenster(),zeitRaster=m==='tag'||m==='3tage'||m==='woche';
  const mod=[['tag','Tag'],['3tage','3 Tage'],['woche','Woche'],['monat','Monat'],['semester','Semester'],['jahr','Jahr'],...E.map((x,i)=>['e'+i,x.n])];
  const seg=`<div class="seg">${mod.map(([k,t])=>`<button data-cm="${k}" class="${k===m?'a':''}">${esc(t)}</button>`).join('')}<button id="eg">+ Eigene</button></div>`;
  const nav=m[0]==='e'?`<div class="cn"><b>${esc(z.t)}</b></div>`:`<div class="cn"${zeitRaster?` data-h0="${zf.von}" data-h1="${zf.bis}"`:''}><button id="cp">&lt;</button><b>${esc(z.t)}</b><button id="cn">&gt;</button></div>`;
  const sel=z.a?evs.filter(e=>e.datum>=z.a&&e.datum<=z.b):[];
  const add=cal.form?neuForm(cal.draft&&cal.draft.datum||cal.sel||C.iso(cal.d),true,cal.draft||{}):'<button id="kal-neu" type="button" style="width:100%;min-height:48px;font-weight:700;background:var(--accbg,#e2efda);color:var(--acc,#217346);border:2px solid var(--acc,#217346);border-radius:10px;margin:4px 0 10px">+ Termin</button>';
  const hours=a=>Array.from({length:a[1]-a[0]+1},(_,i)=>a[0]+i).map(h=>`<option value="${h}"${h===a[2]?' selected':''}>${String(h).padStart(2,'0')}:00</option>`).join('');
  const zeitwahl=zeitRaster?`<div class="kal-zeitfenster"><label>Von <select id="kal-von">${hours([0,23,zf.von])}</select></label><label>Bis <select id="kal-bis">${hours([1,24,zf.bis])}</select></label></div><p class="kal-hinweis">Bestehende Termine außerhalb bleiben sichtbar. Im freien Zeitraster tippen für 1 Stunde oder ziehen, um die Dauer festzulegen.</p>`:'';
  let body;
  if(m==='monat')body=grid(d.getFullYear(),d.getMonth(),false,evs)+'<h2>'+(cal.sel?fmt(cal.sel):'Ganzer Monat')+'</h2>'+tbl(cal.sel?sel.filter(e=>e.datum===cal.sel):sel);
  else if(m==='jahr')body=`<div class="jg">${[...Array(12).keys()].map(i=>`<div class="jm"><b data-jm="${i}">${new Intl.DateTimeFormat('de-AT',{month:'long'}).format(new Date(d.getFullYear(),i,1))}</b>${grid(d.getFullYear(),i,true,evs)}</div>`).join('')}</div>`;
  else body=tbl(sel);
  return `<h2>Kalender</h2>${add}${seg}${zeitwahl}${nav}${body}`},
  fortschritt(){
  const fs=C.fortschritt(db,C.events(db),jetzt(),db.einstellung),m=cal.fp||'gesamt',W=wort(),uni=['Bachelor','Master','Diplom','Doktorat'].includes(art());
  const sems=db.semester.filter(s=>s.art==='Semester'),ord=db.semester.map(s=>s.id),sn=id=>{const s=db.semester.find(x=>x.id===id);return s?s.name:'ohne Semester'};
  const FF=`<details class="neu"><summary>${W} anlegen</summary><form id="ff"><input name="name" placeholder="Name" required>${uni?'<input name="ects" type="number" min="0" step="0.5" placeholder="ECTS" required>':''}<select name="semester_id">${sems.map(s=>`<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select><button>Speichern</button></form></details>${uni&&db.fach.length?`<details class="neu"><summary>Note eintragen</summary><form id="nof"><select name="fach_id">${db.fach.map(f=>`<option value="${esc(f.id)}">${esc(f.name)}</option>`).join('')}</select><input name="note" placeholder="Note, z. B. 2 (leer = löschen)" maxlength="6"><input name="versuch" type="number" min="1" max="9" value="1" aria-label="Versuch"><button>Speichern</button></form></details>`:''}<details class="neu"><summary>${uni?'Semester':'Projektphase'} anlegen</summary><form id="sf"><input name="name" placeholder="Name${uni?', z. B. 1. Semester':''}" required><input type="date" name="beginn" required><input type="date" name="ende" required><button>Speichern</button></form></details>`;
  if(cal.fach){const detail=fs.find(x=>x.fach.id===cal.fach);if(detail)return `<h2>${esc(name(SEITEN.findIndex(s=>s[0]==='fortschritt')))}</h2>${fachDetailHtml(detail,uni,sn)}`;cal.fach=''}
  if(!fs.length)return `<h2>${name(SEITEN.findIndex(s=>s[0]==='fortschritt'))}</h2><div class="seg"><button data-fp="gesamt" class="${m==='gesamt'?'a':''}">Gesamt</button><button data-fp="lernlast" class="${m==='lernlast'?'a':''}">Lernlast</button></div>${m==='lernlast'?lernlastHtml():'<p>Noch nichts angelegt.</p>'}${FF}`;
  const ids=[...new Set(fs.map(x=>x.fach.semester_id||''))].sort((p,q)=>ord.indexOf(p)-ord.indexOf(q));
  const agg=l=>{const e=uni?l.reduce((s,x)=>s+(Number(x.fach.ects)||0),0):l.length,d=uni?l.filter(x=>x.erledigt).reduce((s,x)=>s+(Number(x.fach.ects)||0),0):l.filter(x=>x.erledigt).length;return{e,d,p:e?Math.round(d/e*100):0,n:l.length,nd:l.filter(x=>x.erledigt).length}};
  const bar=p=>`<div class="bar"><i style="width:${p}%"></i></div>`;
  const seg=`<div class="seg"><button data-fp="gesamt" class="${m==='gesamt'?'a':''}">Gesamt</button>${ids.map(i=>`<button data-fp="${esc(i)}" class="${m===i?'a':''}">${esc(sn(i))}</button>`).join('')}<button data-fp="lernlast" class="${m==='lernlast'?'a':''}">Lernlast</button></div>`;
  const trs=l=>l.map(x=>`<tr><td>${esc(sn(x.fach.semester_id||''))}</td><td><button type="button" class="fach-open" data-fach-open="${esc(x.fach.id)}" aria-label="Details zu ${esc(x.fach.name)} öffnen">${esc(x.fach.name)} <span aria-hidden="true">›</span></button></td>${uni?`<td>${x.fach.ects}</td>`:''}<td>${chip(x.erledigt?'erledigt':'offen')}</td><td>${x.offen}</td>${uni?`<td>${esc(x.note)}</td>`:''}</tr>`).join('');
  const T=l=>`<div class="scroll"><table><tr><th>${uni?'Semester':'Phase'}</th><th>${uni?'Fach':'Arbeitspaket'}</th>${uni?'<th>ECTS</th>':''}<th>Status</th><th>Offen</th>${uni?'<th>Note</th>':''}</tr>${trs(l)}</table></div>`;
  let body;
  if(m==='lernlast')body=lernlastHtml();
  else if(m==='gesamt'){const g=agg(fs);body=`<div class="top"><div class="donut" style="--p:${g.p}"><b>${g.p}%</b></div><div><p><b>${g.d}</b> von ${g.e} ${uni?'ECTS erledigt':'Arbeitspaketen erledigt'}</p><p>${g.nd} von ${g.n} ${uni?'Fächern':'Arbeitspaketen'} erledigt</p>${uni?`<p>ECTS-Countdown: ${C.ectsCountdown(fs)}</p>`:''}</div></div><h2>${uni?'Pro Semester':'Nach Phase'}</h2>${ids.map(i=>{const s=agg(fs.filter(x=>(x.fach.semester_id||'')===i));return `<div class="sr"><span>${esc(sn(i))}</span>${bar(s.p)}<span>${s.d}/${s.e} ${uni?'ECTS':'Pakete'}</span></div>`}).join('')}<h2>${uni?'Alle Fächer':'Arbeitspakete'}</h2>${T(fs)}`}
  else{const l=fs.filter(x=>(x.fach.semester_id||'')===m),s=agg(l);body=`<div class="top"><div class="donut" style="--p:${s.p}"><b>${s.p}%</b></div><div><p><b>${esc(sn(m))}</b></p><p>${s.d} von ${s.e} ${uni?'ECTS erledigt':'Arbeitspaketen erledigt'}</p><p>${s.nd} von ${s.n} ${uni?'Fächern':'Arbeitspaketen'} erledigt</p></div></div>${T(l)}`}
  return `<h2>${name(SEITEN.findIndex(s=>s[0]==='fortschritt'))}</h2>${seg}${body}${FF}`},
fristen(){const j=jetzt(),evs=C.events(db).filter(e=>FR.includes(e.art)&&!['erledigt','abgesagt'].includes(e.status_eingabe)).sort((a,b)=>C.ende(a)-C.ende(b));
  const r=evs.map(e=>{const d=C.tageBis(C.ende(e),j),f=fach(e.fach_id),c=d<0?'#7F0000':d<=3?'#C00000':d<=7?'#ED7D31':'#548235';
    return `<tr><td>${fmt(e.datum)}</td><td>${esc(e.titel)}</td><td>${f?esc(f.kurzname||f.name):''}</td><td><span class="chip" style="background:${c};color:#fff">${d<0?'überfällig':d===0?'heute':d+' Tage'}</span></td></tr>`}).join('');
  return `<h2>Fristen</h2>${evs.length?`<div class="scroll"><table><tr><th>Datum</th><th>Titel</th><th>Fach</th><th>Countdown</th></tr>${r}</table></div>`:'<p>Keine offenen Fristen.</p>'}`}
};
document.head.insertAdjacentHTML('beforeend','<style>.bar{flex:1;height:14px;background:var(--line,#ddd);border-radius:7px;overflow:hidden}.bar i{display:block;height:100%;background:var(--acc,#217346)}.sr{display:flex;align-items:center;gap:8px;margin:6px 0}.sr span:first-child{width:110px}.sr span:last-child{width:90px;text-align:right}.top{display:flex;align-items:center;gap:16px;margin:8px 0}.donut{flex:none;width:112px;height:112px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(var(--acc,#217346) calc(var(--p)*1%),var(--line,#ddd) 0)}.donut b{width:78px;height:78px;border-radius:50%;background:var(--bg,#fff);display:grid;place-items:center;font-size:1.2rem}.src{display:block;font-size:.75em;opacity:.7;white-space:normal}</style>');
function render(){
  if(window.SP&&SP.vorRender)SP.vorRender();
  let h;try{h=P[SEITEN[seite][0]]()}catch(e){h='<p>Fehler: '+esc(e.message)+'</p>'}
  $('main').innerHTML=h;
  $('#lab').textContent=name(seite);$('#art').textContent='⋯';$('#art').setAttribute('aria-label','Weitere Bereiche öffnen');
  $('#dots').innerHTML=SEITEN.map((s,i)=>`<button class="ft${i===seite?' a':''}" data-g="${i}" aria-label="${esc(name(i))}">${s[2]||''}<span>${esc(name(i))}</span></button>`).join('')+'<button class="ft" id="tplus" aria-label="Neuer Tab">+</button>';
  $('#pv').disabled=seite===0;$('#nx').disabled=seite===SEITEN.length-1;
  const dd=$('#dots'),aa=dd.querySelector('.a');if(aa)dd.scrollLeft=aa.offsetLeft-dd.clientWidth/2+aa.offsetWidth/2;
}
function go(i){if(i!==seite){cal.fach='';cal.fachFilter='Alle'}seite=Math.max(0,Math.min(SEITEN.length-1,i));render();scrollTo(0,0)}
function menu(mode,hinweis){if(mode!=='settings'&&mode!=='more'){hinweis=mode||hinweis;mode='settings'}const ov=$('#ov'),close='<button id="mx" type="button">Schließen</button>';ov.hidden=false;ov.dataset.mode=mode;ov.setAttribute('aria-label',mode==='settings'?'Einstellungen':'Weitere Bereiche');$('#mb').setAttribute('aria-expanded',String(mode==='settings'));$('#art').setAttribute('aria-expanded',String(mode==='more'));
  if(mode==='more'){ov.innerHTML=`${close}<h2>Bereiche und Erweiterungen</h2><div class="tiles">${SEITEN.map((s,i)=>`<button class="tile${i===seite?' a':''}" data-g="${i}">${s[2]}<br>${esc(name(i))}</button>`).join('')}</div>`;return}
  ov.innerHTML=`${close}<h2>Einstellungen</h2>${hinweis?`<p><b>${esc(hinweis)}</b></p>`:''}<h2>Profile</h2><div class="ch">${profile().map(p=>`<button data-pf="${esc(p.id)}" class="${p.id===prof().id?'a':''}">${esc(p.name)}</button>`).join('')}</div><form id="pf"><input name="name" placeholder="Neues Profil, z. B. Master 2" required><select name="art">${ARTEN.map(a=>`<option>${a}</option>`).join('')}</select><button>Profil anlegen</button></form><button id="pr">Umbenennen</button> ${profile().length>1?'<button id="pd">Profil löschen</button>':''}<h2>Art dieses Profils</h2><div class="ch">${ARTEN.map(a=>`<button data-a="${a}" class="${a===art()?'a':''}">${a}</button>`).join('')}</div><h2>Daten</h2><p>Excel-Datei von deinem Gerät:</p><input id="xf" type="file" accept=".xlsx"><p>Oder aus deiner eigenen Cloud (optional):</p><input id="cu" type="url" placeholder="Cloud-Adresse (https://...)" value="${esc(localStorage.getItem(CU)||'')}"><input id="pw" type="password" placeholder="Passwort" autocomplete="off" value="${esc((JSON.parse(localStorage.getItem(PW)||'{}')).pw||'')}"> <button id="cl">Excel aus der Cloud laden</button><p id="cm"></p><button id="ics">Kalender exportieren (.ics)</button> ${db.meta&&db.meta.beispiel?`<button id="rs">Alle Daten zurücksetzen</button>`:''}<h2>Aussehen</h2><p>Helligkeit:</p><input id="t-d" type="range" min="0" max="1" step="0.05" value="${esc(localStorage.getItem('sp2-theme-d')||'0.1')}" aria-label="Helligkeit"><p>Farbe:</p><input id="t-c" type="range" min="0" max="360" step="1" value="${esc(localStorage.getItem('sp2-theme-c')||'142')}" aria-label="Farbton"><h2>Sicherung</h2><button id="ex">Daten als JSON exportieren</button><input id="im" type="file" accept=".json" style="display:none"><button id="imb">Daten aus JSON importieren</button>`;
}
async function importiere(f){const imp=X.mapWorkbook(await X.readXlsx(f),db.einstellung.listen),r=X.mergeImport(db,imp),nf=r.neu.fach.length,ne=r.neu.ereignis.length,ng=r.neu.erledigung.length;
  if(!confirm(`Excel-Daten mit diesem Profil zusammenführen?\n\n${nf} Fächer, ${ne} Termine, ${ng} Aufgaben.\n\n(vorhandene Daten bleiben erhalten)`))return;
  X.applyMerge(db,r);Object.assign(db.einstellung,imp.einstellung);db.meta={...db.meta,beispiel:false};save();
  $('#cm').textContent=`Zusammengeführt: ${nf} Fächer, ${ne} Termine, ${ng} Aufgaben neu (${r.vorhanden} bereits vorhanden).`;render();
}
async function cloud(){const m=$('#cm'),u=$('#cu').value.trim(),p=$('#pw').value.trim();
  if(!u.startsWith('https://')){m.textContent='Bitte eine Cloud-Adresse mit https:// eingeben.';return}
  if(!p){m.textContent='Bitte Passwort eingeben.';return}
  localStorage.setItem(CU,u);localStorage.setItem(PW,JSON.stringify({pw:p}));m.textContent='Lade ...';
  try{const r=await fetch(u,{headers:{Authorization:'Bearer '+p},cache:'no-store'});
    if(r.status===401)throw new Error('Passwort falsch');if(!r.ok)throw new Error('HTTP '+r.status);
    const b=await r.blob(),h=new Uint8Array(await b.slice(0,2).arrayBuffer());if(h[0]!==0x50||h[1]!==0x4B)throw new Error('keine Excel-Datei erhalten');
    await importiere(new File([b],'p.xlsx'));
  }catch(e){m.textContent='Abruf nicht möglich: '+e.message}
}
function ics(){
  const BS=String.fromCharCode(92),NL=String.fromCharCode(10),CR=String.fromCharCode(13),ex=s=>String(s).split(BS).join(BS+BS).split(';').join(BS+';').split(',').join(BS+',').split(NL).join(BS+'n'),dk=d=>d.split('-').join(''),now=new Date().toISOString().slice(0,19).split('-').join('').split(':').join('')+'Z';
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Studienplaner//DE','X-WR-CALNAME:Studienplaner'];
  for(const e of C.events(db)){
    if(!e.datum)continue;const nx=new Date(e.datum+'T12:00');nx.setDate(nx.getDate()+1);
    L.push('BEGIN:VEVENT','UID:'+e.id+'@studienplaner','DTSTAMP:'+now);
    if(e.von)L.push('DTSTART:'+dk(e.datum)+'T'+e.von.split(':').join('')+'00','DTEND:'+dk(e.datum)+'T'+(e.bis||e.von).split(':').join('')+'00');
    else L.push('DTSTART;VALUE=DATE:'+dk(e.datum),'DTEND;VALUE=DATE:'+dk(C.iso(nx)));
    L.push('SUMMARY:'+ex(e.titel));if(e.status_eingabe==='abgesagt')L.push('STATUS:CANCELLED');L.push('END:VEVENT');
  }
  L.push('END:VCALENDAR');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([L.join(CR+NL)+CR+NL],{type:'text/calendar'}));a.download='studienplaner.ics';a.click();
}
document.addEventListener('click',ev=>{
  const t=ev.target,g=s=>t.closest(s);let x;
  if(g('#mb')){menu('settings');return}if(g('#art')){menu('more');return}
  if(g('#mx')){$('#ov').hidden=true;$('#mb').setAttribute('aria-expanded','false');$('#art').setAttribute('aria-expanded','false');return}
  if(x=g('[data-g]')){$('#ov').hidden=true;go(Number(x.dataset.g));return}
  if(x=g('[data-pf]')){localStorage.setItem(AK,x.dataset.pf);cal.fp='';cal.fach='';cal.fachFilter='Alle';cal.sel='';cal.m='monat';laden().then(()=>{render();menu()});return}
  if(g('#pr')){const n=prompt('Neuer Name:',prof().name);if(n){const l=profile();l.find(p=>p.id===prof().id).name=n;setP(l);render();menu()}return}
  if(g('#pd')){if(confirm(`Profil "${prof().name}" mit allen lokalen Daten löschen?`)){const k=key(),id=prof().id;localStorage.removeItem(k);setP(profile().filter(p=>p.id!==id));localStorage.setItem(AK,profile()[0].id);laden().then(()=>{render();menu()})}return}
  if(x=g('[data-a]')){const l=profile();l.find(p=>p.id===prof().id).art=x.dataset.a;setP(l);render();menu();return}
  if(g('#cl')){cloud();return}if(g('#ics')){ics();return}
  if(g('#rs')){if(confirm('Alle lokalen Daten löschen? Die Excel-Datei in der Cloud bleibt unberührt.')){localStorage.removeItem(KEY);location.reload()}return}
  if(g('#pv')){go(seite-1);return}if(g('#nx')){go(seite+1);return}
  if(x=g('[data-t]')){const id=x.dataset.t,e=id.startsWith('E')?db.erledigung.find(y=>'E'+y.id===id):db.ereignis.find(y=>y.id===id);
    if(e){e.status_eingabe=e.status_eingabe==='erledigt'?'offen':'erledigt';save();render()}return}
  if(x=g('[data-fp]')){cal.fp=x.dataset.fp;render();return}
  if(x=g('[data-fach-open]')){cal.fach=x.dataset.fachOpen;cal.fachFilter='Alle';render();scrollTo(0,0);return}
  if(g('[data-fach-back]')){cal.fach='';cal.fachFilter='Alle';render();scrollTo(0,0);return}
  if(x=g('[data-fach-filter]')){cal.fachFilter=x.dataset.fachFilter;render();return}
  if(x=g('[data-lweek]')){const d=cal.loadDate?C.parse(cal.loadDate):jetzt();d.setDate(d.getDate()+Number(x.dataset.lweek)*7);cal.loadDate=C.iso(d);render();return}
  if(x=g('[data-cm]')){cal.m=x.dataset.cm;cal.sel='';render();return}
  if(g('#kal-neu')){cal.form=true;cal.draft=null;render();return}
  if(g('#kal-cancel')){cal.form=false;cal.draft=null;render();return}
  if(g('#eg')){const n=prompt('Name der Ansicht (z. B. Prüfungsphase):'),a=prompt('Beginn (JJJJ-MM-TT):'),b=prompt('Ende (JJJJ-MM-TT):');
    if(n&&!isNaN(Date.parse(a))&&!isNaN(Date.parse(b))){const l=eig();l.push({n,a,b});localStorage.setItem(EIG+prof().id,JSON.stringify(l));cal.m='e'+(l.length-1);render()}return}
  if(g('#cp')||g('#cn')){const s=g('#cp')?-1:1,d=cal.d,m=cal.m;cal.sel='';
    cal.d=m==='tag'?new Date(d.getFullYear(),d.getMonth(),d.getDate()+s):m==='3tage'?new Date(d.getFullYear(),d.getMonth(),d.getDate()+3*s):m==='woche'?new Date(d.getFullYear(),d.getMonth(),d.getDate()+7*s):m==='monat'?new Date(d.getFullYear(),d.getMonth()+s,1):m==='semester'?new Date(d.getFullYear(),d.getMonth()+6*s,1):new Date(d.getFullYear()+s,0,1);render();return}
  if(x=g('[data-jm]')){cal.d=new Date(cal.d.getFullYear(),Number(x.dataset.jm),1);cal.m='monat';render();return}
  if(x=g('.kt')){x.dataset.d&&(cal.sel=cal.sel===x.dataset.d?'':x.dataset.d);render()}
});
document.addEventListener('change',ev=>{const x=ev.target.closest('[data-status]');if(!x)return;const id=x.dataset.status,e=id.startsWith('E')?db.erledigung.find(y=>'E'+y.id===id):db.ereignis.find(y=>y.id===id);if(e){e.status_eingabe=x.value;save();render()}});
function excelDatum(s){s=String(s).trim();let m;if((m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s))){const d=new Date(m[1],m[2]-1,m[3]);return d.getFullYear()==m[1]&&d.getMonth()==m[2]-1&&d.getDate()==m[3]?s:''}if((m=/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(s))){const d=new Date(m[3],m[2]-1,m[1]);return d.getFullYear()==m[3]&&d.getMonth()==m[2]-1&&d.getDate()==m[1]?`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`:''}return''}
function excelCommit(cell,notify=false){
  const row=cell.closest('tr[data-eid]'),id=row&&row.dataset.eid;if(!id)return;
  const task=id.startsWith('E'),target=task?db.erledigung.find(y=>'E'+y.id===id):db.ereignis.find(y=>y.id===id),col=cell.dataset.excelCol;
  if(!target)return;
  const value=col==='titel'?(cell.querySelector('[data-excel-value]')||cell).textContent.trim():cell.textContent.trim();
  let invalid='';
  if(col==='titel'){if(!value)invalid='Der Titel darf nicht leer sein.';else target.titel=value}
  else if(col==='datum'){
    const parts=task?value.split(/\s*[-–]\s*/):[value],a=excelDatum(parts[0]),b=excelDatum(parts[1]||parts[0]);
    if(!a||!b||b<a)invalid='Datum bitte als TT.MM.JJJJ oder JJJJ-MM-TT eingeben (bei Aufgaben ist auch ein Von–Bis-Zeitraum möglich).';
    else if(task){target.datum=a;target.erledigen_bis=b}else target.datum=a;
  }
  else if(col==='zeit'){
    const m=/^(?:([01]?\d|2[0-3]):([0-5]\d))?(?:\s*[-–]\s*([01]?\d|2[0-3]):([0-5]\d))?$/.exec(value);
    if(!m||(!m[1]&&!m[3])||(m[1]&&m[3]&&m[3]<=m[1]))invalid='Zeit bitte als HH:MM oder HH:MM-HH:MM eingeben (Ende nach Beginn).';
    else{target.von=m[1]?`${m[1].padStart(2,'0')}:${m[2]}`:'';target.bis=m[3]?`${m[3].padStart(2,'0')}:${m[4]}`:''}
  }
  else if(col==='fach'){
    const f=value?db.fach.find(x=>x.id.toLowerCase()===value.toLowerCase()||x.name.toLowerCase()===value.toLowerCase()||(x.kurzname&&x.kurzname.toLowerCase()===value.toLowerCase())):null;
    if(value&&!f)invalid='Fach bitte mit dem vorhandenen Namen, Kurznamen oder der ID eingeben.';else target.fach_id=f?f.id:null;
  }
  else if(col==='art'&&!task){const v=[...new Set([...arten(),target.art])].find(x=>x.toLowerCase()===value.toLowerCase());if(!v)invalid='Art bitte aus den vorhandenen Terminarten wählen.';else target.art=v}
  if(invalid){render();if(notify)alert(invalid);return}
  save();
}
document.addEventListener('focusout',ev=>{const cell=ev.target.closest('td[data-excel-col]');if(!cell||(!document.body.classList.contains('excel-mode')&&localStorage.getItem('sp2-excel-mode-'+prof().id)!=='1'))return;excelCommit(cell,true)});
document.addEventListener('keydown',ev=>{
  if(ev.key!=='Enter'||ev.shiftKey||ev.altKey||ev.ctrlKey||ev.metaKey)return;
  const cell=ev.target.closest('td[data-excel-col]');if(!cell||(!document.body.classList.contains('excel-mode')&&localStorage.getItem('sp2-excel-mode-'+prof().id)!=='1'))return;
  ev.preventDefault();excelCommit(cell,true);cell.blur();
});
document.addEventListener('change',ev=>{
  if(ev.target.id!=='kal-von'&&ev.target.id!=='kal-bis')return;const z=zeitfenster(),v=Number(ev.target.value);
  if(ev.target.id==='kal-von'){z.von=v;if(z.bis<=z.von)z.bis=Math.min(24,z.von+1)}
  else{z.bis=v;if(z.bis<=z.von)z.von=Math.max(0,z.bis-1)}
  localStorage.setItem(KALZEIT(),JSON.stringify(z));render();
});
document.addEventListener('click',ev=>{
  if(ev.target.closest('#mb,#art'))requestAnimationFrame(()=>{const b=$('#mx');if(b&&!$('#ov').hidden)b.focus()});
  if(ev.target.closest('#mx'))requestAnimationFrame(()=>$('#mb').focus());
});
document.addEventListener('change',async ev=>{if(ev.target.id!=='xf'||!ev.target.files[0])return;try{await importiere(ev.target.files[0])}catch(e){$('#cm').textContent='Datei nicht lesbar: '+e.message}});
document.addEventListener('submit',ev=>{
  ev.preventDefault();const d=Object.fromEntries(new FormData(ev.target));
  if(ev.target.id==='nf'){db.ereignis.push({id:'T'+Date.now(),datum:d.datum,von:d.von,bis:d.bis,fach_id:d.fach_id||null,titel:d.titel,art:d.art,status_eingabe:'offen',verschoben_auf:'',quelle:'App',notiz:'',serie_id:'',ext_uid:''});if(cal.form){cal.form=false;cal.draft=null;cal.sel=d.datum;cal.d=new Date(d.datum+'T12:00:00')}}
  else if(ev.target.id==='ef'){if(d.erledigen_bis&&d.erledigen_bis<d.datum){alert('Das Bis-Datum muss am oder nach dem Von-Datum liegen.');return}db.erledigung.push({id:'G'+Date.now(),datum:d.datum,erledigen_bis:d.erledigen_bis||d.datum,von:'',bis:'',fach_id:d.fach_id||null,kategorie:d.kategorie,bereich:d.bereich,titel:d.titel,status_eingabe:'offen'})}
  else if(ev.target.id==='ff')db.fach.push({id:'F'+Date.now(),name:d.name,kurzname:d.name.slice(0,8),farbe:'#217346',ects:Number(d.ects)||0,reihenfolge:db.fach.length+1,semester_id:d.semester_id});
  else if(ev.target.id==='sf')db.semester.push({id:'S'+Date.now(),name:d.name,art:'Semester',beginn:d.beginn,ende:d.ende});
  else if(ev.target.id==='nof'){const v=Number(d.versuch)||1,nt=String(d.note||'').trim();db.note=(db.note||[]).filter(x=>!(x.fach_id===d.fach_id&&Number(x.versuch)===v));if(nt)db.note.push({fach_id:d.fach_id,versuch:v,note:nt})}
  else if(ev.target.id==='pf'){const l=profile(),id='p'+Date.now();l.push({id,name:d.name,art:d.art});setP(l);localStorage.setItem(AK,id);cal.fp='';cal.sel='';laden().then(()=>{render();menu()});return}
  else return;save();render();
});
async function laden(){
  db=JSON.parse(localStorage.getItem(key())||'null');
  if(!db){const b=await(await fetch('../data/beispiel.json')).json();db=prof().id==='p0'?b:{...b,meta:{},fach:[],semester:[],ereignis:[],erledigung:[],note:[]};save()}
  db.erledigung=db.erledigung||[];db.note=db.note||[];db.semester=db.semester||[];db.ereignis=db.ereignis||[];db.fach=db.fach||[];
  db.einstellung=Object.assign({vorlauf_in_arbeit_tage:7,wochen_bis_fach_erledigt:4},db.einstellung||{});
}
window.SP={SEITEN,P,go,render,esc,prof,openCalendarDraft(datum,von,bis){cal.sel=datum;cal.d=new Date(datum+'T12:00:00');cal.draft={datum,von,bis};cal.form=true;render();requestAnimationFrame(()=>{const x=$('#nf input[name=titel]');if(x)x.focus()})},get seite(){return seite},set seite(v){seite=v}};
window.SP.ready=ready;
window.SP.reloadFromStorage=async()=>{await ready;await laden();render()};
(async()=>{try{await laden();render();if(!art())menu('Willkommen! Wähle zuerst deine Einrichtung.')}finally{readyResolve()}})();
