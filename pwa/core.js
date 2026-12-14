export const pad=n=>String(n).padStart(2,'0');
export const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
export const parse=(d,t)=>{const[y,m,da]=d.split('-').map(Number);const[h,mi]=(t||'00:00').split(':').map(Number);return new Date(y,m-1,da,h,mi)};
export const beginn=e=>parse(e.verschoben_auf&&e.status_eingabe==='verschoben'?e.datum:e.datum,e.von||'00:00');
export const ende=e=>e.frist?parse(e.frist,'23:59'):e.bis?parse(e.datum,e.bis):parse(e.datum,'23:59');
export function events(db){
  const abgeleitet=(db.erledigung||[]).map(x=>({id:'E'+x.id,datum:x.datum||x.erledigen_bis,von:x.von||'',bis:x.bis||'',fach_id:x.fach_id,titel:x.titel,art:'Planung',status_eingabe:x.status_eingabe||'offen',verschoben_auf:'',quelle:'Erledigung',notiz:'',frist:x.erledigen_bis||''}));
  return [...db.ereignis,...abgeleitet].sort((a,b)=>beginn(a)-beginn(b));
}
export function anzeigeStatus(e,jetzt,s){
  if(e.status_eingabe!=='offen')return e.status_eingabe;
  if(ende(e)<jetzt)return 'überfällig';
  const grenze=new Date(jetzt.getTime()+s.vorlauf_in_arbeit_tage*864e5);
  return beginn(e)<=grenze?'in Arbeit':'offen';
}
export function zeitraum(art,jetzt){
  const y=jetzt.getFullYear(),m=jetzt.getMonth();let a,b;
  if(art==='woche'){const wd=(jetzt.getDay()+6)%7;a=new Date(y,m,jetzt.getDate()-wd);b=new Date(y,m,jetzt.getDate()-wd+6,23,59)}
  else if(art==='monat'){a=new Date(y,m,1);b=new Date(y,m+1,0,23,59)}
  else if(art==='jahr'){a=new Date(y,0,1);b=new Date(y,11,31,23,59)}
  return{a,b};
}
export function semesterZeitraum(db,jetzt){
  const s=db.semester.find(x=>x.art==='Semester'&&parse(x.beginn)<=jetzt&&jetzt<=parse(x.ende,'23:59'));
  return s?{a:parse(s.beginn),b:parse(s.ende,'23:59')}:null;
}
export function tageBis(b,jetzt){const t=x=>Date.UTC(x.getFullYear(),x.getMonth(),x.getDate());return Math.round((t(b)-t(jetzt))/864e5)}
export function zaehler(evs,jetzt,s){
  const z={art:{},status:{}};
  for(const e of evs){z.art[e.art]=(z.art[e.art]||0)+1;const st=anzeigeStatus(e,jetzt,s);z.status[st]=(z.status[st]||0)+1}
  return z;
}
const startFuerNaechster=e=>e.von?beginn(e):parse(e.datum,'23:59');
export const naechster=(evs,jetzt,art)=>evs.filter(e=>e.status_eingabe==='offen'&&startFuerNaechster(e)>jetzt&&(!art||e.art===art)).sort((a,b)=>startFuerNaechster(a)-startFuerNaechster(b))[0]||null;
export function kennzahlen(evs,jetzt,s){
  const z=zaehler(evs,jetzt,s);const abg=z.status['abgesagt']||0,ver=z.status['verschoben']||0;
  const gesamt=evs.length,erl=z.status['erledigt']||0;
  return{gesamt,erledigt:erl,fortschritt:gesamt?erl/gesamt:0,status:z.status,art:z.art};
}
export function wochenstunden(evs){
  const w={};
  for(const e of evs){if(!e.von||!e.bis||['abgesagt','verschoben'].includes(e.status_eingabe))continue;
    const h=(ende(e)-beginn(e))/36e5;const d=parse(e.datum);const wd=(d.getDay()+6)%7;
    const k=iso(new Date(d.getFullYear(),d.getMonth(),d.getDate()-wd));w[k]=(w[k]||0)+h}
  return w;
}
export function fortschritt(db,evs,jetzt,s){
  return db.fach.slice().sort((a,b)=>a.reihenfolge-b.reihenfolge).map(f=>{
    const mine=evs.filter(e=>e.fach_id===f.id);
    const alle=mine.length>0&&mine.every(e=>['erledigt','abgesagt'].includes(e.status_eingabe));
    const letzte=mine.reduce((m,e)=>Math.max(m,ende(e).getTime()),0);
    const n=db.note.filter(x=>x.fach_id===f.id).sort((a,b)=>b.versuch-a.versuch)[0];
    const bestanden=n&&n.note!==''&&n.note!=='5';
    const auto=bestanden||(alle&&jetzt.getTime()>letzte+s.wochen_bis_fach_erledigt*7*864e5);
    const man=(db.fachstatus&&db.fachstatus[f.id])||'';
    const erledigt=man==='erledigt'?true:man?false:auto;
    return{fach:f,erledigt,note:n?n.note:'',offen:mine.filter(e=>e.status_eingabe==='offen').length,manuell:man};
  });
}
export const ectsCountdown=fs=>fs.filter(x=>!x.erledigt).reduce((s,x)=>s+x.fach.ects,0);
export function pruefblatt(db,evs){
  const f=[],seen={};
  for(const e of evs){
    const k=[e.datum,e.von,e.fach_id,e.titel].join('|');
    if(seen[k])f.push({id:e.id,fehler:'doppelter Termin'});seen[k]=1;
    if(!e.titel)f.push({id:e.id,fehler:'Titel fehlt'});
    if(!e.art)f.push({id:e.id,fehler:'Art fehlt'});
    if(e.von&&e.bis&&e.bis<e.von)f.push({id:e.id,fehler:'Ende vor Beginn'});
    if(!db.semester.some(s=>e.datum>=s.beginn&&e.datum<=s.ende))f.push({id:e.id,fehler:'außerhalb der Semester'});
  }
  for(const x of db.fach)if(!x.kurzname)f.push({id:x.id,fehler:'Kurzname fehlt'});
  return f;
}
export function serie(basis,bisDatum,wochentag){
  const out=[];let d=parse(basis.datum);
  while(d.getDay()!==wochentag)d=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1);
  let i=0;
  while(iso(d)<=bisDatum){out.push({...basis,id:basis.id+'-'+(++i),datum:iso(d)});d=new Date(d.getFullYear(),d.getMonth(),d.getDate()+7)}
  return out;
}
export function parseICS(text){
  const t=text.replace(/\r?\n[ \t]/g,'');const out=[];
  for(const blk of t.split('BEGIN:VEVENT').slice(1)){
    const g=k=>{const m=blk.match(new RegExp('^'+k+'[^:\\n]*:(.*)$','m'));return m?m[1].trim().replace(/\\,/g,',').replace(/\\n/g,'\n'):''};
    const dt=v=>{const m=v.match(/(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/);return m?{d:`${m[1]}-${m[2]}-${m[3]}`,t:m[4]?`${m[4]}:${m[5]}`:''}:{d:'',t:''}};
    const a=dt(g('DTSTART')),b=dt(g('DTEND'));
    out.push({ext_uid:g('UID'),datum:a.d,von:a.t,bis:b.t,titel:g('SUMMARY'),notiz:[g('LOCATION'),g('DESCRIPTION')].filter(Boolean).join(' | ')});
  }
  return out;
}
export function icsAbgleich(db,neu){
  const res={neu:[],aenderung:[],gleich:0};
  for(const n of neu){
    const ex=db.ereignis.find(e=>(n.ext_uid&&e.ext_uid===n.ext_uid)||(e.datum===n.datum&&e.von===n.von&&e.titel===n.titel));
    if(!ex){res.neu.push({...n,quelle:'CIS-Import',art:'Vor Ort',status_eingabe:'offen',verschoben_auf:'',fach_id:null});continue}
    const diff=['datum','von','bis','titel'].filter(k=>ex[k]!==n[k]).map(k=>({feld:k,alt:ex[k],neu:n[k]}));
    diff.length?res.aenderung.push({id:ex.id,diff}):res.gleich++;
  }
  return res;
}
