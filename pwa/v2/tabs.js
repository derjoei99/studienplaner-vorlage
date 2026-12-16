// Zusatz: eigene Tabs (Bausteine per Ziehen anordnen), Notizen als Tab, "+" in der unteren Leiste.
// Rueckgaengig machen: die Zeile mit tabs.js in index.html entfernen.
import*as C from '../core.js';
import{buildNotizDocx,DOCX_MIME}from'./notiz-docx.js';
const SP=window.SP;
const BASE=SP.SEITEN.slice();
const esc=SP.esc;
const KEY=()=>'sp2-eigene-tabs-'+SP.prof().id;
const TYPEN=[['notiz','Notizblock'],['heute','Heute'],['termine','Alle Termine'],['erledigungen','Erledigungen'],['kalender','Kalender'],['fortschritt','Fortschritt'],['fristen','Fristen']];
const PAPIER=[['liniert','Liniert'],['kariert','Kariert'],['punktiert','Punktiert'],['blanko','Blanko']];
const STAND=()=>({id:'notizen',name:'Notizen',icon:'📝',fix:true,blocks:[{id:'b0',typ:'notiz',papier:'liniert',text:''}]});
let edit='';
function lade(){
  let l=null;try{l=JSON.parse(localStorage.getItem(KEY())||'null')}catch(e){}
  if(!Array.isArray(l))l=[];
  if(!l.some(t=>t.id==='notizen'))l.unshift(STAND());
  return l;
}
const sichern=l=>localStorage.setItem(KEY(),JSON.stringify(l));
const holen=(l,id)=>l.find(t=>t.id===id);
const aktuell=()=>{const k=SP.SEITEN[SP.seite];return k&&k[0].indexOf('t_')===0?k[0].slice(2):''};
function baustein(b,t){
  if(b.typ==='notiz')return `<div class="nbl"><select data-npap="${esc(b.id)}" aria-label="Papier">${PAPIER.map(([k,n])=>`<option value="${k}"${k===b.papier?' selected':''}>${n}</option>`).join('')}</select><textarea data-ntx="${esc(b.id)}" class="${esc(b.papier)}" aria-label="Notiz" placeholder="Notizen ...">${esc(b.text)}</textarea></div>`;
  try{return SP.P[b.typ]()}catch(e){return '<p>Fehler: '+esc(e.message)+'</p>'}
}
function seitenHtml(id){
  const l=lade(),t=holen(l,id);
  if(!t)return '<p>Tab nicht gefunden.</p>';
  const ed=edit===id,lab=k=>(TYPEN.find(x=>x[0]===k)||[k,k])[1];
  const frei=TYPEN.filter(([k])=>k==='notiz'||!t.blocks.some(b=>b.typ===k));
  const kopf=`<h2>${esc(t.icon||'')} ${esc(t.name)}</h2><div class="tb"><button data-tbe="${esc(id)}" class="${ed?'a':''}">${ed?'Fertig':'Bearbeiten'}</button>${t.blocks.some(b=>b.typ==='notiz')?`<button data-texp="${esc(id)}">TXT herunterladen</button><button data-ndocx="${esc(id)}">DOCX herunterladen</button><button data-ndrive="${esc(id)}">In Google Drive speichern</button><span id="notiz-export-status" role="status" aria-live="polite"></span>`:''}${ed?`<button data-tren="${esc(id)}">Umbenennen</button>${t.fix?'':`<button data-tdel="${esc(id)}">Tab löschen</button>`}`:''}</div>`;
  const pal=ed?`<div class="tb pal"><span>Baustein hinzufügen:</span>${frei.map(([k,n])=>`<button data-badd="${k}" data-tid="${esc(id)}">+ ${n}</button>`).join('')}</div>`:'';
  const inh=t.blocks.map(b=>`<section class="blk${ed?' ed':''}" data-bid="${esc(b.id)}">${ed?`<div class="bk"><span class="bh" aria-label="Zum Verschieben ziehen" role="button">☰</span><b>${esc(lab(b.typ))}</b><button data-bdel="${esc(b.id)}" data-tid="${esc(id)}" aria-label="Baustein entfernen">✕</button></div>`:''}${baustein(b,t)}</section>`).join('');
  return kopf+pal+(inh||'<p>Noch leer. Tippe auf „Bearbeiten“ und füge Bausteine hinzu.</p>');
}
const FR=['Abgabe','Pr\u00fcfung','M\u00fcndliche Pr\u00fcfung','Pr\u00e4sentation'];
function homeHtml(){
  let db=null;
  try{db=JSON.parse(localStorage.getItem(SP.prof().id==='p0'?'planer-db':'sp2-db-'+SP.prof().id)||'null')}catch(e){}
  const jetzt=new Date(),t=C.iso(jetzt);
  let info='<p>Noch keine Daten geladen.</p>';
  if(db){
    db.ereignis=db.ereignis||[];db.erledigung=db.erledigung||[];
    const evs=C.events(db),n=C.naechster(evs,jetzt);
    const heute=evs.filter(e=>e.datum===t&&e.art!=='Planung').length;
    const offen=evs.filter(e=>e.art==='Planung'&&e.status_eingabe!=='erledigt').length;
    const fr=evs.filter(e=>FR.includes(e.art)&&!['erledigt','abgesagt'].includes(e.status_eingabe)&&e.datum>=t).slice(0,3);
    info=`<div class="hs"><div><b>${heute}</b><span>Termine heute</span></div><div><b>${offen}</b><span>offene Aufgaben</span></div></div><p>N\u00e4chster Termin: ${n?esc(n.datum)+' '+esc(n.von)+' '+esc(n.titel):'keiner'}</p>${fr.length?'<h2>N\u00e4chste Fristen</h2><ul>'+fr.map(e=>'<li>'+esc(e.datum)+': '+esc(e.titel)+'</li>').join('')+'</ul>':''}`;
  }
  const kach=SP.SEITEN.map((s,i)=>s[0]==='home'?'':`<button class="hk" data-g="${i}"><span>${s[2]||''}</span>${esc(s[1]||'Fortschritt')}</button>`).join('');
  return `<h2>\ud83c\udfe0 ${esc(new Intl.DateTimeFormat('de-AT',{dateStyle:'full'}).format(jetzt))}</h2>${info}<h2>Bereiche</h2><div class="hg">${kach}<button class="hk" data-newtab="1"><span>+</span>Neuer Tab</button></div>`;
}
const mitte=()=>{const lb=document.querySelector('#lab');document.title=(lb&&lb.textContent?lb.textContent+' \u00b7 ':'')+'Studienplaner';const d=document.querySelector('#dots'),a=d&&d.querySelector('.a');if(!a)return;const r=d.getBoundingClientRect(),q=a.getBoundingClientRect();d.scrollLeft+=(q.left+q.width/2)-(r.left+r.width/2)};
SP.vorRender=()=>{
  const l=lade();
  SP.P.home=homeHtml;
  const extra=l.map(t=>{const k='t_'+t.id;SP.P[k]=()=>seitenHtml(t.id);return[k,t.name,t.icon||'📄']});
  SP.SEITEN.splice(0,SP.SEITEN.length,['home','Home','🏠'],...BASE,...extra);
  // Andere Erweiterungen (z. B. der Timer) fügen danach noch Seiten ein; hier wäre der Index verfrüht.
  requestAnimationFrame(mitte);
};
document.head.insertAdjacentHTML('beforeend','<style>header h1{cursor:pointer}.hs{display:flex;gap:10px;margin:8px 0}.hs div{flex:1;border:1px solid var(--accbd,#a9d08e);background:var(--accbg,#e2efda);color:var(--ink,#1b1b1b);border-radius:10px;padding:8px;text-align:center}.hs b{display:block;font-size:1.6rem;color:var(--acc,#217346)}.hs span{font-size:.8rem}.hg{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px}.hk{min-height:72px;border-radius:12px;font-size:.9rem}.hk span{display:block;font-size:1.5rem}footer{gap:4px;padding:4px 8px calc(4px + env(safe-area-inset-bottom))}footer>button{width:40px;min-height:44px;padding:0}footer>button:disabled{opacity:.3}#lab{display:none}#mid{min-width:0}#dots{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none}#dots::-webkit-scrollbar{display:none}#dots::before,#dots::after{content:"";flex:none;width:45%}.ft{flex:none;width:auto;min-height:44px;min-width:44px;padding:2px 8px;border-radius:12px;font-size:1.05rem;font-weight:400;line-height:1.1}.ft span{display:block;font-size:.6rem;max-width:64px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ft.a{background:var(--accbg,#e2efda);border-color:var(--acc,#217346);color:var(--acc,#217346);font-weight:700}#tplus{font-size:1.4rem;color:var(--acc,#217346)}.tb{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0}.tb button{min-height:34px;padding:2px 12px;border-radius:17px}.tb button.a{background:var(--acc,#217346);color:var(--onacc,#fff);border-color:var(--acc,#217346)}.blk{margin:10px 0}.blk.ed{border:2px dashed var(--accbd,#a9d08e);border-radius:10px;padding:6px}.blk.drag{opacity:.55;outline:2px solid var(--acc,#217346)}.bk{display:flex;align-items:center;gap:8px;margin-bottom:4px}.bk b{flex:1}.bk button{min-height:32px;padding:0 10px}.bh{display:inline-grid;place-items:center;width:44px;height:36px;font-size:1.3rem;border:1px solid var(--bd,#bbb);border-radius:8px;touch-action:none;cursor:grab;user-select:none}.nbl{display:flex;flex-direction:column;gap:6px}.nbl select{align-self:flex-start;min-height:34px}.nbl textarea{width:100%;min-height:45vh;resize:vertical;border:1px solid var(--bd,#bbb);border-radius:8px;padding:0 10px;font:16px/28px Calibri,Roboto,Arial,sans-serif;color:var(--ink,#1b1b1b);background-color:var(--bg,#fff);background-attachment:local}.nbl textarea.liniert{background-image:repeating-linear-gradient(to bottom,transparent 0 27px,rgba(90,130,200,.45) 27px 28px)}.nbl textarea.kariert{background-image:linear-gradient(to right,rgba(90,130,200,.45) 1px,transparent 1px),repeating-linear-gradient(to bottom,transparent 0 27px,rgba(90,130,200,.45) 27px 28px);background-size:28px 100%,100% 100%}.nbl textarea.punktiert{background-image:radial-gradient(circle,rgba(90,130,200,.8) 1.3px,transparent 1.6px);background-size:28px 28px;background-position:14px 14px}</style>');
document.head.insertAdjacentHTML('beforeend','<style>#notiz-export-status{flex-basis:100%;font-size:.9rem}#notiz-export-status[data-error="true"]{color:#b00020}#notiz-export-status a{margin-left:6px}</style>');
function gisReady(){return!!(window.google&&google.accounts&&google.accounts.oauth2)}
function ladeGIS(){
  if(gisReady())return Promise.resolve();
  return new Promise((resolve,reject)=>{
    let s=[...document.scripts].find(x=>x.src==='https://accounts.google.com/gsi/client');
    if(!s){s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';document.head.appendChild(s)}
    s.addEventListener('load',()=>gisReady()?resolve():reject(new Error('Google-Anmeldung konnte nicht geladen werden.')),{once:true});
    s.addEventListener('error',()=>reject(new Error('Google-Anmeldung konnte nicht geladen werden.')),{once:true});
  });
}
if(localStorage.getItem('sync-g-id'))ladeGIS().catch(()=>{});
function driveToken(){
  const id=(localStorage.getItem('sync-g-id')||'').trim();
  if(!id)return Promise.reject(new Error('Zuerst im Menü unter Cloud-Sync eine Google-Client-ID einrichten.'));
  if(!gisReady())return Promise.reject(new Error('Google-Anmeldung ist noch nicht bereit. Bitte kurz warten und erneut tippen.'));
  return new Promise((resolve,reject)=>{
    const client=google.accounts.oauth2.initTokenClient({client_id:id,scope:'https://www.googleapis.com/auth/drive.file',callback:r=>r.error?reject(new Error(r.error_description||r.error)):resolve(r.access_token),error_callback:e=>reject(new Error(e&&e.type||'Google-Anmeldung abgebrochen'))});
    client.requestAccessToken({prompt:''});
  });
}
function filename(t){return((t.name||'Notizen').replace(/[\\/:*?"<>|]/g,'_').trim()||'Notizen')+'.docx'}
function status(text,error,link){
  const el=document.getElementById('notiz-export-status');if(!el)return;
  el.textContent=text;el.dataset.error=error?'true':'false';
  if(link){const a=document.createElement('a');a.href=link;a.target='_blank';a.rel='noopener noreferrer';a.textContent='In Drive öffnen';el.append(' ',a)}
}
function download(blob,name){const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
async function uploadDrive(blob,name,token){
  const boundary='----studienplaner-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),meta={name,mimeType:DOCX_MIME};
  const body=new Blob([`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n`,`--${boundary}\r\nContent-Type: ${DOCX_MIME}\r\n\r\n`,blob,`\r\n--${boundary}--`],{type:'multipart/related; boundary='+boundary});
  const r=await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink',{method:'POST',headers:{Authorization:'Bearer '+token},body});
  let result={};try{result=await r.json()}catch(e){}
  if(!r.ok)throw new Error(result.error&&result.error.message||'Google Drive HTTP '+r.status);
  return result;
}
async function exportDocx(id,toDrive,button){
  const t=holen(lade(),id);if(!t)return;
  button.disabled=true;status(toDrive?'Google-Drive-Anmeldung wird gestartet …':'DOCX wird erstellt …',false);
  try{
    // Tokenanfrage unmittelbar beim Tippen starten, damit der Google-OAuth-Dialog nicht blockiert wird.
    const auth=toDrive?driveToken():null;
    const blob=buildNotizDocx(t.name,t.blocks),name=filename(t);
    if(!toDrive){download(blob,name);status('DOCX heruntergeladen: '+name,false);return}
    const token=await auth,result=await uploadDrive(blob,name,token);
    status('In Google Drive gespeichert: '+(result.name||name),false,result.webViewLink||'https://drive.google.com/drive/my-drive');
  }catch(e){status('Export fehlgeschlagen: '+e.message,true)}
  finally{if(button.isConnected)button.disabled=false}
}
document.addEventListener('click',ev=>{
  const g=s=>ev.target.closest(s);let x;
  if(g('header h1')){SP.go(SP.SEITEN.findIndex(s=>s[0]==='home'));return}
  if(g('#tplus,[data-newtab]')){
    const n=prompt('Name des neuen Tabs');if(!n||!n.trim())return;
    const l=lade(),id='c'+Date.now();l.push({id,name:n.trim().slice(0,20),icon:'📝',blocks:[{id:'b'+Date.now(),typ:'notiz',papier:'liniert',text:''}]});sichern(l);edit=id;
    SP.vorRender();SP.render();const i=SP.SEITEN.findIndex(s=>s[0]==='t_'+id);if(i>=0){SP.seite=i;SP.render()}return;
  }
  if(x=g('[data-texp]')){const t=holen(lade(),x.getAttribute('data-texp'));if(t){const b=t.blocks.filter(y=>y.typ==='notiz'),s=b.map((y,i)=>b.length>1?'Notiz '+(i+1)+'\n\n'+(y.text||''):(y.text||'')).join('\n\n---\n\n'),a=document.createElement('a'),u=URL.createObjectURL(new Blob([s],{type:'text/plain;charset=utf-8'}));a.href=u;a.download=(t.name||'Notizen').replace(/[\\/:*?"<>|]/g,'_')+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}return}
  if(x=g('[data-ndocx]')){exportDocx(x.getAttribute('data-ndocx'),false,x);return}
  if(x=g('[data-ndrive]')){exportDocx(x.getAttribute('data-ndrive'),true,x);return}
  if(x=g('[data-tbe]')){const id=x.getAttribute('data-tbe');edit=edit===id?'':id;SP.render();return}
  if(x=g('[data-tren]')){const l=lade(),t=holen(l,x.getAttribute('data-tren')),n=t&&prompt('Neuer Name',t.name);if(n&&n.trim()){t.name=n.trim().slice(0,20);sichern(l);SP.render()}return}
  if(x=g('[data-tdel]')){const l=lade(),id=x.getAttribute('data-tdel'),t=holen(l,id);if(t&&confirm('Tab "'+t.name+'" mit Inhalt löschen?')){sichern(l.filter(y=>y.id!==id));edit='';SP.vorRender();SP.go(0)}return}
  if(x=g('[data-badd]')){const l=lade(),t=holen(l,x.getAttribute('data-tid'));if(t){t.blocks.push({id:'b'+Date.now(),typ:x.getAttribute('data-badd'),papier:'liniert',text:''});sichern(l);SP.render()}return}
  if(x=g('[data-bdel]')){const l=lade(),t=holen(l,x.getAttribute('data-tid')),id=x.getAttribute('data-bdel'),b=t&&t.blocks.find(y=>y.id===id);
    if(b&&(b.typ!=='notiz'||!b.text||confirm('Notizblock mit Inhalt entfernen?'))){t.blocks=t.blocks.filter(y=>y.id!==id);sichern(l);SP.render()}return}
});
document.addEventListener('change',ev=>{
  const p=ev.target.getAttribute&&ev.target.getAttribute('data-npap');if(!p)return;
  const l=lade(),t=holen(l,aktuell()),b=t&&t.blocks.find(y=>y.id===p);
  if(b){b.papier=ev.target.value;sichern(l);const ta=document.querySelector('[data-ntx="'+p+'"]');if(ta)ta.className=b.papier}
});
document.addEventListener('input',ev=>{
  const p=ev.target.getAttribute&&ev.target.getAttribute('data-ntx');if(!p)return;
  const l=lade(),t=holen(l,aktuell()),b=t&&t.blocks.find(y=>y.id===p);
  if(b){b.text=ev.target.value;sichern(l)}
});
document.addEventListener('pointerdown',ev=>{
  const h=ev.target.closest('.bh');if(!h)return;
  const b=h.closest('.blk'),host=b.parentNode;
  b.classList.add('drag');ev.preventDefault();
  const mv=e=>{
    const el=document.elementFromPoint(e.clientX,e.clientY),o=el&&el.closest('.blk');
    if(o&&o!==b&&o.parentNode===host){const r=o.getBoundingClientRect();host.insertBefore(b,e.clientY<r.top+r.height/2?o:o.nextSibling)}
  };
  const up=()=>{
    document.removeEventListener('pointermove',mv);document.removeEventListener('pointerup',up);document.removeEventListener('pointercancel',up);
    b.classList.remove('drag');
    const l=lade(),t=holen(l,aktuell());
    if(t){const ids=[...host.querySelectorAll('.blk')].map(y=>y.getAttribute('data-bid'));t.blocks.sort((p,q)=>ids.indexOf(p.id)-ids.indexOf(q.id));sichern(l)}
  };
  document.addEventListener('pointermove',mv);document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);
});
SP.render();
