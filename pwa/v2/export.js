(function(){
var ov=document.getElementById('ov');if(!ov)return;
var SKIP=['sp2-cloud-url','planer-cloud'];
var eigen=function(k){return(k==='planer-db'||k.indexOf('sp2-')===0)&&SKIP.indexOf(k)<0};
function sammeln(){
  var d={};
  for(var i=0;i<localStorage.length;i++){
    var k=localStorage.key(i);
    if(eigen(k)){
      var v=localStorage.getItem(k);
      try{d[k]=JSON.parse(v)}catch(e){d[k]=v}
    }
  }
  return d;
}
function laden(){
  var n=new Date(),p=function(x){return String(x).padStart(2,'0')};
  var tag=n.getFullYear()+'-'+p(n.getMonth()+1)+'-'+p(n.getDate());
  var o={app:'studienplaner-v2',exportiert:n.toISOString(),daten:sammeln()};
  var a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(o,null,1)],{type:'application/json'}));
  a.download='studienplaner-export-'+tag+'.json';
  document.body.appendChild(a);a.click();a.remove();
  var m=document.getElementById('xpm');
  if(m)m.textContent='Export gespeichert: '+Object.keys(o.daten).length+' Datens\u00e4tze. Cloud-Adresse und Passwort sind nicht enthalten.';
}
function importieren(f){
  var r=new FileReader();
  r.onload=function(){
    var o;
    try{o=JSON.parse(r.result)}catch(e){alert('Die Datei ist nicht lesbar.');return}
    var d=o&&o.app==='studienplaner-v2'&&o.daten;
    if(!d||typeof d!=='object'||!d['planer-db']){alert('Das ist keine Export-Datei dieser App.');return}
    var keys=Object.keys(d);
    var ok=keys.every(function(k){
      if(!eigen(k))return false;
      if(k==='planer-db'||k.indexOf('sp2-db-')===0)return d[k]&&Array.isArray(d[k].fach)&&Array.isArray(d[k].ereignis);
      return true;
    });
    if(!ok){alert('Die Datei enth\u00e4lt unerwartete oder unvollst\u00e4ndige Daten. Es wurde nichts ge\u00e4ndert.');return}
    var tag=String(o.exportiert||'').slice(0,10)||'unbekannt';
    if(!confirm('Alle Daten dieser App durch die Datei ersetzen ('+keys.length+' Datens\u00e4tze, exportiert am '+tag+')? Die bisherigen Daten werden vorher als Sicherung im Browser abgelegt.'))return;
    try{
      localStorage.setItem('bak-sp2-vor-import',JSON.stringify({am:new Date().toISOString(),daten:sammeln()}));
      var alt=[];
      for(var i=0;i<localStorage.length;i++){if(eigen(localStorage.key(i)))alt.push(localStorage.key(i))}
      alt.forEach(function(k){localStorage.removeItem(k)});
      keys.forEach(function(k){localStorage.setItem(k,typeof d[k]==='string'?d[k]:JSON.stringify(d[k]))});
    }catch(e){alert('Speichern nicht m\u00f6glich: '+e.message);return}
    location.reload();
  };
  r.readAsText(f);
}
function einfuegen(){
  var b=ov.querySelector('#ics');
  if(!b||ov.querySelector('#xp'))return;
  b.insertAdjacentHTML('afterend',' <button id="xp" type="button">Daten exportieren (.json)</button> <button id="xpi" type="button">Daten importieren (.json)</button><input id="xi" type="file" accept=".json,application/json" hidden><p id="xpm"></p>');
}
new MutationObserver(einfuegen).observe(ov,{childList:true});
ov.addEventListener('click',function(e){
  if(e.target.closest('#xp'))laden();
  else if(e.target.closest('#xpi')){var i=document.getElementById('xi');if(i)i.click()}
});
ov.addEventListener('change',function(e){
  if(e.target.id==='xi'&&e.target.files[0]){importieren(e.target.files[0]);e.target.value=''}
});
einfuegen();
})();
