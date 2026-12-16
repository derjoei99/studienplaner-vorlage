
const norm=s=>String(s??'').toLowerCase().replace(/[^a-z0-9äöüß]/g,'');
const A={
  datum:['datum','tag'],von:['von','beginn','start','uhrzeitvon'],bis:['bis','ende','uhrzeitbis'],
  titel:['termin','titel','bezeichnung'],art:['art','terminart'],status:['status','statuseingabe','statusaktuell'],
  override:['override','statusoverride'],verschoben_auf:['verschobenauf'],notiz:['notiz','anmerkung','bemerkung'],
  name:['vollername','name','fach','lehrveranstaltung','lv'],kurzname:['kurzform','kurzname','kurz'],
  ects:['ects','punkte'],typ:['lvtyp','typ'],semester:['sem','semester'],modul:['modul'],modus:['prüfungsmodus','pruefungsmodus'],
  note:['note'],versuch:['versuch'],erledigen_bis:['erledigenbis'],bereich:['bereich'],kategorie:['kategorie'],
  fuer:['aufgabefür','aufgabefuer'],aus:['austerminliste'],genau:['genaueaufgabe']
};
const col=(hdr,key)=>hdr.findIndex(h=>A[key].includes(norm(h)));
function findHeader(rows,need){
  for(let i=0;i<Math.min(rows.length,150);i++){
    const h=(rows[i]||[]).map(x=>x??'');
    if(need.every(k=>col(h,k)>=0))return{i,h};
  }
  return null;
}
export function toIso(v){
  if(v==null||v==='')return '';
  if(typeof v==='number'){const d=new Date(Math.round((v-25569)*864e5));return `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`}
  if(v instanceof Date)return `${v.getFullYear()}-${String(v.getMonth()+1).padStart(2,'0')}-${String(v.getDate()).padStart(2,'0')}`;
  const s=String(v).trim();let m=s.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);
  if(m)return `${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;
  m=s.match(/(\d{4})-(\d{2})-(\d{2})/);return m?m[0]:'';
}
export function toTime(v){
  if(v==null||v==='')return '';
  if(typeof v==='number'){const t=Math.round((v%1)*1440);return `${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`}
  const m=String(v).match(/(\d{1,2})[:.](\d{2})/);return m?`${m[1].padStart(2,'0')}:${m[2]}`:'';
}
const mapStatus=s=>{const t=String(s??'').trim().toLocaleLowerCase('de-AT');return t==='besucht'?'erledigt':({'offen':'offen','in arbeit':'in Arbeit','abgegeben':'abgegeben','erledigt':'erledigt','abgesagt':'abgesagt','verschoben':'verschoben','überfällig':'überfällig','ueberfaellig':'überfällig'}[t]||'offen')};
const FARBEN=['#2F5597','#7030A0','#BF8F00','#2E75B6','#833C0B','#375623','#7B7B7B','#C55A11'];
const cell=(r,h,k)=>{const i=col(h,k);return i>=0?r[i]:''};
const statusValue=(r,h)=>{const override=String(cell(r,h,'override')??'').trim();return mapStatus(override||cell(r,h,'status'))};
export function mapWorkbook(sheets,listen){
  const out={semester:[],fach:[],ereignis:[],erledigung:[],note:[],einstellung:{},hinweise:[]};
  const kurz=new Map();
  for(const[sn,rows]of Object.entries(sheets)){
    const h=findHeader(rows,['name','kurzname']);if(!h)continue;
    for(const r of rows.slice(h.i+1)){const n=String(cell(r,h.h,'name')).trim();if(n)kurz.set(n,String(cell(r,h.h,'kurzname')).trim())}
    out.hinweise.push(`Namen-Tabelle in Blatt ${sn}: ${kurz.size}`);
  }
  for(const[sn,rows]of Object.entries(sheets)){
    const h=findHeader(rows,['semester','von','bis']);
    if(!h||findHeader(rows,['ects']))continue;
    for(const r of rows.slice(h.i+1)){
      const n=String(cell(r,h.h,'semester')).trim(),a=toIso(cell(r,h.h,'von')),b=toIso(cell(r,h.h,'bis'));
      if(n&&a&&b)out.semester.push({id:'S'+(out.semester.length+1),name:n,beginn:a,ende:b,art:'Semester'});
    }
    if(out.semester.length){out.hinweise.push(`Semester in Blatt ${sn}: ${out.semester.length}`);break}
    }
  for(const rows of Object.values(sheets)){
    for(const r of rows){
      const l=norm(r[0]);
      if(l.includes('inarbeitab')&&l.includes('tagen'))out.einstellung.vorlauf_in_arbeit_tage=Number(r[1]);
      if(l.startsWith('facherledigt')&&l.includes('wochen'))out.einstellung.wochen_bis_fach_erledigt=Number(r[1]);
    }
  }
  const semId=n=>{const s=out.semester.find(x=>x.name.startsWith(String(n)+'.'));return s?s.id:''};
  const fachByName=new Map();
  const addFach=(n,x={})=>{
    if(!n||fachByName.has(n))return;
    const i=out.fach.length+1;
    const f={id:'X'+i,name:n,kurzname:kurz.get(n)||'',semester_id:x.sem?semId(x.sem):'',modul:x.modul||'',ects:x.ects??0,typ:x.typ||'',pruefungsmodus:x.modus||'',farbe:FARBEN[(i-1)%FARBEN.length],reihenfolge:i};
    fachByName.set(n,f);out.fach.push(f);
    if(x.note!==''&&x.note!=null)out.note.push({id:'N'+i,fach_id:f.id,note:String(x.note),versuch:Number(x.versuch)||1});
  };
  for(const[sn,rows]of Object.entries(sheets)){
    const h=findHeader(rows,['name','ects']);if(!h)continue;
    for(const r of rows.slice(h.i+1)){
      const n=String(cell(r,h.h,'name')).trim();const e=Number(String(cell(r,h.h,'ects')).replace(',','.'));
      if(n&&typeof cell(r,h.h,'semester')==='number'&&cell(r,h.h,'ects')!==''&&!Number.isNaN(e))addFach(n,{ects:e,typ:cell(r,h.h,'typ'),modul:cell(r,h.h,'modul'),sem:cell(r,h.h,'semester'),modus:cell(r,h.h,'modus'),note:cell(r,h.h,'note'),versuch:cell(r,h.h,'versuch')});
    }
    out.hinweise.push(`Fächer mit ECTS in Blatt ${sn}`);
  }
  for(const n of kurz.keys())addFach(n);
  const byLen=[...out.fach].sort((a,b)=>b.name.length-a.name.length);
  const fachId=t=>{const s=String(t).trim();const f=byLen.find(f=>s===f.name||s.startsWith(f.name))||byLen.find(f=>f.kurzname&&(s===f.kurzname||s.startsWith(f.kurzname)));return f?f.id:null};
  const derived=new Set();
  for(const[sn,rows]of Object.entries(sheets)){
    const h=findHeader(rows,['datum','erledigen_bis','bereich']);if(!h)continue;
    let n=0;
    for(const r of rows.slice(h.i+1)){
      const datum=toIso(cell(r,h.h,'datum'));if(!datum)continue;
      const von=toTime(cell(r,h.h,'von')),bis=toTime(cell(r,h.h,'bis')),bereich=String(cell(r,h.h,'bereich')).trim();
      derived.add([datum,von,bis,bereich].join('|'));
      const aus=String(cell(r,h.h,'aus')).trim(),genau=String(cell(r,h.h,'genau')).trim();
      out.erledigung.push({id:'X'+(++n),titel:[aus,genau].filter(Boolean).join(' – '),datum,erledigen_bis:toIso(cell(r,h.h,'erledigen_bis')),bereich,kategorie:String(cell(r,h.h,'kategorie')).trim(),
        fach_id:fachId(cell(r,h.h,'fuer')||aus),von,bis,status_eingabe:statusValue(r,h.h)});
    }
    out.hinweise.push(`Erledigungen in Blatt ${sn}: ${n}`);
  }
  let skip=0;
  const hatTL=Object.keys(sheets).some(n=>/^terminliste$/i.test(n.trim()));
  const abgeleitet=/archiv|heute|zeitraum|tagesplan|frist|sicherung|ganzjahr|wochenaufwand|proposal|arbeitsplan/i;
  const gesehen=new Set();
  for(const[sn,rows]of Object.entries(sheets)){
    const h=findHeader(rows,['datum','titel']);if(!h)continue;
    if(abgeleitet.test(sn)){out.hinweise.push(`Blatt ${sn} nicht importiert`);continue}
    if(hatTL&&!/^terminliste$/i.test(sn.trim()))continue;
    const hasOv=col(h.h,'override')>=0;let n=0;
    for(const r of rows.slice(h.i+1)){
      const datum=toIso(cell(r,h.h,'datum'));if(!datum)continue;
      const titel=String(cell(r,h.h,'titel')).trim();if(!titel)continue;
      const von=toTime(cell(r,h.h,'von')),bis=toTime(cell(r,h.h,'bis')),art=String(cell(r,h.h,'art')).trim();
      if(derived.has([datum,von,bis,art].join('|'))){skip++;continue}
      const k=[datum,von,titel].join('|');if(gesehen.has(k))continue;gesehen.add(k);
      if(art&&listen&&!listen.art.includes(art))out.hinweise.push(`Unbekannte Art \"${art}\" am ${datum}`);
      out.ereignis.push({id:'X'+datum+'-'+(++n),datum,von,bis,fach_id:fachId(titel),titel,art,
        status_eingabe:statusValue(r,h.h),verschoben_auf:toIso(cell(r,h.h,'verschoben_auf')),quelle:'Excel-Import',notiz:'',serie_id:'',ext_uid:''});
    }
    out.hinweise.push(`Termine in Blatt ${sn}: ${n}`);
  }
  if(skip)out.hinweise.push(`${skip} aus Erledigungen abgeleitete Zeilen in der Terminliste übersprungen`);
  return out;
}
export function mergeImport(db,imp){
  const res={neu:{fach:[],ereignis:[],erledigung:[],note:[],semester:[]},vorhanden:0,konflikte:[]};
  const sid={};
  for(const s of imp.semester||[]){
    const ex=(db.semester||[]).find(x=>x.name===s.name)||res.neu.semester.find(x=>x.name===s.name);
    if(ex){sid[s.id]=ex.id;res.vorhanden++}else{const ns={...s,id:'S'+Date.now()+s.id};sid[s.id]=ns.id;res.neu.semester.push(ns)}
  }
  const idMap={};
  for(const f of imp.fach){
    const ex=db.fach.find(x=>x.name===f.name);
    if(ex){idMap[f.id]=ex.id;res.vorhanden++;
      if(f.kurzname&&ex.kurzname&&f.kurzname!==ex.kurzname)res.konflikte.push(`Kurzname ${ex.name}: ${ex.kurzname} / ${f.kurzname}`)}
    else{const nf={...f,id:'F'+Date.now()+f.id,semester_id:sid[f.semester_id]||f.semester_id};idMap[f.id]=nf.id;res.neu.fach.push(nf)}
  }
  const key=e=>[e.datum||'',e.von||'',String(e.titel||'').trim().replace(/\s+/g,' ').toLocaleLowerCase()].join('|');
  const have=new Set((db.ereignis||[]).map(key));
  for(const e of imp.ereignis||[]){
    if(have.has(key(e))){res.vorhanden++;continue}
    res.neu.ereignis.push({...e,id:'XI'+Date.now()+e.id,fach_id:e.fach_id?idMap[e.fach_id]:null});
    have.add(key(e));
  }
  const taskKey=e=>[e.datum||e.erledigen_bis||'',e.erledigen_bis||e.datum||'',e.von||'',e.bis||'',String(e.titel||'').trim().replace(/\s+/g,' ').toLocaleLowerCase('de-AT'),String(e.bereich||'').trim().toLocaleLowerCase('de-AT'),String(e.kategorie||'').trim().toLocaleLowerCase('de-AT')].join('|');
  const haveE=new Set((db.erledigung||[]).map(taskKey));
  for(const e of imp.erledigung||[]){
    const k=taskKey(e);if(haveE.has(k)){res.vorhanden++;continue}
    res.neu.erledigung.push({...e,id:'XE'+Date.now()+e.id,fach_id:e.fach_id?idMap[e.fach_id]:null});
    haveE.add(k);
  }
  const notesSeen=new Set((db.note||[]).map(x=>`${x.fach_id}|${x.versuch}`));
  for(const n of imp.note||[]){
    const fid=idMap[n.fach_id];
    const k=`${fid}|${n.versuch}`;if(fid&&!notesSeen.has(k)){res.neu.note.push({...n,id:'XN'+Date.now()+n.id,fach_id:fid});notesSeen.add(k)}else if(fid)res.vorhanden++;
  }
  return res;
}
export function applyMerge(db,res){
  db.semester.push(...res.neu.semester);db.fach.push(...res.neu.fach);db.ereignis.push(...res.neu.ereignis);
  db.erledigung=(db.erledigung||[]).concat(res.neu.erledigung);db.note=(db.note||[]).concat(res.neu.note);
}
export function ersetzeBeispiel(db,imp){
  if(imp.semester.length)db.semester=imp.semester;
  db.fach=imp.fach;db.ereignis=imp.ereignis;db.erledigung=imp.erledigung;db.note=imp.note;
  Object.assign(db.einstellung,imp.einstellung);db.meta={beispiel:false};
}
export async function readXlsx(file){
  const XLSX=await import('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/xlsx.mjs');
  const wb=XLSX.read(await file.arrayBuffer(),{type:'array'});
  const sheets={};
  for(const n of wb.SheetNames)sheets[n]=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:''});
  return sheets;
}
