// Grundlagen fuer kommende Funktionen: Notenschnitt, Serientermine, Erinnerungen, Suche, Export nach Fach, Druck-Baukasten.
// Nur Rechenfunktionen ohne Oberflaeche. Erreichbar als window.SPG. Aendert keine Daten von selbst.
// Rueckgaengig machen: die Zeile mit grundlagen.js in index.html entfernen.
(function(g){
var L=g.localStorage;
function lies(k,d){try{var v=JSON.parse(L.getItem(k));return v==null?d:v}catch(e){return d}}
function profil(){var l=lies('sp2-profile',[]),a=L.getItem('sp2-aktiv');return l.find(function(p){return p.id===a})||l[0]||null}
function schluessel(){var p=profil();return!p||p.id==='p0'?'planer-db':'sp2-db-'+p.id}
function daten(){return lies(schluessel(),null)}
function p2(n){return String(n).padStart(2,'0')}
function iso(d){return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())}
function tag(s){return new Date(s+'T00:00:00')}
function liste(a){return Array.isArray(a)?a:[]}

// Notenschnitt: letzte Note je Fach (hoechster Versuch), gewichtet nach ECTS. Nur Noten 1 bis 5 zaehlen.
function notenschnitt(db){
  db=db||daten()||{};var fach={},summe=0,ects=0,anzahl=0;
  liste(db.fach).forEach(function(f){fach[f.id]=f});
  var letzte={};
  liste(db.note).forEach(function(n){var v=Number(n.versuch)||0;if(!letzte[n.fach_id]||v>=(Number(letzte[n.fach_id].versuch)||0))letzte[n.fach_id]=n});
  Object.keys(letzte).forEach(function(id){
    var n=Number(String(letzte[id].note).replace(',','.'));if(!(n>=1&&n<=5))return;
    var w=Number(fach[id]&&fach[id].ects)||0;anzahl++;
    if(w>0){summe+=n*w;ects+=w}
  });
  return{schnitt:ects?Math.round(summe/ects*100)/100:null,ects:ects,faecher:anzahl};
}

// Serientermine: erzeugt Kopien eines Termins im Abstand von "tage" bis "bis" (ISO), ohne Daten in "ausnahmen".
// Gibt nur die neuen Eintraege zurueck, speichern muss der Aufrufer.
function serie(vorlage,bis,tage,ausnahmen){
  tage=tage||7;ausnahmen=ausnahmen||[];var out=[],sid='R'+Date.now(),d=tag(vorlage.datum),ende=tag(bis),i=0;
  while(d<=ende&&i<200){
    var k=iso(d);
    if(ausnahmen.indexOf(k)<0)out.push(Object.assign({},vorlage,{id:'T'+Date.now()+'-'+i,datum:k,serie_id:sid,ext_uid:''}));
    d.setDate(d.getDate()+tage);i++;
  }
  return out;
}

// Erinnerungen: Termine und Erledigungen, die innerhalb der Vorlaufzeit liegen. vorlauf = {Art: Tage}, sonst standard.
function faellig(db,heute,vorlauf,standard){
  db=db||daten()||{};heute=heute||iso(new Date());vorlauf=vorlauf||{};standard=standard==null?3:standard;
  var h=tag(heute),out=[];
  function pruefe(x,datum,typ){
    if(!datum||x.status_eingabe==='erledigt'||x.status_eingabe==='abgesagt')return;
    var t=Math.round((tag(datum)-h)/864e5),v=vorlauf[x.art]!=null?vorlauf[x.art]:standard;
    if(t>=0&&t<=v)out.push({id:x.id,typ:typ,titel:x.titel||'',datum:datum,in_tagen:t,fach_id:x.fach_id||''});
  }
  liste(db.ereignis).forEach(function(e){pruefe(e,e.datum,'termin')});
  liste(db.erledigung).forEach(function(e){pruefe(e,e.erledigen_bis,'erledigung')});
  return out.sort(function(a,b){return a.in_tagen-b.in_tagen});
}

// Filter fuer Suche, Export und Druck: {text, faecher:[ids], arten:[...], von, bis}
function filtern(db,f){
  db=db||daten()||{};f=f||{};var q=String(f.text||'').trim().toLowerCase(),fn={};
  liste(db.fach).forEach(function(x){fn[x.id]=(x.name||'')+' '+(x.kurzname||'')});
  function passt(x,datum,typ){
    if(f.faecher&&f.faecher.length&&f.faecher.indexOf(x.fach_id)<0)return false;
    if(f.arten&&f.arten.length&&f.arten.indexOf(x.art)<0)return false;
    if(f.von&&(!datum||datum<f.von))return false;
    if(f.bis&&(!datum||datum>f.bis))return false;
    if(q&&[x.titel,x.notiz,x.art,fn[x.fach_id]].join(' ').toLowerCase().indexOf(q)<0)return false;
    return true;
  }
  var out=[];
  liste(db.ereignis).forEach(function(x){if(passt(x,x.datum))out.push({typ:'termin',datum:x.datum||'',eintrag:x})});
  liste(db.erledigung).forEach(function(x){if(passt(x,x.erledigen_bis))out.push({typ:'erledigung',datum:x.erledigen_bis||'',eintrag:x})});
  return out.sort(function(a,b){return String(a.datum).localeCompare(String(b.datum))});
}

// Druck-Baukasten: Liste der verfuegbaren Bausteine und gespeicherte Druckvorlagen.
var BAUSTEINE=[['kalender','Kalender'],['fristen','Fristen'],['aufgaben','Aufgaben'],['notizen','Notizen'],['fortschritt','Fortschritt'],['notenschnitt','Notenschnitt']];
var VK='sp2-druckvorlagen';
function vorlagen(){return lies(VK,[])}
function vorlageSpeichern(v){var l=vorlagen().filter(function(x){return x.id!==v.id});v.id=v.id||'D'+Date.now();l.push(v);L.setItem(VK,JSON.stringify(l));return v}

g.SPG={profil:profil,schluessel:schluessel,daten:daten,iso:iso,notenschnitt:notenschnitt,serie:serie,faellig:faellig,filtern:filtern,BAUSTEINE:BAUSTEINE,vorlagen:vorlagen,vorlageSpeichern:vorlageSpeichern};
})(typeof window!=='undefined'?window:globalThis);
