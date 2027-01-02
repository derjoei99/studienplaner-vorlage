export const pad=n=>String(n).padStart(2,'0');
export const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
export const parse=(d,t)=>{const[y,m,da]=d.split('-').map(Number);const[h,mi]=(t||'00:00').split(':').map(Number);return new Date(y,m-1,da,h,mi)};
export const beginn=e=>parse(e.verschoben_auf&&e.status_eingabe==='verschoben'?e.datum:e.datum,e.von||'00:00');
export const ende=e=>e.frist?parse(e.frist,'23:59'):e.bis?parse(e.bis_datum||e.datum,e.bis):parse(e.datum,'23:59');
export function events(db){
  const abgeleitet=(db.erledigung||[]).map(x=>({...x,id:'E'+x.id,datum:x.datum||x.erledigen_bis,von:x.von||'',bis:x.bis||'',fach_id:x.fach_id,titel:x.titel,art:'Planung',status_eingabe:x.status_eingabe||'offen',verschoben_auf:'',quelle:x.quelle||'Erledigung',notiz:x.notiz||'',frist:x.erledigen_bis||''}));
  // Aufgaben am selben Tag: erst nach Fach, innerhalb des Fachs alphabetisch nach Titel.
  const fn={};(db.fach||[]).forEach(f=>fn[f.id]=String(f.kurzname||f.name||''));
  const aufg=x=>x.art==='Planung';
  return [...db.ereignis,...abgeleitet].sort((a,b)=>{
    if(aufg(a)&&aufg(b)){const d=String(a.datum||'').localeCompare(String(b.datum||''));if(d)return d;
      const fa=fn[a.fach_id]||'\uffff',fb=fn[b.fach_id]||'\uffff',f=fa.localeCompare(fb,'de');if(f)return f;
      return String(a.titel||'').localeCompare(String(b.titel||''),'de',{sensitivity:'base'})}
    return beginn(a)-beginn(b)});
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
export function lernlast(evs,von,bis){
  const tage=[];for(let d=parse(von);iso(d)<=bis;d=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1))tage.push({datum:iso(d),geplant:0,erledigt:0});
  const day=new Map(tage.map(x=>[x.datum,x])),fach=new Map();
  for(const e of evs){
    if(e.art==='Planung'||!e.fach_id||!e.datum||e.datum<von||e.datum>bis||!e.von||!e.bis||['abgesagt','verschoben'].includes(e.status_eingabe))continue;
    const a=parse(e.datum,e.von),b=parse(e.bis_datum||e.datum,e.bis),h=(b-a)/36e5;if(!(h>0)||!day.has(e.datum))continue;
    const done=['erledigt','abgegeben'].includes(e.status_eingabe),f=fach.get(e.fach_id)||{fach_id:e.fach_id,geplant:0,erledigt:0};
    f.geplant+=h;if(done)f.erledigt+=h;fach.set(e.fach_id,f);
    day.get(e.datum).geplant+=h;if(done)day.get(e.datum).erledigt+=h;
  }
  const round=x=>Math.round(x*100)/100,faecher=[...fach.values()].map(x=>({...x,geplant:round(x.geplant),erledigt:round(x.erledigt)}));
  tage.forEach(x=>{x.geplant=round(x.geplant);x.erledigt=round(x.erledigt)});
  return{tage,faecher,geplant:round(faecher.reduce((a,x)=>a+x.geplant,0)),erledigt:round(faecher.reduce((a,x)=>a+x.erledigt,0))};
}
export function fachStatusVerteilung(evs,jetzt,s){
  const status={erledigt:0,abgegeben:0,'in Arbeit':0,offen:0,verschoben:0,abgesagt:0,'überfällig':0,Sonstige:0};
  for(const e of evs){
    const raw=String(anzeigeStatus(e,jetzt,s)||'offen').trim().toLocaleLowerCase('de-AT');
    const norm=raw==='besucht'?'erledigt':raw==='anstehend'?'in arbeit':raw;
    const key=Object.keys(status).find(k=>k.toLocaleLowerCase('de-AT')===norm)||'Sonstige';
    status[key]++;
  }
  return{gesamt:evs.length,status};
}
export function fortschritt(db,evs,jetzt,s){
  return db.fach.slice().sort((a,b)=>a.reihenfolge-b.reihenfolge).map(f=>{
    const mine=evs.filter(e=>e.fach_id===f.id&&!e.gehoert_zu);
    // Geloeschte erledigte Eintraege sollen nicht zaehlen: Ein Fach ohne offene Eintraege gilt nach Semesterende als erledigt,
    // auch wenn gar keine Eintraege mehr da sind. Ohne Semesterende braucht es weiterhin mindestens einen Eintrag.
    const sem=(db.semester||[]).find(x=>x.id===f.semester_id),semEnde=sem&&sem.ende?parse(sem.ende,'23:59').getTime():0;
    const alle=(mine.length>0||semEnde>0)&&mine.every(e=>['erledigt','abgesagt'].includes(e.status_eingabe));
    const letzte=Math.max(semEnde,mine.reduce((m,e)=>Math.max(m,ende(e).getTime()),0));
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
    if(e.von&&e.bis&&e.bis<e.von&&!e.bis_datum)f.push({id:e.id,fehler:'Ende vor Beginn'});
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
const pad2=n=>String(n).padStart(2,'0');
const asLocalDate=d=>`${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;
const asLocalTime=d=>`${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
function partsAt(ms,tz){
  const f=new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  const o={};for(const p of f.formatToParts(new Date(ms)))if(p.type!=='literal')o[p.type]=Number(p.value);
  return o;
}
function pseudo(p){return Date.UTC(p.year,p.month-1,p.day,p.hour||0,p.minute||0,p.second||0)}
function localDateTime(p,tz){
  const target=pseudo(p),offsets=new Set();
  for(const dh of [-36,-24,-12,0,12,24,36]){
    const q=partsAt(target+dh*36e5,tz);offsets.add(pseudo(q)-(target+dh*36e5));
  }
  const exact=[];let next=null;
  for(const off of offsets){const ms=target-off,q=partsAt(ms,tz),wall=pseudo(q);
    if(wall===target)exact.push(ms);
    else if(wall>=target&&(!next||wall<next.wall||(wall===next.wall&&ms<next.ms)))next={ms,wall};
  }
  // Bei der doppelt vorkommenden DST-Herbststunde wird der frühere Zeitpunkt gewählt.
  if(exact.length)return new Date(Math.min(...exact));
  // Nicht existente Frühlingszeit: auf die nächstmögliche spätere Ortszeit verschieben.
  if(next)return new Date(next.ms);
  throw new Error('Zeitzone oder Kalenderzeit nicht unterstützt: '+tz);
}
function dateTime(v,tz){
  const m=String(v||'').match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z|[+-]\d{4})?$/i);
  if(!m)return null;
  const p={year:+m[1],month:+m[2],day:+m[3],hour:+m[4],minute:+m[5],second:+(m[6]||0)},zone=m[7]||'';
  if(zone==='Z'||zone==='z')return new Date(Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second));
  if(/^[+-]\d{4}$/.test(zone)){const sign=zone[0]==='+'?1:-1,mins=sign*(Number(zone.slice(1,3))*60+Number(zone.slice(3,5)));return new Date(Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second)-mins*6e4)}
  if(tz)return localDateTime(p,tz);
  return new Date(p.year,p.month-1,p.day,p.hour,p.minute,p.second);
}
function unescapeText(s){return String(s||'').replace(/\\[nN]/g,'\n').replace(/\\,/g,',').replace(/\\;/g,';').replace(/\\\\/g,'\\')}
function prop(line){const i=line.indexOf(':');if(i<0)return null;const h=line.slice(0,i).split(';');return{name:h[0].toUpperCase(),params:Object.fromEntries(h.slice(1).map(x=>{const j=x.indexOf('=');return j<0?[x.toUpperCase(),'']:[x.slice(0,j).toUpperCase(),x.slice(j+1).replace(/^"|"$/g,'')]})),value:line.slice(i+1)}}
function readDate(v,pr){
  if(!v)return{d:'',t:'',dateOnly:false};
  const valueType=pr&&pr.params.VALUE;
  const m=String(v).match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z|[+-]\d{4})?)?$/i);
  if(!m)return{d:'',t:'',dateOnly:false};
  if(valueType==='DATE'||!m[4])return{d:`${m[1]}-${m[2]}-${m[3]}`,t:'',dateOnly:true};
  const tz=pr&&pr.params.TZID,dt=dateTime(v,tz);
  if(!dt||Number.isNaN(dt.getTime()))return{d:'',t:'',dateOnly:false};
  return{d:asLocalDate(dt),t:asLocalTime(dt),dateOnly:false};
}
export function parseICS(text){
  const unfolded=String(text||'').replace(/\r?\n[ \t]/g,'');
  const lines=unfolded.split(/\r?\n/),out=[];let inside=false,props=[];
  for(const line of lines){
    if(/^BEGIN:VEVENT\s*$/i.test(line)){inside=true;props=[];continue}
    if(/^END:VEVENT\s*$/i.test(line)){
      if(!inside)continue;inside=false;
      const first=name=>props.find(p=>p.name===name)||null,all=name=>props.filter(p=>p.name===name),val=name=>{const p=first(name);return p?unescapeText(p.value):''};
      const sp=first('DTSTART'),ep=first('DTEND'),a=sp?readDate(sp.value,sp):{d:'',t:'',dateOnly:false},b=ep?readDate(ep.value,ep):{d:'',t:'',dateOnly:false};
      const place=val('LOCATION'),desc=val('DESCRIPTION');
      const item={ext_uid:val('UID'),datum:a.d,von:a.t,bis:b.t,titel:val('SUMMARY'),notiz:[place,desc].filter(Boolean).join(' | ')};
      if(b.d&&a.d&&b.d!==a.d&&!a.dateOnly)item.bis_datum=b.d;
      const status=val('STATUS');if(status)item.ics_status=status;
      const r=first('RRULE');if(r)item.rrule=r.value;
      out.push(item);continue;
    }
    if(inside){const p=prop(line);if(p)props.push(p)}
  }
  return out;
}
const normTitle=s=>String(s||'').trim().replace(/\s+/g,' ').toLocaleLowerCase();
const eventKey=e=>[e.datum||'',e.von||'',e.bis_datum||e.datum||'',e.bis||'',normTitle(e.titel)].join('|');
export function icsAbgleich(db,neu,quelle='ICS-Import'){
  const res={neu:[],aenderung:[],gleich:0,doppelt:0};
  const vorhanden=db.ereignis||[],uids=new Set(),fingerprints=new Set();
  for(const e of vorhanden){if(e.ext_uid)uids.add(String(e.ext_uid));fingerprints.add(eventKey(e))}
  const feedUids=new Set(),feedKeys=new Set(),ign=new Set(db.abo_ignoriert||[]);
  for(const n of neu){
    const uid=String(n.ext_uid||''),key=eventKey(n);
    if(ign.has(key)||(uid&&ign.has('uid:'+uid))){res.gleich++;continue}
    if((uid&&feedUids.has(uid))||feedKeys.has(key)){res.doppelt++;continue}
    if(uid)feedUids.add(uid);feedKeys.add(key);
    const exact=uid&&uidSetFind(vorhanden,uid);
    const ex=exact|| (fingerprints.has(key)?vorhanden.find(e=>eventKey(e)===key):null);
    if(!ex){res.neu.push({...n,quelle,art:'Vor Ort',status_eingabe:'offen',verschoben_auf:'',fach_id:null});uids.add(uid);fingerprints.add(key);continue}
    const diff=['datum','von','bis_datum','bis','titel'].filter(k=>(ex[k]||'')!==(n[k]||'')).map(k=>({feld:k,alt:ex[k]||'',neu:n[k]||''}));
    diff.length?res.aenderung.push({id:ex.id,diff}):res.gleich++;
  }
  return res;
}
function uidSetFind(events,uid){return events.find(e=>String(e.ext_uid||'')===uid)||null}
