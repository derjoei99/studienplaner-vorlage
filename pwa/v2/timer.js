// Zusatz: Pomodoro-Timer als eigene Seite zwischen Fristen und Notizen.
// Rueckgaengig machen: die Zeile mit timer.js in index.html entfernen.
const SP=window.SP;
const KEY='sp2-timer';
const MODI={fokus:'Fokus',kurz:'Kurze Pause',lang:'Lange Pause'};
const def=()=>({modus:'fokus',dauer:{fokus:25,kurz:5,lang:15},rest:1500,ende:0,lauf:false,runden:0,tag:'',heute:0});
function lade(){let s=null;try{s=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}const d=def(),o=Object.assign(d,s||{});o.dauer=Object.assign(def().dauer,o.dauer||{});return o}
let S=lade();
const sichern=()=>localStorage.setItem(KEY,JSON.stringify(S));
const tagKey=()=>new Date().toLocaleDateString('sv');
const rest=()=>S.lauf?Math.max(0,Math.ceil((S.ende-Date.now())/1000)):S.rest;
const mmss=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
const aufSeite=()=>{const k=SP.SEITEN[SP.seite];return !!k&&k[0]==='timer'};
function setModus(m){S.modus=m;S.rest=S.dauer[m]*60;S.lauf=false;S.ende=0}
function piep(){try{const c=new (window.AudioContext||window.webkitAudioContext)(),o=c.createOscillator(),g=c.createGain();o.frequency.value=880;g.gain.value=.2;o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+.5)}catch(e){}if(navigator.vibrate)navigator.vibrate([300,150,300])}
function fertig(){
  if(S.tag!==tagKey()){S.tag=tagKey();S.heute=0}
  if(S.modus==='fokus'){S.runden++;S.heute++;setModus(S.runden%4===0?'lang':'kurz')}else setModus('fokus');
  sichern();piep();if(aufSeite())SP.render();
}
function html(){
  if(S.tag!==tagKey()){S.tag=tagKey();S.heute=0}
  const r=rest(),g=S.dauer[S.modus]*60,p=Math.max(0,Math.min(100,Math.round((1-r/g)*100)));
  const modi=Object.keys(MODI).map(k=>`<button data-tmm="${k}" class="${k===S.modus?'a':''}">${MODI[k]}</button>`).join('');
  const felder=Object.keys(MODI).map(k=>`<label>${MODI[k]} (Min.) <input type="number" min="1" max="180" value="${S.dauer[k]}" data-tmd="${k}"></label>`).join(' ');
  return `<h2>\u23f1 Pomodoro-Timer</h2><div class="tb">${modi}</div><div class="tmz" id="tmz">${mmss(r)}</div><div class="tmw"><i id="tmb" style="width:${p}%"></i></div><div class="tb"><button data-tma="${S.lauf?'pause':'start'}" class="a">${S.lauf?'Pause':'Start'}</button><button data-tma="reset">Zur\u00fccksetzen</button><button data-tma="skip">\u00dcberspringen</button></div><p>Heute: <b>${S.heute}</b> Fokusrunden. Nach ${4-(S.runden%4)} weiteren bis zur langen Pause.</p><details class="neu"><summary>Zeiten \u00e4ndern</summary><div class="tmd">${felder}</div></details>`;
}
SP.P.timer=html;
const alt=SP.vorRender;
SP.vorRender=()=>{
  if(alt)alt();
  SP.P.timer=html;
  if(SP.SEITEN.some(s=>s[0]==='timer'))return;
  const i=SP.SEITEN.findIndex(s=>s[0]==='fristen');
  if(i>=0)SP.SEITEN.splice(i+1,0,['timer','Timer','\u23f1']);
};
document.head.insertAdjacentHTML('beforeend','<style>.tmz{font-size:4rem;font-weight:700;text-align:center;margin:12px 0;font-variant-numeric:tabular-nums}.tmw{height:14px;background:#ddd;border-radius:7px;overflow:hidden;margin:6px 0 10px}.tmw i{display:block;height:100%;background:var(--acc,#217346)}.tmd{display:flex;flex-direction:column;gap:8px;margin:8px 0}.tmd input{width:72px;min-height:34px}</style>');
document.addEventListener('click',ev=>{
  const g=s=>ev.target.closest(s);let x;
  if(x=g('[data-tmm]')){setModus(x.getAttribute('data-tmm'));sichern();SP.render();return}
  if(x=g('[data-tma]')){
    const a=x.getAttribute('data-tma');
    if(a==='start'){S.ende=Date.now()+S.rest*1000;S.lauf=true;try{if(window.Notification&&Notification.permission==='default')Notification.requestPermission()}catch(e){}}
    else if(a==='pause'){S.rest=rest();S.lauf=false}
    else if(a==='reset'){setModus(S.modus)}
    else if(a==='skip'){setModus(S.modus==='fokus'?'kurz':'fokus')}
    sichern();SP.render();return;
  }
});
document.addEventListener('change',ev=>{
  const k=ev.target.getAttribute&&ev.target.getAttribute('data-tmd');if(!k)return;
  const v=Math.max(1,Math.min(180,Number(ev.target.value)||S.dauer[k]));
  S.dauer[k]=v;if(!S.lauf&&S.modus===k)S.rest=v*60;sichern();SP.render();
});
setInterval(()=>{
  if(S.lauf&&rest()<=0){fertig();try{if(window.Notification&&Notification.permission==='granted')new Notification('Studienplaner',{body:'Timer abgelaufen'})}catch(e){}return}
  if(!aufSeite())return;
  const z=document.querySelector('#tmz'),b=document.querySelector('#tmb');if(!z)return;
  const r=rest(),g=S.dauer[S.modus]*60;z.textContent=mmss(r);if(b)b.style.width=Math.max(0,Math.min(100,Math.round((1-r/g)*100)))+'%';
},500);
SP.render();
