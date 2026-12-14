(function(){
var K='sp2-fsort',m=document.querySelector('main');
var MOD=[['sa','Semester aufw\u00e4rts'],['sd','Semester abw\u00e4rts'],['az','A\u2013Z'],['za','Z\u2013A']];
function db(){
  try{
    var p=JSON.parse(localStorage.getItem('sp2-profile')||'[]'),a=localStorage.getItem('sp2-aktiv');
    var pr=p.find(function(x){return x.id===a})||p[0]||{id:'p0'};
    return JSON.parse(localStorage.getItem(pr.id==='p0'?'planer-db':'sp2-db-'+pr.id)||'null');
  }catch(e){return null}
}
function rang(){
  var d=db(),r={};
  ((d&&d.semester)||[]).filter(function(s){return s.art==='Semester'}).sort(function(a,b){return String(a.beginn).localeCompare(String(b.beginn))}).forEach(function(s,i){r[s.name]=i});
  return r;
}
function sortieren(tab,mod){
  var rows=[].slice.call(tab.rows).slice(1),r=rang();
  var nm=function(x){return x.cells[1].textContent.trim()};
  var sm=function(x){var n=x.cells[0].textContent.trim();return n in r?r[n]:-1};
  var cmp=function(a,b){return nm(a).localeCompare(nm(b),'de',{sensitivity:'base',numeric:true})};
  rows.sort(function(a,b){
    if(mod==='az')return cmp(a,b);
    if(mod==='za')return cmp(b,a);
    var x=sm(a),y=sm(b);
    if(x<0||y<0){if(x<0&&y<0)return cmp(a,b);return x<0?1:-1}
    var d=mod==='sd'?y-x:x-y;
    return d||cmp(a,b);
  });
  rows.forEach(function(x){x.parentNode.appendChild(x)});
}
function ziel(){
  var hs=m.querySelectorAll('h2');
  for(var i=0;i<hs.length;i++){
    if(hs[i].textContent.trim().indexOf('Alle F')!==0)continue;
    var n=hs[i].nextElementSibling;
    while(n&&!n.classList.contains('scroll'))n=n.nextElementSibling;
    var t=n&&n.querySelector('table');
    if(t&&t.rows[0]&&t.rows[0].cells[0].textContent.trim()==='Semester')return{h:hs[i],t:t};
  }
  return null;
}
function aufbauen(){
  if(m.querySelector('#fsort'))return;
  var z=ziel();if(!z)return;
  var cur=localStorage.getItem(K)||'sa';
  if(!MOD.some(function(x){return x[0]===cur}))cur='sa';
  z.h.insertAdjacentHTML('afterend','<p><label for="fsort">Sortierung </label><select id="fsort">'+MOD.map(function(x){return '<option value="'+x[0]+'"'+(x[0]===cur?' selected':'')+'>'+x[1]+'</option>'}).join('')+'</select></p>');
  sortieren(z.t,cur);
}
new MutationObserver(aufbauen).observe(m,{childList:true,subtree:true});
m.addEventListener('change',function(e){
  if(e.target.id!=='fsort')return;
  var z=ziel();if(!z)return;
  localStorage.setItem(K,e.target.value);
  sortieren(z.t,e.target.value);
});
aufbauen();
})();
