(function(){
var L=localStorage;
function key(){var p=[],a=L.getItem('sp2-aktiv');try{p=JSON.parse(L.getItem('sp2-profile')||'[]')}catch(e){}
  var pr=p.find(function(x){return x.id===a})||p[0];return!pr||pr.id==='p0'?'planer-db':'sp2-db-'+pr.id}
function db(){try{return JSON.parse(L.getItem(key())||'null')}catch(e){return null}}
function finden(id){var d=db();if(!d)return null;var l=null;
  if(String(id).charAt(0)==='E'){var x=(d.erledigung||[]).filter(function(y){return'E'+y.id===id})[0];
    if(x)l={id:id,titel:x.titel,datum:x.datum||x.erledigen_bis||'',von:x.von||'',bis:x.bis||'',fach_id:x.fach_id,art:'Planung',frist:x.erledigen_bis||'',notiz:x.notiz||''}}
  if(!l)l=(d.ereignis||[]).filter(function(e){return e.id===id})[0];
  if(!l||!l.datum)return null;
  var f=(d.fach||[]).filter(function(x){return x.id===l.fach_id})[0];return{e:l,fach:f?f.name:''}}
function dt(d){return String(d||'').replace(/-/g,'')}
function zt(t){var m=/^(\d{1,2}):(\d{2})/.exec(t||'');return m?('0'+m[1]).slice(-2)+m[2]+'00':''}
function plus1(d){var x=new Date(d+'T12:00:00');x.setDate(x.getDate()+1);var p=function(n){return String(n).padStart(2,'0')};return x.getFullYear()+p(x.getMonth()+1)+p(x.getDate())}
function esc(s){return String(s==null?'':s).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n')}
function fold(z){var o=[],e=new TextEncoder(),s=z;while(e.encode(s).length>73){var n=73;while(e.encode(s.slice(0,n)).length>73)n--;o.push(s.slice(0,n));s=' '+s.slice(n)}o.push(s);return o.join('\r\n')}
function ende(v){var h=Number(v.slice(0,2))+1;return h>23?'235900':('0'+h).slice(-2)+v.slice(2)}
function zeit(e){var von=zt(e.von),bis=zt(e.bis);
  if(e.art==='Planung'||!von){var a=e.datum,b=(e.frist&&e.frist>a)?e.frist:a;return['DTSTART;VALUE=DATE:'+dt(a),'DTEND;VALUE=DATE:'+plus1(b)]}
  return['DTSTART:'+dt(e.datum)+'T'+von,'DTEND:'+dt(e.datum)+'T'+(bis&&bis>von?bis:ende(von))]}
function text(i){var e=i.e,p=function(x){return x?String(x):''},d=e.datum.split('-').reverse().join('.');
  var s=[e.titel||'Ohne Titel',d+(e.von?', '+e.von+(e.bis?'-'+e.bis:''):'')];
  if(i.fach)s.push('Fach: '+i.fach);if(e.art&&e.art!=='Planung')s.push('Art: '+e.art);
  if(e.art==='Planung'&&e.frist)s.push('Frist: '+e.frist.split('-').reverse().join('.'));return s.join('\n')}
function ics(i){var e=i.e,n=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
  var z=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Studienplaner//DE','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+esc(e.id)+'@studienplaner','DTSTAMP:'+n].concat(zeit(e));
  z.push('SUMMARY:'+esc(e.titel||'Ohne Titel'));var b=[];if(i.fach)b.push('Fach: '+i.fach);if(e.notiz)b.push(e.notiz);
  if(b.length)z.push('DESCRIPTION:'+esc(b.join('\n')));z.push('END:VEVENT','END:VCALENDAR');return z.map(fold).join('\r\n')+'\r\n'}
function dateiname(e){return String(e.titel||'termin').toLowerCase().replace(/[^a-z0-9äöüß]+/g,'-').replace(/^-|-$/g,'').slice(0,40)+'.ics'}
function hinweis(m){var h=document.getElementById('tl-m');if(!h){h=document.createElement('div');h.id='tl-m';h.setAttribute('role','status');h.style.cssText='position:fixed;left:12px;right:12px;bottom:90px;z-index:99;padding:10px 12px;border-radius:10px;background:#222;color:#fff';document.body.appendChild(h)}
  h.textContent=m;h.hidden=false;clearTimeout(h._t);h._t=setTimeout(function(){h.hidden=true},3500)}
function laden(f,n){var a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=n;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},2000)}
async function datei(i){var e=i.e,n=dateiname(e),f=new File([ics(i)],n,{type:'text/calendar'});
  try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:e.titel||'Termin',text:text(i)});return}}catch(x){if(x&&x.name==='AbortError')return}
  laden(f,n);hinweis('Kalenderdatei gespeichert: '+n)}
async function txt(i){var t=text(i);
  try{if(navigator.share){await navigator.share({title:i.e.titel||'Termin',text:t});return}}catch(x){if(x&&x.name==='AbortError')return}
  try{await navigator.clipboard.writeText(t);hinweis('Text kopiert.')}catch(x){window.prompt('Text kopieren:',t)}}
function menue(btn,id){var alt=document.getElementById('tl-p');if(alt){var gleich=alt.dataset.id===id;alt.remove();if(gleich)return}
  var i=finden(id);if(!i){hinweis('Termin nicht gefunden.');return}
  var p=document.createElement('div');p.id='tl-p';p.dataset.id=id;p.style.cssText='display:flex;gap:6px;flex-wrap:wrap;margin:6px 0';
  p.innerHTML='<button type="button" data-a="ics">Als Kalenderdatei (.ics)</button><button type="button" data-a="txt">Als Text</button>';
  p.addEventListener('click',function(e){var a=e.target.getAttribute&&e.target.getAttribute('data-a');if(!a)return;e.stopPropagation();p.remove();(a==='ics'?datei:txt)(i)});
  btn.insertAdjacentElement('afterend',p)}
function einbauen(){var m=document.querySelector('main');if(!m)return;
  m.querySelectorAll('tr[data-eid]').forEach(function(r){if(r.querySelector('.tl-b'))return;var c=r.querySelector('[data-excel-col="titel"]')||r.cells[4];if(!c)return;
    var b=document.createElement('button');b.type='button';b.className='tl-b';b.textContent='Teilen';b.setAttribute('aria-label','Termin teilen');b.dataset.eid=r.getAttribute('data-eid');b.style.cssText='display:block;margin-top:4px;font-size:.8em;padding:2px 8px';c.appendChild(b)})}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.tl-b');if(!b)return;e.preventDefault();e.stopPropagation();menue(b,b.dataset.eid)},true);
var m=document.querySelector('main');if(m)new MutationObserver(einbauen).observe(m,{childList:true,subtree:true});
einbauen();
window.SPTeilen={ics:function(i){return ics(i)},text:function(i){return text(i)}};
})();
