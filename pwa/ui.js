const css=`
body{font:14px Calibri,Arial,sans-serif;padding:0 0 calc(52px + env(safe-area-inset-bottom)) 0!important;background:#fff}
main{max-width:none!important;padding:calc(max(env(safe-area-inset-top,0px),36px) + 12px) 10px 8px!important}
h2{font-size:1.1rem;margin:0 0 8px;color:#217346}
.scroll{overflow:auto;max-width:100%}
main table{border-collapse:collapse;width:auto;min-width:100%}
main table tr{display:table-row!important;border:0!important;border-radius:0!important;margin:0!important;padding:0!important}
main table th{display:table-cell!important;background:#d9d9d9;font-weight:600;position:sticky;top:0;border:1px solid #a6a6a6;padding:3px 6px;text-align:left;white-space:nowrap}
main table td{display:table-cell!important;border:1px solid #d0d0d0!important;padding:3px 6px!important;text-align:left!important;white-space:nowrap}
main table td::before{content:none!important}
main table tr:nth-child(even) td{background:#f7f7f7}
main table tr.abg td{background:#FFC7CE}
main form{display:flex!important;flex-wrap:wrap;gap:4px;align-items:center;background:#e2efda;border:1px solid #a9d08e;padding:6px;margin-bottom:8px}
main form::before{content:"Neuer Eintrag";width:100%;font-weight:600;color:#217346}
main form>*{grid-column:auto!important;min-height:36px}
main form input[name=titel]{flex:1 1 140px}
nav{position:fixed!important;left:0!important;right:0!important;top:auto!important;bottom:0;width:auto!important;display:flex!important;flex-direction:row!important;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;background:#f3f3f3;border-top:1px solid #a6a6a6!important;border-right:0!important;padding:0 0 env(safe-area-inset-bottom)!important;scrollbar-width:thin}
nav button{flex:none!important;min-height:44px!important;font-size:.85rem!important;white-space:nowrap;padding:6px 14px!important;border:0;border-right:1px solid #ccc;background:none;text-align:center!important}
nav button.aktiv{background:#fff;border-top:3px solid #217346;font-weight:600;color:#217346}
nav button[data-v=mehr]{display:none}
`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
const BL=[['fristen','Fristen'],['wochenaufwand','Wochenaufwand'],['kalender','Kalender'],['erledigungen','Erledigungen'],['archiv','Archiv'],['einstellungen','Einstellungen']];
const nav=document.querySelector('nav');
function markiere(v){nav.querySelectorAll('button').forEach(b=>b.classList.toggle('aktiv',b.dataset.v===v))}
function tabs(){
  const mehr=nav.querySelector('[data-v=mehr]');
  if(!mehr||nav.querySelector('[data-x]'))return;
  BL.forEach(([v,t])=>{const b=document.createElement('button');b.textContent=t;b.dataset.v=v;b.dataset.x='1';
    b.onclick=()=>{mehr.click();const g=document.querySelector('.mb[data-go="'+v+'"]');if(g)g.click();markiere(v)};
    nav.insertBefore(b,mehr)});
  nav.querySelectorAll('button:not([data-x])').forEach(b=>{if(b!==mehr)b.addEventListener('click',()=>markiere(b.dataset.v))});
  const s=document.querySelector('main h2');
  const m={Heute:'heute',Zeitraum:'zeitraum',Terminliste:'termine'};
  markiere(s&&m[s.textContent]||'heute');
}
const esc=s=>String(s||'').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
const fold=l=>{let o='';while(l.length>73){o+=l.slice(0,73)+'\r\n ';l=l.slice(73)}return o+l};
const dk=d=>d.replace(/-/g,'');
const tk=t=>t.replace(':','')+'00';
function plusTag(d){const x=new Date(d+'T12:00');x.setDate(x.getDate()+1);return x.getFullYear()+String(x.getMonth()+1).padStart(2,'0')+String(x.getDate()).padStart(2,'0')}
function ics(){
  const db=JSON.parse(localStorage.getItem('planer-db')||'{}');
  const fn=id=>((db.fach||[]).find(f=>f.id===id)||{}).name||'';
  const now=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Studienplaner//DE','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:Studienplaner'];
  for(const e of (db.ereignis||[])){
    if(!e.datum)continue;
    L.push('BEGIN:VEVENT','UID:'+(e.ext_uid||e.id+'@studienplaner'),'DTSTAMP:'+now);
    if(e.von){L.push('DTSTART:'+dk(e.datum)+'T'+tk(e.von),'DTEND:'+dk(e.datum)+'T'+tk(e.bis||e.von))}
    else L.push('DTSTART;VALUE=DATE:'+dk(e.datum),'DTEND;VALUE=DATE:'+plusTag(e.datum));
    L.push('SUMMARY:'+esc((fn(e.fach_id)?fn(e.fach_id)+': ':'')+e.titel));
    const d=[e.art,e.notiz].filter(Boolean).join(' | ');if(d)L.push('DESCRIPTION:'+esc(d));
    if(e.status_eingabe==='abgesagt')L.push('STATUS:CANCELLED');
    L.push('END:VEVENT');
  }
  L.push('END:VCALENDAR');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([L.map(fold).join('\r\n')+'\r\n'],{type:'text/calendar'}));
  a.download='studienplaner.ics';a.click();
}
function icsKnopf(){
  const ex=document.querySelector('#ex');
  if(!ex||document.querySelector('#icsx'))return;
  const b=document.createElement('button');b.id='icsx';b.type='button';b.textContent='Kalender exportieren (.ics)';b.onclick=ics;
  ex.insertAdjacentElement('afterend',b);ex.insertAdjacentText('afterend',' ');
}
new MutationObserver(()=>{tabs();icsKnopf()}).observe(document.body,{childList:true,subtree:true});
tabs();icsKnopf();
