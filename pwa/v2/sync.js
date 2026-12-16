(function(){
var ov=document.getElementById('ov');if(!ov)return;
var L=localStorage,DATEI='studienplaner.json',SKIP=['sp2-cloud-url','planer-cloud'];
var DR=location.origin+location.pathname,msg='',gT=null,gExp=0;
var eigen=function(k){return(k==='planer-db'||k.indexOf('sp2-')===0)&&SKIP.indexOf(k)<0};
function sammeln(){var d={},ks=[],i;for(i=0;i<L.length;i++)if(eigen(L.key(i)))ks.push(L.key(i));ks.sort();
  ks.forEach(function(k){var v=L.getItem(k);try{d[k]=JSON.parse(v)}catch(e){d[k]=v}});return d}
function hash(o){var s=JSON.stringify(o),h=5381,i;for(i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return String(h)}
function b64u(b){return btoa(String.fromCharCode.apply(null,new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function fehler(r,n){return new Error(n+' HTTP '+r.status)}
async function dbxLogin(){var key=L.getItem('sync-dbx-key');if(!key){msg='Bitte zuerst den Dropbox App key eintragen.';return zeigen()}
  var v=b64u(crypto.getRandomValues(new Uint8Array(32))),c=b64u(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)));
  sessionStorage.setItem('sync-dbx-v',v);
  location.href='https://www.dropbox.com/oauth2/authorize?'+new URLSearchParams({client_id:key,response_type:'code',code_challenge:c,code_challenge_method:'S256',token_access_type:'offline',redirect_uri:DR,state:'sp-dbx'})}
async function dbxRueckkehr(){var p=new URLSearchParams(location.search);if(p.get('state')!=='sp-dbx'||!p.get('code'))return;
  var v=sessionStorage.getItem('sync-dbx-v');history.replaceState(null,'',DR);
  try{var r=await fetch('https://api.dropboxapi.com/oauth2/token',{method:'POST',body:new URLSearchParams({code:p.get('code'),grant_type:'authorization_code',client_id:L.getItem('sync-dbx-key')||'',code_verifier:v||'',redirect_uri:DR})});
    var j=await r.json();if(!r.ok||!j.refresh_token)throw new Error(j.error_description||j.error||('HTTP '+r.status));
    L.setItem('sync-dbx-rt',j.refresh_token);L.setItem('sync-anbieter','dropbox');msg='Dropbox verbunden.'}
  catch(e){msg='Dropbox: '+e.message}
  alert(msg)}
async function dbxTok(){var r=await fetch('https://api.dropboxapi.com/oauth2/token',{method:'POST',body:new URLSearchParams({grant_type:'refresh_token',refresh_token:L.getItem('sync-dbx-rt')||'',client_id:L.getItem('sync-dbx-key')||''})});
  var j=await r.json();if(!r.ok)throw new Error('Dropbox-Anmeldung abgelaufen, bitte neu verbinden');return j.access_token}
var DBX={name:'Dropbox',
  async init(){this.t=await dbxTok()},
  async meta(){var r=await fetch('https://api.dropboxapi.com/2/files/get_metadata',{method:'POST',headers:{Authorization:'Bearer '+this.t,'Content-Type':'application/json'},body:JSON.stringify({path:'/'+DATEI})});
    if(r.status===409)return null;if(!r.ok)throw fehler(r,'Dropbox');return{mod:(await r.json()).rev}},
  async down(){var r=await fetch('https://content.dropboxapi.com/2/files/download',{method:'POST',headers:{Authorization:'Bearer '+this.t,'Dropbox-API-Arg':JSON.stringify({path:'/'+DATEI})}});
    if(!r.ok)throw fehler(r,'Dropbox');return r.text()},
  async up(t){var r=await fetch('https://content.dropboxapi.com/2/files/upload',{method:'POST',headers:{Authorization:'Bearer '+this.t,'Dropbox-API-Arg':JSON.stringify({path:'/'+DATEI,mode:'overwrite',mute:true}),'Content-Type':'application/octet-stream'},body:t});
    if(!r.ok)throw fehler(r,'Dropbox');return(await r.json()).rev}};
function gLoad(){return new Promise(function(res,rej){if(window.google&&google.accounts&&google.accounts.oauth2)return res();
  var s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.onload=function(){res()};s.onerror=function(){rej(new Error('Google-Skript nicht ladbar'))};document.head.appendChild(s)})}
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
function anbieter(){var a=L.getItem('sync-anbieter');return a==='google'?GD:a==='dropbox'?DBX:null}
async function hoch(P){var d=sammeln(),t=JSON.stringify({app:'studienplaner-v2',exportiert:new Date().toISOString(),daten:d});
  var mod=await P.up(t);L.setItem('sync-hash',hash(d));L.setItem('sync-rmod',String(mod));msg='Hochgeladen nach '+P.name+' ('+Object.keys(d).length+' Datens\u00e4tze).';zeigen()}
async function runter(P,m){var o;try{o=JSON.parse(await P.down())}catch(e){throw new Error('Cloud-Datei nicht lesbar')}
  var d=o&&o.app==='studienplaner-v2'&&o.daten;
  if(!d||typeof d!=='object'||!d['planer-db'])throw new Error('Cloud-Datei ist keine Sicherung dieser App');
  var ok=Object.keys(d).every(function(k){if(!eigen(k))return false;if(k==='planer-db'||k.indexOf('sp2-db-')===0)return d[k]&&Array.isArray(d[k].fach)&&Array.isArray(d[k].ereignis);return true});
  if(!ok)throw new Error('Cloud-Datei enth\u00e4lt unerwartete Daten, nichts ge\u00e4ndert');
  L.setItem('bak-sp2-vor-sync',JSON.stringify({am:new Date().toISOString(),daten:sammeln()}));
  var alt=[],i;for(i=0;i<L.length;i++)if(eigen(L.key(i)))alt.push(L.key(i));alt.forEach(function(k){L.removeItem(k)});
  Object.keys(d).forEach(function(k){L.setItem(k,typeof d[k]==='string'?d[k]:JSON.stringify(d[k]))});
  L.setItem('sync-hash',hash(sammeln()));L.setItem('sync-rmod',String(m.mod));location.reload()}
var busy=false,pause=false,gesehen=null,tick=0;
function uhr(){var n=new Date(),p=function(x){return String(x).padStart(2,'0')};return p(n.getHours())+':'+p(n.getMinutes())}
function tippt(){var a=document.activeElement;return!!a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)}
async function abgleich(auto){var P=anbieter();if(!P){if(!auto){msg='Bitte zuerst Dropbox oder Google Drive verbinden.';zeigen()}return}
  if(busy)return;busy=true;if(!auto){pause=false;msg='Gleiche ab ...';zeigen()}
  try{await P.init(auto);var m=await P.meta(),lok=hash(sammeln()),lokNeu=lok!==L.getItem('sync-hash');
    if(!m){await hoch(P);return}
    var cloudNeu=String(m.mod)!==L.getItem('sync-rmod');
    if(!lokNeu&&!cloudNeu){msg='Aktuell ('+uhr()+').';zeigen();return}
    if(lokNeu&&!cloudNeu){await hoch(P);return}
    if(!lokNeu&&cloudNeu){if(auto&&(tippt()||document.visibilityState!=='visible'))return;await runter(P,m);return}
    if(auto){pause=true;msg='Lokal und in der Cloud gibt es unterschiedliche Daten. Auto-Sync pausiert, bitte im Men\u00fc auf "Jetzt abgleichen" tippen.';zeigen();return}
    if(confirm('Lokal und in der Cloud gibt es unterschiedliche Daten. Cloud-Stand \u00fcbernehmen? Der lokale Stand wird vorher im Browser gesichert.'))await runter(P,m);
    else if(confirm('Stattdessen den lokalen Stand hochladen? Das \u00fcberschreibt die Cloud-Datei.'))await hoch(P);
    else{msg='Abgebrochen, nichts ge\u00e4ndert.';zeigen()}}
  catch(e){if(auto&&e&&e.code==='user-action-required')pause=true;
    msg=(auto?'Auto-Sync: ':'Abgleich nicht m\u00f6glich: ')+e.message+(auto&&anbieter()===GD?' (bei Google ggf. im Men\u00fc neu abgleichen)':'');zeigen()}
  finally{busy=false}}
setInterval(function(){if(!anbieter()||pause||busy)return;tick++;
  var cur=hash(sammeln());
  if(gesehen!==null&&cur!==gesehen){gesehen=cur;return}
  gesehen=cur;
  if(cur!==L.getItem('sync-hash')||tick%4===0)abgleich(true)},15000);
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible'&&anbieter()&&!pause)abgleich(true)});
if(anbieter())setTimeout(function(){abgleich(true)},1500);
function trennen(){pause=false;['sync-anbieter','sync-dbx-rt','sync-hash','sync-rmod'].forEach(function(k){L.removeItem(k)});gT=null;msg='Verbindung getrennt. Die Cloud-Datei bleibt bestehen.';zeigen()}
function zeigen(){var m=ov.querySelector('#sym');if(m)m.textContent=msg;var s=ov.querySelector('#sys');if(s){var P=anbieter();s.textContent=P?'Verbunden mit '+P.name:'Nicht verbunden'}}
var st=document.createElement('style');
st.textContent='#sy{margin:20px 0 110px}#sy h3{margin:18px 0 4px}#sy input{display:block;width:100%;box-sizing:border-box;margin:6px 0}#sy .rw{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}#sy details{margin:6px 0}#sy summary{cursor:pointer;opacity:.8}#sy code{word-break:break-all}#sy p{margin:6px 0}#sys{font-weight:600}';
document.head.appendChild(st);
function einfuegen(){if(ov.dataset.mode!=='settings'||ov.querySelector('#sy')||!ov.querySelector('#mx'))return;
  var d=document.createElement('div');d.id='sy';
  d.innerHTML='<h2>Cloud-Sync</h2><p id="sys"></p><p><small>Gleicht deine Planerdaten automatisch mit deinem eigenen Dropbox- oder Google-Drive-Konto ab. Die Datei liegt in einem App-Ordner, der nur f\u00fcr diese App sichtbar ist.</small></p>'
  +'<div class="rw"><button id="syab" type="button">Jetzt abgleichen</button><button id="syat" type="button">Trennen</button></div><p id="sym"></p>'
  +'<h3>Dropbox</h3><input id="sydk" placeholder="App key" autocomplete="off"><div class="rw"><button id="sydc" type="button">Mit Dropbox verbinden</button></div>'
  +'<details><summary>Einrichtung</summary><p><small>Redirect-URI in der Dropbox-App eintragen:<br><code id="syr"></code></small></p></details>'
  +'<h3>Google Drive</h3><input id="sygk" placeholder="Client-ID" autocomplete="off"><div class="rw"><button id="sygc" type="button">Mit Google verbinden</button></div>'
  +'<details><summary>Einrichtung</summary><p><small>Autorisierten JavaScript-Ursprung eintragen:<br><code id="syo"></code></small></p></details>';
  ov.appendChild(d);
  d.querySelector('#sydk').value=L.getItem('sync-dbx-key')||'';d.querySelector('#sygk').value=L.getItem('sync-g-id')||'';
  d.querySelector('#syr').textContent=DR;d.querySelector('#syo').textContent=location.origin;zeigen()}
function nextcloudWeg(){['cu','pw','cl'].forEach(function(i){var e=ov.querySelector('#'+i);if(e)e.remove()});
  Array.prototype.slice.call(ov.querySelectorAll('.r,p')).forEach(function(e){var t=(e.textContent||'').trim();
    if(t.indexOf('Excel aus eigener Cloud')===0||t==='Oder aus deiner eigenen Cloud (optional):')e.remove()});
  var dm=ov.querySelector('#dm'),sy=ov.querySelector('#sy');if(dm&&sy&&dm.nextElementSibling!==sy)dm.after(sy)}
new MutationObserver(function(){einfuegen();setTimeout(nextcloudWeg,50)}).observe(ov,{childList:true});
ov.addEventListener('input',function(e){var t=e.target;if(t.id==='sydk')L.setItem('sync-dbx-key',t.value.trim());else if(t.id==='sygk'){L.setItem('sync-g-id',t.value.trim());if(t.value.trim())gLoad().catch(function(){})}});
ov.addEventListener('click',function(e){var t=e.target;
  if(t.closest('#sydc'))dbxLogin();
  else if(t.closest('#sygc')){var id=(L.getItem('sync-g-id')||'').trim();if(!id){msg='Bitte zuerst die Google Client-ID eintragen.';return zeigen()}
    gLoad().then(gTok).then(function(){L.setItem('sync-anbieter','google');msg='Google Drive verbunden.';zeigen()}).catch(function(x){msg='Google: '+x.message;zeigen()})}
  else if(t.closest('#syab'))abgleich(false);
  else if(t.closest('#syat'))trennen()});
dbxRueckkehr();
if(L.getItem('sync-g-id'))gLoad().catch(function(){});
einfuegen();
})();
