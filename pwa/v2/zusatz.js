// Zusatz zur App: Kalender importieren (.ics-Datei oder Abo-Adresse).
// Rueckgaengig machen: die Zeile mit zusatz.js in index.html entfernen.
import*as C from '../core.js';
const $=s=>document.querySelector(s);
const AU='sp2-abo-url';
const profile=()=>JSON.parse(localStorage.getItem('sp2-profile')||'[]');
const aktiv=()=>profile().find(p=>p.id===localStorage.getItem('sp2-aktiv'))||profile()[0]||{id:'p0'};
const KEY=()=>aktiv().id==='p0'?'planer-db':'sp2-db-'+aktiv().id;

// Felder ins Menue einfuegen, sobald das Menue geoeffnet wird
new MutationObserver(()=>{
  const b=$('#ics');
  if(b&&!$('#if'))b.insertAdjacentHTML('afterend','<p>Kalender importieren (.ics-Datei):</p><input id="if" type="file" accept=".ics,text/calendar,text/plain"><p>Oder Kalender-Abo (Adresse):</p><input id="au" type="url" placeholder="https://... oder webcal://..." value="'+(localStorage.getItem(AU)||'').split('"').join('&quot;')+'"> <button id="ab">Abo abgleichen</button>');
  if(b&&!$('#imp'))$('#ov').insertAdjacentHTML('beforeend','<p><a id="imp" href="impressum.html" style="display:inline-block;min-height:44px;line-height:44px">Impressum</a></p>');
}).observe($('#ov'),{childList:true});

// Gemeinsam abgleichen: nur neue Termine hinzufuegen, bestehende Eintraege nie still ueberschreiben.
async function abgleich(text,quelle){
  const m=$('#cm');
  const db=JSON.parse(localStorage.getItem(KEY())||'null');
  if(!db)throw new Error('keine Daten geladen');
  const r=C.icsAbgleich(db,C.parseICS(text).filter(x=>x.datum),quelle||'ICS-Import');
  m.textContent=`${r.neu.length} neu, ${r.aenderung.length} geändert (nicht übernommen), ${r.gleich} unverändert, ${r.doppelt} Duplikate in Importdatei übersprungen.`;
  if(!r.neu.length)return;
  if(!confirm(r.neu.length+' neue Termine hinzufügen? Bereits vorhandene und geänderte Termine bleiben unverändert.'))return;
  r.neu.forEach((x,i)=>db.ereignis.push({...x,id:'T'+Date.now()+'-'+i,serie_id:''}));
  localStorage.setItem(KEY(),JSON.stringify(db));
  m.textContent=r.neu.length+' Termine hinzugefügt. Seite wird neu geladen ...';
  setTimeout(()=>location.reload(),800);
}

// Import aus Datei
 document.addEventListener('change',async ev=>{
  if(ev.target.id!=='if'||!ev.target.files[0])return;
  const file=ev.target.files[0],label='ICS-Datei: '+file.name.slice(0,80);
  try{await abgleich(await file.text(),label)}
  catch(e){$('#cm').textContent='Datei nicht lesbar: '+e.message}
});

// Import aus Abo-Adresse
 document.addEventListener('click',async ev=>{
  if(!ev.target.closest('#ab'))return;
  const m=$('#cm'),roh=$('#au').value.trim(),u=roh.replace(/^webcal:/i,'https:');
  if(!u.startsWith('https://')){m.textContent='Bitte eine Adresse mit https:// oder webcal:// eingeben.';return}
  localStorage.setItem(AU,roh);m.textContent='Lade ...';
  try{
    const r=await fetch(u,{cache:'no-store'});
    if(!r.ok)throw new Error('HTTP '+r.status);
    await abgleich(await r.text(),'Kalender-Abo');
  }catch(e){m.textContent='Abruf nicht möglich: '+e.message+' (oft blockiert der Kalender-Server den Zugriff aus Web-Apps)'}
});
