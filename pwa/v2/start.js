(function(){
var $=function(s){return document.querySelector(s)};
var main=$('main');if(!main)return;
var ARTEN=['Bachelor','Master','Diplom','Doktorat','Projektmanagement'];
function lies(k,def){try{var v=JSON.parse(localStorage.getItem(k));return v==null?def:v}catch(e){return def}}
function profile(){return lies('sp2-profile',[])}
function prof(){var l=profile();return l.find(function(p){return p.id===localStorage.getItem('sp2-aktiv')})||l[0]||{id:'p0',name:'Profil 1',art:localStorage.getItem('sp2-art')||''}}
function key(){var p=prof();return p.id==='p0'?'planer-db':'sp2-db-'+p.id}
function dbl(){return lies(key(),null)}
function app(){return window.matchMedia&&matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}
function schritte(){
  var p=prof(),db=dbl()||{},bsp=!db.meta||db.meta.beispiel!==false&&db.meta.beispiel!==undefined?!!(db.meta&&db.meta.beispiel):false;
  bsp=!!(db.meta&&db.meta.beispiel);
  var eigene=!bsp;
  var n=function(a){return Array.isArray(a)?a.length:0};
  return [
    {id:'art',t:'Einrichtung w\u00e4hlen',ok:!!p.art},
    {id:'daten',t:'Daten laden oder leer starten',ok:eigene},
    {id:'fach',t:'Semester und F\u00e4cher anlegen',ok:eigene&&n(db.semester)>0&&n(db.fach)>0},
    {id:'termin',t:'Ersten Termin eintragen',ok:eigene&&n(db.ereignis)>0}
  ];
}
function bspAktiv(){var db=dbl();return!!(db&&db.meta&&db.meta.beispiel)}
function html(s){
  var fertig=s.filter(function(x){return x.ok}).length,h='<section id="es" class="neu" style="border:2px solid #217346;border-radius:10px;padding:10px 12px;margin:8px 0"><h2>Ersteinrichtung</h2><p><b>'+fertig+' von '+s.length+'</b> Schritten erledigt.</p>'+(bspAktiv()?'<p>Du siehst gerade Beispieldaten. Sie z\u00e4hlen nicht als erledigt, bis du eigene Daten l\u00e4dst oder leer startest.</p>':'')+'<ol style="padding-left:0;list-style:none;margin:0">';
  s.forEach(function(x){
    var a='';
    if(!x.ok){
      if(x.id==='art')a='<select id="es-art" aria-label="Einrichtung">'+ARTEN.map(function(r){return '<option>'+r+'</option>'}).join('')+'</select> <button data-es="art">Speichern</button>';
      else if(x.id==='daten')a='<button data-es="menue">Datei oder Cloud w\u00e4hlen</button> <button data-es="leer">Leer starten</button>';
      else if(x.id==='fach')a='<button data-es="fach">Zum Fortschritt</button>';
      else if(x.id==='termin')a='<button data-es="termin">Zu den Terminen</button>';
    }
    h+='<li style="margin:8px 0"><b>'+(x.ok?'\u2705':'\u2B1C')+' '+x.t+'</b>'+(a?'<div style="margin-top:4px">'+a+'</div>':'')+'</li>';
  });
  var ho=localStorage.getItem('sp2-start-home')==='1'||app();
  h+='</ol>';
  if(!ho)h+='<details><summary>Optional: auf den Startbildschirm legen</summary><p>Android (Chrome): Men\u00fc \u22EE, dann \u201EZum Startbildschirm hinzuf\u00fcgen\u201C. iPhone (Safari): Teilen-Symbol, dann \u201EZum Home-Bildschirm\u201C.</p><button data-es="home">Erledigt</button></details>';
  h+='<p><button data-es="aus">Ausblenden</button></p></section>';
  return h;
}
function zeigen(){
  if(main.querySelector('#es'))return;
  if(!window.SP||SP.seite!==0)return;
  if(localStorage.getItem('sp2-start-aus')==='1')return;
  var s=schritte();
  if(s.every(function(x){return x.ok}))return;
  main.insertAdjacentHTML('afterbegin',html(s));
}
new MutationObserver(function(){setTimeout(zeigen,0)}).observe(main,{childList:true});
document.addEventListener('click',function(ev){
  var b=ev.target.closest('[data-es]');if(!b)return;
  var w=b.getAttribute('data-es');
  if(w==='art'){
    var a=$('#es-art').value,l=profile();
    if(!l.length)l=[{id:'p0',name:'Profil 1',art:''}];
    var id=prof().id;l.forEach(function(p){if(p.id===id)p.art=a});
    localStorage.setItem('sp2-profile',JSON.stringify(l));location.reload();
  }else if(w==='menue'){var m=$('#mb');if(m)m.click()}
  else if(w==='leer'){
    var db=dbl();if(!db)return;
    if(!confirm('Beispieldaten entfernen und leer starten?'))return;
    db.meta={};['fach','semester','ereignis','erledigung','note'].forEach(function(k){db[k]=[]});
    localStorage.setItem(key(),JSON.stringify(db));location.reload();
  }else if(w==='fach'||w==='termin'){
    var S=window.SP&&SP.SEITEN;if(!S)return;
    var i=S.findIndex(function(x){return x[0]===(w==='fach'?'fortschritt':'termine')});
    if(i>=0)SP.go(i);
  }else if(w==='home'){localStorage.setItem('sp2-start-home','1');var e=$('#es');if(e)e.remove();zeigen()}
  else if(w==='aus'){localStorage.setItem('sp2-start-aus','1');var f=$('#es');if(f)f.remove()}
});
})();
