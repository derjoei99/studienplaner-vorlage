(function(){
var main=document.querySelector('main');if(!main)return;
var OPT=['','offen','in Arbeit','abgegeben','erledigt'];
var LAB={'':'automatisch','offen':'offen','in Arbeit':'in Arbeit','abgegeben':'abgegeben','erledigt':'erledigt'};
var FARBE={'erledigt':['#548235','#fff'],'in Arbeit':['#FFFF00','#000'],'offen':['#C00000','#fff'],'abgegeben':['#2E75B6','#fff']};
function lies(k,def){try{var v=JSON.parse(localStorage.getItem(k));return v==null?def:v}catch(e){return def}}
function prof(){var l=lies('sp2-profile',[]);return l.find(function(p){return p.id===localStorage.getItem('sp2-aktiv')})||l[0]||{id:'p0'}}
function key(){var p=prof();return p.id==='p0'?'planer-db':'sp2-db-'+p.id}
function chip(t){var f=FARBE[t]||['#ddd','#000'];return '<span class="chip" style="background:'+f[0]+';color:'+f[1]+'">'+t+'</span>'}
function esc(s){return String(s).split('&').join('&amp;').split('"').join('&quot;').split('<').join('&lt;')}
function umbauen(){
  var db=lies(key(),null);if(!db||!Array.isArray(db.fach))return;
  var sem=db.semester||[];
  var sn=function(id){var s=sem.find(function(x){return x.id===id});return s?s.name:'ohne Semester'};
  var fs=db.fach.slice().sort(function(a,b){return a.reihenfolge-b.reihenfolge});
  var pool={};
  fs.forEach(function(f){var k=sn(f.semester_id||'')+'|'+f.name+'|'+f.ects;(pool[k]=pool[k]||[]).push(f)});
  main.querySelectorAll('table').forEach(function(t){
    var h=Array.prototype.map.call(t.querySelectorAll('tr:first-child th'),function(x){return x.textContent.trim()}).join('|');
    if(h!=='Semester|Fach|ECTS|Status|Offen|Note'||t.querySelector('select[data-fs]'))return;
    var used={};
    Array.prototype.forEach.call(t.querySelectorAll('tr'),function(tr){
      var c=tr.cells;if(c.length<6||tr.querySelector('th'))return;
      var open=c[1].querySelector('[data-fach-open]'),f=open?fs.find(function(x){return x.id===open.getAttribute('data-fach-open')}):null;
      if(!f){var k=c[0].textContent+'|'+c[1].textContent+'|'+c[2].textContent;
        var i=used[k]||0;used[k]=i+1;f=(pool[k]||[])[i]}
      if(!f)return;
      var m=(db.fachstatus&&db.fachstatus[f.id])||'';
      var alt=c[3].innerHTML;
      c[3].innerHTML=(m?chip(m):alt)+'<br><select data-fs="'+esc(f.id)+'" aria-label="Status von '+esc(f.name)+'" style="min-height:32px">'+OPT.map(function(o){return '<option value="'+esc(o)+'"'+(o===m?' selected':'')+'>'+LAB[o]+'</option>'}).join('')+'</select>';
    });
  });
}
new MutationObserver(function(){setTimeout(umbauen,0)}).observe(main,{childList:true});
document.addEventListener('change',function(ev){
  var s=ev.target.closest&&ev.target.closest('select[data-fs]');if(!s)return;
  var db=lies(key(),null);if(!db)return;
  db.fachstatus=db.fachstatus||{};
  if(s.value)db.fachstatus[s.getAttribute('data-fs')]=s.value;else delete db.fachstatus[s.getAttribute('data-fs')];
  localStorage.setItem(key(),JSON.stringify(db));
  sessionStorage.setItem('fs-zurueck','1');
  location.reload();
});
if(sessionStorage.getItem('fs-zurueck')==='1'){
  sessionStorage.removeItem('fs-zurueck');
  var n=0,iv=setInterval(function(){
    n++;
    if(window.SP&&SP.SEITEN&&main.children.length){
      var i=SP.SEITEN.findIndex(function(x){return x[0]==='fortschritt'});
      if(i>=0)SP.go(i);
      clearInterval(iv);
    }else if(n>40)clearInterval(iv);
  },100);
}
umbauen();
})();
