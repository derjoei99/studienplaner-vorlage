// Zusatz: Notiz-Export mit Dateiname-Abfrage, Drive-Datei wird aktualisiert statt neu angelegt, Knopf "Neue Seite".
// Rueckgaengig machen: die Zeile mit notiz-export.js in index.html entfernen.
import{buildNotizDocx,DOCX_MIME}from'./notiz-docx.js';
const SP=window.SP;
const PID=()=>SP.prof().id;
const KEY=()=>'sp2-eigene-tabs-'+PID();
const IDK=id=>'sp2-drive-id-'+PID()+'-'+id;
function lade(){let l=null;try{l=JSON.parse(localStorage.getItem(KEY())||'null')}catch(e){}return Array.isArray(l)?l:[]}
const sichern=l=>localStorage.setItem(KEY(),JSON.stringify(l));
function holen(l,id){let t=l.find(x=>x.id===id);if(!t&&id==='notizen'){t={id:'notizen',name:'Notizen',icon:'📝',fix:true,blocks:[{id:'b0',typ:'notiz',papier:'liniert',text:''}]};l.unshift(t)}return t}
const bereinigt=s=>String(s||'').replace(/\.docx$/i,'').replace(/[\\/:*?"<>|]/g,'_').trim().slice(0,80);
function status(text,error,link){
  const el=document.getElementById('notiz-export-status');if(!el)return;
  el.textContent=text;el.dataset.error=error?'true':'false';
  if(link){const a=document.createElement('a');a.href=link;a.target='_blank';a.rel='noopener noreferrer';a.textContent='In Drive öffnen';el.append(' ',a)}
}
function download(blob,name){const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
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
function driveToken(){
  const id=(localStorage.getItem('sync-g-id')||'').trim();
  if(!id)return Promise.reject(new Error('Zuerst im Menü unter Cloud-Sync eine Google-Client-ID einrichten.'));
  if(!gisReady())return Promise.reject(new Error('Google-Anmeldung ist noch nicht bereit. Bitte kurz warten und erneut tippen.'));
  return new Promise((resolve,reject)=>{
    const client=google.accounts.oauth2.initTokenClient({client_id:id,scope:'https://www.googleapis.com/auth/drive.file',callback:r=>r.error?reject(new Error(r.error_description||r.error)):resolve(r.access_token),error_callback:e=>reject(new Error(e&&e.type||'Google-Anmeldung abgebrochen'))});
    client.requestAccessToken({prompt:''});
  });
}
async function senden(url,method,meta,blob,token){
  const b='----studienplaner-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  const body=new Blob(['--'+b+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(meta)+'\r\n','--'+b+'\r\nContent-Type: '+DOCX_MIME+'\r\n\r\n',blob,'\r\n--'+b+'--'],{type:'multipart/related; boundary='+b});
  const r=await fetch(url,{method,headers:{Authorization:'Bearer '+token},body});
  let j={};try{j=await r.json()}catch(e){}
  return{ok:r.ok,status:r.status,j};
}
async function uploadDrive(blob,name,token,id){
  const F='fields=id,name,webViewLink,trashed';
  if(id){
    const r=await senden('https://www.googleapis.com/upload/drive/v3/files/'+encodeURIComponent(id)+'?uploadType=multipart&'+F,'PATCH',{name},blob,token);
    if(r.ok&&!r.j.trashed)return Object.assign({neu:false},r.j);
    if(!r.ok&&r.status!==404)throw new Error(r.j.error&&r.j.error.message||'Google Drive HTTP '+r.status);
  }
  const r=await senden('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&'+F,'POST',{name,mimeType:DOCX_MIME},blob,token);
  if(!r.ok)throw new Error(r.j.error&&r.j.error.message||'Google Drive HTTP '+r.status);
  return Object.assign({neu:true},r.j);
}
async function exportieren(id,drive,btn){
  const t=holen(lade(),id);if(!t)return;
  btn.disabled=true;
  try{
    let token=null;
    if(drive){status('Google-Drive-Anmeldung wird gestartet …',false);token=await driveToken()}
    const eingabe=prompt('Dateiname (ohne .docx)',t.name||'Notizen');
    if(eingabe===null){status('Abgebrochen.',false);return}
    const titel=bereinigt(eingabe)||'Notizen',name=titel+'.docx';
    const blob=buildNotizDocx(titel,t.blocks);
    if(!drive){download(blob,name);status('DOCX heruntergeladen: '+name,false);return}
    status('Wird in Google Drive gespeichert …',false);
    const r=await uploadDrive(blob,name,token,localStorage.getItem(IDK(id)));
    localStorage.setItem(IDK(id),r.id);
    status((r.neu?'In Google Drive neu angelegt: ':'In Google Drive aktualisiert: ')+(r.name||name),false,r.webViewLink||'https://drive.google.com/drive/my-drive');
  }catch(e){status('Export fehlgeschlagen: '+e.message,true)}
  finally{if(btn.isConnected)btn.disabled=false}
}
function neueSeite(id){
  const l=lade(),t=holen(l,id);if(!t)return;
  t.blocks.push({id:'b'+Date.now(),typ:'notiz',papier:'liniert',text:''});
  sichern(l);SP.render();
  setTimeout(()=>{const a=[...document.querySelectorAll('textarea[data-ntx]')].pop();if(a){a.scrollIntoView({block:'center'});a.focus()}},50);
}
document.addEventListener('click',ev=>{
  const g=s=>ev.target.closest&&ev.target.closest(s);let x;
  if(x=g('[data-ndocx]')){ev.stopImmediatePropagation();ev.preventDefault();exportieren(x.getAttribute('data-ndocx'),false,x);return}
  if(x=g('[data-ndrive]')){ev.stopImmediatePropagation();ev.preventDefault();exportieren(x.getAttribute('data-ndrive'),true,x);return}
  if(x=g('[data-npage]')){ev.stopImmediatePropagation();ev.preventDefault();neueSeite(x.getAttribute('data-npage'))}
},true);
function knopf(){
  document.querySelectorAll('[data-ndocx]').forEach(b=>{
    const bar=b.parentNode;if(!bar||bar.querySelector('[data-npage]'))return;
    const n=document.createElement('button');n.type='button';n.setAttribute('data-npage',b.getAttribute('data-ndocx'));n.textContent='+ Neue Seite';
    const vor=bar.querySelector('[data-texp]')||b;bar.insertBefore(n,vor);
  });
}
const m=document.querySelector('main');
if(m)new MutationObserver(knopf).observe(m,{childList:true,subtree:true});
knopf();
if(localStorage.getItem('sync-g-id'))ladeGIS().catch(()=>{});
