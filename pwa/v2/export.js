(function(){
var ov=document.getElementById('ov');if(!ov)return;
var SKIP=['sp2-cloud-url','planer-cloud'];
function sammeln(){
  var d={};
  for(var i=0;i<localStorage.length;i++){
    var k=localStorage.key(i);
    if((k==='planer-db'||k.indexOf('sp2-')===0)&&SKIP.indexOf(k)<0){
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
function einfuegen(){
  var b=ov.querySelector('#ics');
  if(!b||ov.querySelector('#xp'))return;
  b.insertAdjacentHTML('afterend',' <button id="xp" type="button">Daten exportieren (.json)</button><p id="xpm"></p>');
}
new MutationObserver(einfuegen).observe(ov,{childList:true});
ov.addEventListener('click',function(e){if(e.target.closest('#xp'))laden()});
einfuegen();
})();
