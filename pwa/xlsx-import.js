
const norm=s=>String(s??'').toLowerCase().replace(/[^a-z0-9äöüß]/g,'');
const A={
  datum:['datum','tag'],von:['von','beginn','start','uhrzeitvon'],bis:['bis','ende','uhrzeitbis'],
  titel:['termin','titel','bezeichnung'],art:['art','terminart'],status:['status','statusoverride','override','statuseingabe'],
  verschoben_auf:['verschobenauf'],notiz:['notiz','anmerkung','bemerkung'],
  name:['name','vollername','fach','lehrveranstaltung','lv','bezeichnung'],kurzname:['kurzname','kurzform','kurz'],
  ects:['ects','punkte'],typ:['lvtyp','typ'],semester:['semester','sem'],modul:['modul']
};
const col=(hdr,key)=>hdr.findIndex(h=>A[key].includes(norm(h)));
function findHeader(rows,need){
  for(let i=0;i<Math.min(rows.length,20);i++){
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
const STATUS=['erledigt','abgesagt','verschoben'];
const FARBEN=['#2F5597','#7030A0','#BF8F00','#2E75B6','#833C0B','#375623','#7B7B7B','#C55A11'];
export function mapWorkbook(sheets,listen){
  const out={fach:[],ereignis:[],hinweise:[]};
  const namen=new Map();
  for(const[sn,rows]of Object.entries(sheets)){
    const h=findHeader(rows,['name','kurzname']);
    if(!h)continue;
    for(const r of rows.slice(h.i+1)){
      const n=String(r[col(h.h,'name')]??'').trim(),k=String(r[col(h.h,'kurzname')]??'').trim();
      if(n)namen.set(n,k);
    }
    out.hinweise.push(`Namen aus Blatt ${sn}: ${namen.size}`);
  }
  const ects=new Map();
  for(const[sn,rows]of Object.entries(sheets)){
    const h=findHeader(rows,['ects']);
    const hn=h&&col(h.h,'name')>=0?col(h.h,'name'):-1;
    if(!h||hn<0)continue;
    for(const r of rows.slice(h.i+1)){
      const n=String(r[hn]??'').trim();const e=Number(String(r[col(h.h,'ects')]).replace(',','.'));
      if(n&&!Number.isNaN(e)){
        ects.set(n,{ects:e,typ:String(r[col(h.h,'typ')]??''),modul:String(r[col(h.h,'modul')]??''),semester:String(r[col(h.h,'semester')]??'')});
        if(!namen.has(n))namen.set(n,'');
      }
    }
    out.hinweise.push(`ECTS aus Blatt ${sn}`);
  }
  let i=0;
  for(const[n,k]of namen){
    const x=ects.get(n)||{};
    out.fach.push({id:'X'+(++i),name:n,kurzname:k,semester_id:'',modul:x.modul||'',ects:x.ects??0,typ:x.typ||'',pruefungsmodus:'',farbe:FARBEN[(i-1)%FARBEN.length],reihenfolge:i});
  }
  const fachId=t=>{const s=String(t).trim();const f=out.fach.find(f=>f.name===s)||out.fach.find(f=>s.startsWith(f.name)||(f.kurzname&&s.startsWith(f.kurzname+' ')));return f?f.id:null};
  for(const[sn,rows]of Object.entries(sheets)){
    const h=findHeader(rows,['datum','titel']);
    if(!h)continue;
    let n=0;
    for(const r of rows.slice(h.i+1)){
      const datum=toIso(r[col(h.h,'datum')]);
      if(!datum)continue;
      const titel=String(r[col(h.h,'titel')]??'').trim();
      const ai=col(h.h,'art'),si=col(h.h,'status'),vi=col(h.h,'verschoben_auf'),ni=col(h.h,'notiz');
      let art=ai>=0?String(r[ai]??'').trim():'';
      if(art&&listen&&!listen.art.includes(art)){out.hinweise.push(`Unbekannte Art "${art}" am ${datum}`)}
      const st=si>=0?String(r[si]??'').trim().toLowerCase():'';
      out.ereignis.push({id:'X'+datum+'-'+(++n),datum,von:toTime(r[col(h.h,'von')]),bis:toTime(r[col(h.h,'bis')]),fach_id:fachId(titel),titel,art,
        status_eingabe:STATUS.includes(st)?st:'offen',verschoben_auf:vi>=0?toIso(r[vi]):'',quelle:'manuell',notiz:ni>=0?String(r[ni]??''):'',serie_id:'',ext_uid:''});
    }
    out.hinweise.push(`Termine aus Blatt ${sn}: ${n}`);
  }
  return out;
}
export function mergeImport(db,imp){
  const res={neu:{fach:[],ereignis:[]},vorhanden:0,konflikte:[]};
  const idMap={};
  for(const f of imp.fach){
    const ex=db.fach.find(x=>x.name===f.name);
    if(ex){idMap[f.id]=ex.id;res.vorhanden++;
      if(f.kurzname&&ex.kurzname&&f.kurzname!==ex.kurzname)res.konflikte.push(`Kurzname ${ex.name}: ${ex.kurzname} / ${f.kurzname}`)}
    else{const nf={...f,id:'F'+Date.now()+f.id};idMap[f.id]=nf.id;res.neu.fach.push(nf)}
  }
  const key=e=>[e.datum,e.von,e.titel].join('|');
  const have=new Set(db.ereignis.map(key));
  for(const e of imp.ereignis){
    if(have.has(key(e))){res.vorhanden++;continue}
    res.neu.ereignis.push({...e,id:'XI'+Date.now()+e.id,fach_id:e.fach_id?idMap[e.fach_id]:null});
  }
  return res;
}
export function applyMerge(db,res){db.fach.push(...res.neu.fach);db.ereignis.push(...res.neu.ereignis)}
export async function readXlsx(file){
  const XLSX=await import('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/xlsx.mjs');
  const wb=XLSX.read(await file.arrayBuffer(),{type:'array'});
  const sheets={};
  for(const n of wb.SheetNames)sheets[n]=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:''});
  return sheets;
}
