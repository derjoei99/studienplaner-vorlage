// Zusatz: Tag-, Wochen- und Semesteransicht als Raster im Kalender.
// Rueckgaengig machen: die Zeile mit ansichten.js in index.html entfernen.
import*as C from '../core.js';
const H=48,MON=['Mo','Di','Mi','Do','Fr','Sa','So'];
const esc=s=>String(s??'').split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split('"').join('&quot;');
const min=t=>{const p=String(t).split(':');return Number(p[0])*60+(Number(p[1])||0)};
const hh=n=>String(n).padStart(2,'0')+':00';
const profile=()=>{try{return JSON.parse(localStorage.getItem('sp2-profile')||'[]')}catch(e){return[]}};
const aktiv=()=>profile().find(p=>p.id===localStorage.getItem('sp2-aktiv'))||profile()[0]||{id:'p0'};
function laden(){
  try{
    const db=JSON.parse(localStorage.getItem(aktiv().id==='p0'?'planer-db':'sp2-db-'+aktiv().id)||'null');
    if(!db)return null;
    db.ereignis=db.ereignis||[];db.erledigung=db.erledigung||[];db.fach=db.fach||[];
    db.einstellung=Object.assign({vorlauf_in_arbeit_tage:7,wochen_bis_fach_erledigt:4},db.einstellung||{});
    return db;
  }catch(e){return null}
}
function tage(txt){
  const m=[...String(txt).matchAll(/(\d{2})\.(\d{2})\.(\d{4})/g)];
  if(!m.length)return null;
  const d=x=>new Date(Number(x[3]),Number(x[2])-1,Number(x[1]));
  return{a:d(m[0]),b:m[1]?d(m[1]):d(m[0])};
}
function bahnen(l){
  l.sort((a,b)=>a.s-b.s||a.t-b.t);
  let cl=[],ce=0,ln=[];
  const fin=()=>{cl.forEach(x=>{x.n=ln.length});cl=[];ln=[];ce=0};
  for(const x of l){
    if(cl.length&&x.s>=ce)fin();
    let i=ln.findIndex(t=>t<=x.s);
    if(i<0){i=ln.length;ln.push(0)}
    ln[i]=x.t;x.l=i;cl.push(x);ce=Math.max(ce,x.t);
  }
  fin();return l;
}
function zeitleiste(tl,evs,db,einzel){
  const jetzt=new Date(),heute=C.iso(jetzt),n=tl.length;
  const fach=id=>db.fach.find(f=>f.id===id);
  const keys=tl.map(C.iso);
  const proTag=keys.map(k=>evs.filter(e=>e.datum===k));
  let h0=8,h1=18;
  const items=proTag.map(l=>bahnen(l.filter(e=>e.von).map(e=>{
    const s=min(e.von);let t=e.bis&&min(e.bis)>s?min(e.bis):s+60;t=Math.min(t,1440);
    h0=Math.min(h0,Math.floor(s/60));h1=Math.max(h1,Math.ceil(t/60));
    return{e,s,t};
  })));
  const gh=(h1-h0)*H,tpl=`grid-template-columns:44px repeat(${n},minmax(${n>1?90:0}px,1fr))`;
  const box=e=>`<input type="checkbox" data-t="${esc(e.id)}" ${e.status_eingabe==='erledigt'?'checked':''} aria-label="erledigt"> `;
  const fn=e=>{const f=fach(e.fach_id);return f?' <small>'+esc(f.kurzname||f.name)+'</small>':''};
  const blk=x=>{
    const e=x.e,f=fach(e.fach_id),st=C.anzeigeStatus(e,jetzt,db.einstellung),top=(x.s-h0*60)*H/60,hp=Math.max((x.t-x.s)*H/60,22);
    return `<div data-ag="${esc(e.id)}" class="ag-b${st==='abgesagt'?' abg':''}${st==='erledigt'?' erl':''}" style="top:${top}px;height:${hp}px;left:calc(${x.l}*100%/${x.n});width:calc(100%/${x.n} - 2px);border-left-color:${f?esc(f.farbe):'var(--acc,#217346)'}" title="${esc(e.titel)} (${esc(st)})">${einzel?box(e):''}<b>${esc(e.von)}${e.bis?'-'+esc(e.bis):''}</b> ${esc(e.titel)}${fn(e)}</div>`;
  };
  const kopf=tl.map(d=>`<div class="ag-k${C.iso(d)===heute?' h':''}">${esc(new Intl.DateTimeFormat('de-AT',{weekday:'short',day:'2-digit',month:'2-digit'}).format(d))}</div>`).join('');
  const gz=proTag.map((l,i)=>`<div class="ag-gc">${l.filter(e=>!e.von).map(e=>`<div data-ag="${esc(e.id)}" class="ag-g${e.status_eingabe==='abgesagt'?' abg':''}">${box(e)}${esc(e.titel)}${fn(e)}</div>`).join('')}</div>`).join('');
  const nm=jetzt.getHours()*60+jetzt.getMinutes();
  const cols=items.map((l,i)=>`<div class="ag-c${keys[i]===heute?' h':''}" style="height:${gh}px">${l.map(blk).join('')}${keys[i]===heute&&nm>=h0*60&&nm<=h1*60?`<div class="ag-jetzt" style="top:${(nm-h0*60)*H/60}px"></div>`:''}</div>`).join('');
  const std=[...Array(h1-h0).keys()].map(i=>`<span style="top:${i*H}px">${hh(h0+i)}</span>`).join('');
  const leer=proTag.every(l=>!l.length)?`<p>Keine Einträge ${n>1?'in dieser Woche':'an diesem Tag'}.</p>`:'';
  return `<div class="ag-w"><div class="ag-in" style="min-width:${n>1?44+n*90:0}px"><div class="ag-r" style="${tpl}"><div></div>${kopf}</div><div class="ag-r ag-gz" style="${tpl}"><div class="ag-l">ganztägig</div>${gz}</div><div class="ag-r" style="${tpl}"><div class="ag-std" style="height:${gh}px">${std}</div>${cols}</div></div></div>${leer}`;
}
function semester(a,b,evs){
  const heute=C.iso(new Date()),ka=C.iso(a),kb=C.iso(b),proTag={};
  evs.forEach(e=>{(proTag[e.datum]=proTag[e.datum]||[]).push(e)});
  let h='';
  for(let d=new Date(a.getFullYear(),a.getMonth(),1);d<=b;d=new Date(d.getFullYear(),d.getMonth()+1,1)){
    const y=d.getFullYear(),mo=d.getMonth(),n=new Date(y,mo+1,0).getDate(),off=(new Date(y,mo,1).getDay()+6)%7;
    let z=MON.map(x=>`<div class="ag-n">${x}</div>`).join('')+'<div></div>'.repeat(off),anz=0;
    for(let i=1;i<=n;i++){
      const k=C.iso(new Date(y,mo,i)),l=proTag[k]||[],inn=k>=ka&&k<=kb;
      if(inn)anz+=l.length;
      z+=`<div class="ag-t${k===heute?' h':''}${inn?'':' aus'}" title="${esc(l.map(x=>x.titel).join(', '))}">${i}${l.length&&inn?'<i></i>'.repeat(Math.min(l.length,3)):''}</div>`;
    }
    h+=`<div class="ag-m"><b>${esc(new Intl.DateTimeFormat('de-AT',{month:'long',year:'numeric'}).format(d))} (${anz})</b><div class="ag-mg">${z}</div></div>`;
  }
  return `<div class="ag-sem">${h}</div>`;
}
function warnung(a,b,db){
  if(b<a)return{t:'Das Ende liegt vor dem Beginn.',ig:false};
  const ka=C.iso(a),kb=C.iso(b),y=a.getFullYear();
  if(a.getDate()===1&&kb===C.iso(new Date(y,a.getMonth()+1,0)))return{t:'Diese Phase entspricht genau einem Monat. Die Monatsansicht zeigt dasselbe.',ig:true};
  if(a.getDay()===1&&Math.round((b-a)/864e5)===6)return{t:'Diese Phase entspricht genau einer Woche. Die Wochenansicht zeigt dasselbe.',ig:true};
  if(ka===y+'-01-01'&&kb===y+'-12-31')return{t:'Diese Phase entspricht genau einem Jahr. Die Jahresansicht zeigt dasselbe.',ig:true};
  if((db.semester||[]).some(x=>x.art==='Semester'&&x.beginn===ka&&x.ende===kb))return{t:'Diese Phase entspricht genau einem vorhandenen Semester. Die Semesteransicht zeigt dasselbe.',ig:true};
  return null;
}
function anwenden(){
  const main=document.querySelector('main');
  if(!main||main.querySelector('.ag-w,.ag-sem,.ag-warn'))return;
  const b=main.querySelector('.seg [data-cm].a'),cn=main.querySelector('.cn'),tb=cn&&cn.querySelector('b');
  if(!b||!tb||!(['tag','woche','semester'].includes(b.dataset.cm)||/^e\d+$/.test(b.dataset.cm)))return;
  const r=tage(tb.textContent),db=laden(),alt=cn.nextElementSibling;
  if(!r||!db||!alt)return;
  const evs=C.events(db),m=b.dataset.cm;
  if(m==='semester')alt.insertAdjacentHTML('beforebegin',semester(r.a,r.b,evs)+'<h2>Alle Termine im Semester</h2>');
  else if(m[0]==='e'){
    const w=warnung(r.a,r.b,db),ok=sessionStorage.getItem('ag-ok-'+tb.textContent)==='1';
    if(!main.querySelector('[data-ekill]'))cn.insertAdjacentHTML('afterend','<p><button type="button" data-ekill="'+esc(m)+'">\ud83d\uddd1 Phase l\u00f6schen</button></p>');
    const lang=(r.b-r.a)/864e5>366?'<p>Diese Phase ist l\u00e4nger als ein Jahr, die Ansicht wird lang.</p>':'';
    if(w&&!ok)alt.insertAdjacentHTML('beforebegin','<div class="ag-warn" role="alert"><span>\u26a0 '+esc(w.t)+'</span>'+(w.ig?'<button type="button" data-warnx="'+esc(tb.textContent)+'">Ignorieren und anzeigen</button>':'')+'</div>');
    else alt.insertAdjacentHTML('beforebegin',lang+semester(r.a,r.b,evs)+'<h2>Alle Termine in dieser Phase</h2>');
  }
  else{
    const tl=m==='tag'?[r.a]:[...Array(7).keys()].map(i=>new Date(r.a.getFullYear(),r.a.getMonth(),r.a.getDate()+i));
    alt.outerHTML=zeitleiste(tl,evs,db,m==='tag');
  }
}
document.head.insertAdjacentHTML('beforeend','<style>.ag-w{overflow:auto;border:1px solid var(--bd,#a6a6a6);border-radius:8px;margin:6px 0}.ag-r{display:grid}.ag-k{padding:4px;text-align:center;font-weight:600;background:var(--th,#d9d9d9);border-left:1px solid var(--bd,#a6a6a6)}.ag-k.h{background:#FFF2CC;color:#1b1b1b}.ag-gz{border-bottom:1px solid var(--bd,#a6a6a6)}.ag-l,.ag-std{font-size:.7rem;color:var(--ink,#1b1b1b);opacity:.7}.ag-l{padding:4px 2px}.ag-gc{border-left:1px solid var(--line,#ddd);padding:2px;min-height:28px}.ag-g{font-size:.8rem;padding:2px 4px;margin:1px 0;border-radius:4px;background:var(--accbg,#e2efda)}.ag-g input,.ag-b input{width:18px;height:18px;min-height:0;padding:0;vertical-align:middle}.ag-std{position:relative}.ag-std span{position:absolute;right:4px;transform:translateY(-50%)}.ag-std span:first-child{transform:none}.ag-c{position:relative;border-left:1px solid var(--line,#ddd);background-image:repeating-linear-gradient(to bottom,var(--line,#ddd) 0 1px,transparent 1px 48px)}.ag-c.h{background-color:rgba(255,192,0,.08)}.ag-b{position:absolute;overflow:hidden;font-size:.78rem;line-height:1.2;padding:2px 4px;border-radius:4px;border-left:4px solid var(--acc,#217346);background:var(--accbg,#e2efda);color:var(--ink,#1b1b1b)}.ag-b.erl{opacity:.55}.ag-b.abg,.ag-g.abg{text-decoration:line-through;background:#FFC7CE;color:#5a0000}.ag-jetzt{position:absolute;left:0;right:0;height:2px;background:#C00000;z-index:1}.ag-sem{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px;margin:6px 0}.ag-m b{display:block;color:var(--acc,#217346);margin-bottom:2px}.ag-mg{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center}.ag-n{font-size:.7rem;opacity:.7}.ag-t{font-size:.8rem;min-height:30px;border-radius:4px}.ag-t.h{background:#FFF2CC;color:#1b1b1b;border:1px solid #FFC000}.ag-t.aus{opacity:.35}.ag-warn{display:flex;flex-wrap:wrap;align-items:center;gap:8px;border:1px solid #FFC000;background:#FFF2CC;color:#1b1b1b;border-radius:10px;padding:8px 10px;margin:6px 0}.ag-warn span{flex:1 1 200px}.ag-det{border:1px solid var(--accbd,#a9d08e);background:var(--accbg,#e2efda);color:var(--ink,#1b1b1b);border-radius:10px;padding:8px 10px;margin:6px 0;line-height:1.8}.ag-b,.ag-g{cursor:pointer}.ag-t i{display:inline-block;width:5px;height:5px;border-radius:50%;background:var(--acc,#217346);margin:0 1px}</style>');
document.addEventListener('click',ev=>{
  const x=ev.target.closest('[data-warnx]');
  if(!x)return;
  sessionStorage.setItem('ag-ok-'+x.getAttribute('data-warnx'),'1');
  const w=x.closest('.ag-warn');if(w)w.remove();
  anwenden();
});
document.addEventListener('click',ev=>{
  const x=ev.target.closest('[data-ekill]');
  if(!x)return;
  const i=Number(x.getAttribute('data-ekill').slice(1)),k='sp2-eigene'+aktiv().id;
  let l=[];try{l=JSON.parse(localStorage.getItem(k)||'[]')}catch(e){}
  if(!l[i]||!confirm('Phase "'+l[i].n+'" l\u00f6schen? Die Termine bleiben erhalten.'))return;
  l.splice(i,1);localStorage.setItem(k,JSON.stringify(l));location.reload();
});
const KEY=()=>aktiv().id==='p0'?'planer-db':'sp2-db-'+aktiv().id;
function finde(db,id){
  if(id.charAt(0)==='E'){const i=db.erledigung.findIndex(y=>'E'+y.id===id);if(i>=0)return{e:db.erledigung[i],erl:true}}
  const j=db.ereignis.findIndex(y=>y.id===id);
  return j>=0?{e:db.ereignis[j],erl:false}:null;
}
document.addEventListener('click',ev=>{
  const x=ev.target.closest('[data-ag]');
  if(!x||ev.target.closest('input,button'))return;
  const db=laden(),id=x.getAttribute('data-ag'),f=db&&finde(db,id),w=x.closest('.ag-w');
  if(!f||!w)return;
  const e=C.events(db).find(y=>y.id===id)||f.e,fa=db.fach.find(a=>a.id===e.fach_id),st=C.anzeigeStatus(e,new Date(),db.einstellung),q=esc(id);
  const old=document.querySelector('.ag-det');if(old)old.remove();
  w.insertAdjacentHTML('afterend',`<div class="ag-det"><b>${esc(e.titel)}</b><br>${esc(e.datum)} ${esc(e.von)}${e.bis?'-'+esc(e.bis):''}${fa?' · '+esc(fa.name):''} · ${esc(st)}<br><button data-ed="${q}">✎ Bearbeiten</button> <button data-del="${q}">🗑 Löschen</button></div>`);
});
document.addEventListener('click',ev=>{
  const b=ev.target.closest('.ag-det [data-ed]');
  if(!b)return;
  const id=b.getAttribute('data-ed'),db=laden(),f=db&&finde(db,id);
  if(!f)return;
  if(f.erl)return;
  ev.stopPropagation();ev.preventDefault();
  const e=f.e,feld=f.erl?'erledigen_bis':'datum';
  const t=prompt('Titel',e.titel||'');if(t===null||!t.trim())return;
  const d=prompt('Datum (JJJJ-MM-TT)',e[feld]||e.datum||'');
  if(d===null||!/^\d{4}-\d{2}-\d{2}$/.test(d)||isNaN(Date.parse(d))){alert('Bitte das Datum so eingeben: 2026-12-31');return}
  const v=prompt('Beginn (HH:MM, leer = ganztägig)',e.von||'');if(v===null)return;
  const z=prompt('Ende (HH:MM, leer = offen)',e.bis||'');if(z===null)return;
  const ok=s=>s===''||/^([01]\d|2[0-3]):[0-5]\d$/.test(s),vv=v.trim(),zz=z.trim();
  if(!ok(vv)||!ok(zz)||(zz&&!vv)||(vv&&zz&&zz<=vv)){alert('Uhrzeit bitte so: 09:30 (Ende nach Beginn)');return}
  e.titel=t.trim();e[feld]=d;if(f.erl)e.datum=d;e.von=vv;e.bis=zz;
  localStorage.setItem(KEY(),JSON.stringify(db));location.reload();
},true);
const main=document.querySelector('main');
if(main){new MutationObserver(anwenden).observe(main,{childList:true});anwenden()}
