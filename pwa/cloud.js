const K='planer-cloud';
const WORKER='https://studienplaner-daten.josef-iebed.workers.dev';
const cfg=()=>JSON.parse(localStorage.getItem(K)||'{}');
const importiert=()=>{try{const d=JSON.parse(localStorage.getItem('planer-db')||'null');return !!d&&!(d.meta&&d.meta.beispiel)}catch(e){return false}};
function einbauen(){
  const xl=document.querySelector('#xl');
  if(!xl||document.querySelector('#cloud'))return;
  const box=document.createElement('div');
  box.id='cloud';
  box.innerHTML='<h3>Excel aus der Cloud</h3><input id="cpw" type="password" placeholder="Passwort" autocomplete="off"> <button id="cgo" type="button">Excel aus der Cloud laden</button><p id="cmsg"></p>'+(importiert()?'<h3>Zurücksetzen</h3><button id="crs" type="button">Alle Daten zurücksetzen</button>':'');
  xl.insertAdjacentElement('afterend',box);
  const pw=box.querySelector('#cpw'),msg=box.querySelector('#cmsg');
  pw.value=cfg().pw||'';
  const rs=box.querySelector('#crs');
  if(rs)rs.onclick=()=>{if(confirm('Alle lokalen Daten löschen? Deine Excel-Datei in der Cloud bleibt unberührt.')){localStorage.removeItem('planer-db');localStorage.removeItem('planer-abo');location.reload()}};
  box.querySelector('#cgo').onclick=async()=>{
    const p=pw.value.trim();
    if(!p){msg.textContent='Bitte Passwort eingeben.';return}
    localStorage.setItem(K,JSON.stringify({pw:p}));
    msg.textContent='Lade ...';
    try{
      const r=await fetch(WORKER,{headers:{Authorization:'Bearer '+p},cache:'no-store'});
      if(r.status===401)throw new Error('Passwort falsch');
      if(!r.ok)throw new Error('HTTP '+r.status);
      const b=await r.blob();
      const h=new Uint8Array(await b.slice(0,2).arrayBuffer());
      if(h[0]!==0x50||h[1]!==0x4B)throw new Error('keine Excel-Datei erhalten');
      const dt=new DataTransfer();
      dt.items.add(new File([b],'planer.xlsx'));
      xl.files=dt.files;
      xl.dispatchEvent(new Event('change'));
      msg.textContent='Excel geladen.';
    }catch(e){msg.textContent='Abruf nicht möglich: '+e.message}
  };
}
new MutationObserver(einbauen).observe(document.body,{childList:true,subtree:true});
einbauen();
