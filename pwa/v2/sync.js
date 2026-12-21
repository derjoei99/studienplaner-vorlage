(function(){
var ov=document.getElementById('ov');if(!ov)return;
var L=localStorage,DATEI='studienplaner.json',SKIP=['sp2-cloud-url','planer-cloud'];
var msg='',gT=null,gExp=0;
function eigen(k){return(k==='planer-db'||k.indexOf('sp2-')===0)&&SKIP.indexOf(k)<0}
function sammeln(){var d={},ks=[],i;for(i=0;i<L.length;i++)if(eigen(L.key(i)))ks.push(L.key(i));ks.sort();
  ks.forEach(function(k){var v=L.getItem(k);try{d[k]=JSON.parse(v)}catch(e){d[k]=v}});return d}
function hash(o){var s=JSON.stringify(o),h=5381,i;for(i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return String(h)}
function fehler(r,n){return new Error(n+' HTTP '+r.status)}
function gLoad(){return new Promise(function(res,rej){if(window.google&&google.accounts&&google.accounts.oauth2)return res();
  var s=[...document.scripts].find(function(x){return x.src==='https://accounts.google.com/gsi/client'});
  if(!s){s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';document.head.appendChild(s)}
  s.addEventListener('load',function(){window.google&&google.accounts&&google.accounts.oauth2?res():rej(new Error('Google-Skript nicht ladbar'))},{once:true});
  s.addEventListener('error',function(){rej(new Error('Google-Skript nicht ladbar'))},{once:true})})}
function gTok(leise){return new Promise(function(res,rej){if(gT&&Date.now()<gExp)return res(gT);
  if(leise){var e=new Error('Google-Zugriff muss erneut freigegeben werden. Tippe auf „Jetzt abgleichen“, um fortzufahren.');e.code='user-action-required';return rej(e)}
  var c=google.accounts.oauth2.initTokenClient({client_id:L.getItem('sync-g-id')||'',scope:'https://www.googleapis.com/auth/drive.appdata',
    callback:function(t){if(t.error)return rej(new Error(t.error));gT=t.access_token;gExp=Date.now()+(t.expires_in-60)*1000;res(gT)},
    error_callback:function(e){rej(new Error((e&&e.type)||'abgebrochen'))}});
  c.requestAccessToken()})}
var GD={name:'Google Drive',id:null,
  async init(leise){await gLoad();this.t=await gTok(leise)},
  h(){return{Authorization:'Bearer '+this.t}},
  async meta(){this.id=null;var r=await fetch('https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&fields=files(id,modifiedTime)&q='+encodeURIComponent("name='"+DATEI+"' and trashed=false"),{headers:this.h()});
    if(!r.ok)throw fehler(r,'Google Drive');var f=(await r.json()).files[0];if(!f)return null;this.id=f.id;return{mod:f.modifiedTime}},
  async down(){var r=await fetch('https://www.googleapis.com/drive/v3/files/'+this.id+'?alt=media',{headers:this.h()});if(!r.ok)throw fehler(r,'Google Drive');return r.text()},
  async up(t){var r;
    if(this.id)r=await fetch('https://www.googleapis.com/upload/drive/v3/files/'+this.id+'?uploadType=media&fields=id,modifiedTime',{method:'PATCH',headers:Object.assign({'Content-Type':'application/json'},this.h()),body:t});
    else{var b='spgrenze',body='--'+b+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify({name:DATEI,parents:['appDataFolder']})+'\r\n--'+b+'\r\nContent-Type: application/json\r\n\r\n'+t+'\r\n--'+b+'--';
      r=await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,modifiedTime',{method:'POST',headers:Object.assign({'Content-Type':'multipart/related; boundary='+b},this.h()),body:body})}
    if(!r.ok)throw fehler(r,'Google Drive');var j=await r.json();this.id=j.id;return j.modifiedTime}};
function anbieter(){if(L.getItem('fb-sync-managed')==='1')return null;return L.getItem('sync-anbieter')==='google'?GD:null}
async function hoch(P){var d=sammeln(),t=JSON.stringify({app:'studienplaner-v2',exportiert:new Date().toISOString(),daten:d});
  var mod=await P.up(t);L.setItem('sync-hash',hash(d));L.setItem('sync-rmod',String(mod));msg='Hochgeladen nach '+P.name+' ('+Object.keys(d).length+' Datensätze).';zeigen()}
async function runter(P,m){var o;try{o=JSON.parse(await P.down())}catch(e){throw new Error('Cloud-Datei nicht lesbar')}
  var d=o&&o.app==='studienplaner-v2'&&o.daten;
  if(!d||typeof d!=='object'||!d['planer-db'])throw new Error('Cloud-Datei ist keine Sicherung dieser App');
  var ok=Object.keys(d).every(function(k){if(!eigen(k))return false;if(k==='planer-db'||k.indexOf('sp2-db-')===0)return d[k]&&Array.isArray(d[k].fach)&&Array.isArray(d[k].ereignis);return true});
  if(!ok)throw new Error('Cloud-Datei enthält unerwartete Daten, nichts geändert');
  L.setItem('bak-sp2-vor-sync',JSON.stringify({am:new Date().toISOString(),daten:sammeln()}));
  var alt=[],i;for(i=0;i<L.length;i++)if(eigen(L.key(i)))alt.push(L.key(i));alt.forEach(function(k){L.removeItem(k)});
  Object.keys(d).forEach(function(k){L.setItem(k,typeof d[k]==='string'?d[k]:JSON.stringify(d[k]))});
  L.setItem('sync-hash',hash(sammeln()));L.setItem('sync-rmod',String(m.mod));location.reload()}
var busy=false,pause=false,gesehen=null,tick=0;
function uhr(){var n=new Date(),p=function(x){return String(x).padStart(2,'0')};return p(n.getHours())+':'+p(n.getMinutes())}
function tippt(){var a=document.activeElement;return!!a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)}
async function abgleich(auto){var P=anbieter();if(!P){if(!auto){msg=L.getItem('fb-sync-managed')==='1'?'Firebase ist ausgewählt; die ältere Google-Drive-Synchronisierung ist pausiert.':'Bitte zuerst Google Drive verbinden.';zeigen()}return}
  if(busy)return;busy=true;if(!auto){pause=false;msg='Gleiche ab ...';zeigen()}
  try{await P.init(auto);var m=await P.meta(),lok=hash(sammeln()),lokNeu=lok!==L.getItem('sync-hash');
    if(!m){await hoch(P);return}
    var cloudNeu=String(m.mod)!==L.getItem('sync-rmod');
    if(!lokNeu&&!cloudNeu){msg='Aktuell ('+uhr()+').';zeigen();return}
    if(lokNeu&&!cloudNeu){await hoch(P);return}
    if(!lokNeu&&cloudNeu){if(auto&&(tippt()||document.visibilityState!=='visible'))return;await runter(P,m);return}
    if(auto){pause=true;msg='Lokal und in der Cloud gibt es unterschiedliche Daten. Auto-Sync pausiert, bitte im Menü auf „Jetzt abgleichen“ tippen.';zeigen();return}
    if(confirm('Lokal und in der Cloud gibt es unterschiedliche Daten. Cloud-Stand übernehmen? Der lokale Stand wird vorher im Browser gesichert.'))await runter(P,m);
    else if(confirm('Stattdessen den lokalen Stand hochladen? Das überschreibt die Cloud-Datei.'))await hoch(P);
    else{msg='Abgebrochen, nichts geändert.';zeigen()}}
  catch(e){if(auto&&e&&e.code==='user-action-required')pause=true;
    msg=(auto?'Auto-Sync: ':'Abgleich nicht möglich: ')+e.message+(auto&&anbieter()===GD?' (bei Google ggf. im Menü neu abgleichen)':'');zeigen()}
  finally{busy=false}}
setInterval(function(){if(!anbieter()||pause||busy)return;tick++;
  var cur=hash(sammeln());
  if(gesehen!==null&&cur!==gesehen){gesehen=cur;return}
  gesehen=cur;
  if(cur!==L.getItem('sync-hash')||tick%4===0)abgleich(true)},15000);
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible'&&anbieter()&&!pause)abgleich(true)});
if(anbieter())setTimeout(function(){abgleich(true)},1500);
function trennen(){pause=false;['sync-anbieter','sync-hash','sync-rmod'].forEach(function(k){L.removeItem(k)});gT=null;msg='Verbindung getrennt. Die Cloud-Datei bleibt bestehen.';zeigen()}
function zeigen(){var m=ov.querySelector('#sym');if(m)m.textContent=msg;var s=ov.querySelector('#sys');if(s){var P=anbieter();s.textContent=P?'Verbunden mit '+P.name:L.getItem('fb-sync-managed')==='1'?'Firebase ausgewählt; ältere Google-Drive-Synchronisierung pausiert.':'Nicht verbunden'}}
var st=document.createElement('style');
st.textContent='#sy{margin:20px 0 110px}#sy h3{margin:18px 0 4px}#sy input{display:block;width:100%;box-sizing:border-box;margin:6px 0}#sy .rw{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}#sy details{margin:6px 0}#sy summary{cursor:pointer;opacity:.8}#sy code{word-break:break-all}#sy p{margin:6px 0}#sys{font-weight:600}';
document.head.appendChild(st);
function einfuegen(){if(ov.dataset.mode!=='settings'||ov.querySelector('#sy')||!ov.querySelector('#mx'))return;
  var d=document.createElement('div');d.id='sy';
  d.innerHTML='<h2>Google-Drive-Sync (ältere Funktion)</h2><p id="sys"></p><p><small>Optionale frühere Synchronisierung über Google Drive. Nach ausdrücklicher Auswahl von Firebase wird dieser automatische Sync pausiert. Die Google-Client-ID bleibt zusätzlich für den separaten Notizexport nach Drive verfügbar.</small></p>'
  +'<div class="rw"><button id="syab" type="button">Jetzt abgleichen</button><button id="syat" type="button">Trennen</button></div><p id="sym"></p>'
  +'<h3>Google Drive</h3><input id="sygk" placeholder="Client-ID" autocomplete="off"><div class="rw"><button id="sygc" type="button">Mit Google verbinden</button></div>'
  +'<details><summary>Einrichtung</summary><p><small>Autorisierten JavaScript-Ursprung eintragen:<br><code id="syo"></code></small></p></details>';
  ov.appendChild(d);
  d.querySelector('#sygk').value=L.getItem('sync-g-id')||'';
  d.querySelector('#syo').textContent=location.origin;zeigen()}
new MutationObserver(function(){einfuegen()}).observe(ov,{childList:true});
ov.addEventListener('input',function(e){var t=e.target;if(t.id==='sygk'){L.setItem('sync-g-id',t.value.trim());if(t.value.trim())gLoad().catch(function(){})}});
ov.addEventListener('click',function(e){var t=e.target;
  if(t.closest('#sygc')){if(L.getItem('fb-sync-managed')==='1'){msg='Firebase ist ausgewählt; Google-Drive-Sync ist pausiert. Der separate Notizexport nach Drive bleibt verfügbar.';return zeigen()}var id=(L.getItem('sync-g-id')||'').trim();if(!id){msg='Bitte zuerst die Google Client-ID eintragen.';return zeigen()}
    gLoad().then(function(){return gTok(false)}).then(function(){L.setItem('sync-anbieter','google');msg='Google Drive verbunden.';zeigen()}).catch(function(x){msg='Google: '+x.message;zeigen()})}
  else if(t.closest('#syab'))abgleich(false);
  else if(t.closest('#syat'))trennen()});
if(L.getItem('sync-g-id'))gLoad().catch(function(){});
einfuegen();
})();
