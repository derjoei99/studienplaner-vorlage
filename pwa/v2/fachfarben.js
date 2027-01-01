// Fachfarben: faerbt Fachnamen nach Modul (Farben aus dem Blatt "Studienfortschritt").
// Rueckgaengig machen: die Zeile mit fachfarben.js in index.html entfernen.
(function(){
var main=document.querySelector('main');if(!main)return;
var M={marketing:'#F8CBAD',methoden:'#BDD7EE',psych:'#D9C3E8',social:'#C6E0B4',wiss:'#FFE699'};
var L={
'Marketing & Management':'marketing','Digital Marketing & Data Visualisation':'marketing',
'Markt- und Konsument*innenforschung':'methoden','Methoden der quantitativen Markt- und Konsument*innenforschung':'methoden','Methoden der qualitativen Markt- und Konsument*innenforschung':'methoden','Current Issues and Trends':'methoden',
'Consumer Psychology & Consumer Behaviour':'psych','Neuropsychologie':'psych',
'Social Skills 1: Gesprächsführung und Moderation':'social','Research Skills':'wiss',
'Marktumfeld & Marktanalysen':'marketing','Übungen - Qualitative Markt- und Konsument*innenforschung':'methoden','Multivariate Methoden':'methoden','Methoden des Dataminings':'methoden','Grundlagen und Methoden der Sensorik':'methoden','Online Consumer Research':'methoden',
'Behavioural Economics':'psych','Rechtliche Aspekte in der Konsument*innenforschung':'psych','Praxis Insights 1: Institutskooperation':'social',
'Zielgruppen & Lebenswelten':'marketing','Emotional Branding & Customer Experience':'marketing','Customer Relationship Management':'marketing',
'Data Science':'methoden','Experimentelles Design':'methoden','Usability Testing':'methoden','Behavioural Insights':'psych',
'Social Skills 2: Leadership Skills und Konfliktmanagement':'social','Praxis Insights II: Unternehmensprojekt':'social','Forschungsseminar':'wiss','Masterarbeitsseminar':'wiss',
'Konsument*innenorientiertes Innovationsmanagement':'marketing','Multisensorisches Marketing':'marketing','Kommunikations- und Medienpsychologie':'psych','Ethische Aspekte des Marktumfeldes':'psych','Defensio der Masterarbeit':'wiss','Masterarbeit':'wiss'};
// Die LV-Art am Ende ("- VU", "- ILV") zaehlt beim Vergleich nicht.
function n(s){return String(s).replace(/\u203a/g,'').replace(/\s+/g,' ').trim().toLowerCase().replace(/ - (vu|ilv|vo|ue|se|ps)$/,'')}
// Kurznamen gehoeren zum selben Fach wie der Langname.
var A={'Marketing & Mgmt.':'Marketing & Management','Digital Marketing':'Digital Marketing & Data Visualisation','Markt- & Konsument*innenf.':'Markt- und Konsument*innenforschung','Current Issues':'Current Issues and Trends','Markt- und Konsumentinnenforschung':'Markt- und Konsument*innenforschung','Quantitative Methoden':'Methoden der quantitativen Markt- und Konsument*innenforschung','Qualitative Methoden':'Methoden der qualitativen Markt- und Konsument*innenforschung','Consumer Psychology':'Consumer Psychology & Consumer Behaviour','Social Skills 1':'Social Skills 1: Gespr\u00e4chsf\u00fchrung und Moderation'};
// Jedes Fach bekommt eine eigene Abwandlung seiner Modulfarbe (Helligkeit und leicht der Farbton).
function hsl(h){var r=parseInt(h.substr(1,2),16)/255,g=parseInt(h.substr(3,2),16)/255,b=parseInt(h.substr(5,2),16)/255,x=Math.max(r,g,b),y=Math.min(r,g,b),l=(x+y)/2,d=x-y,H=0,S=0;if(d){S=d/(1-Math.abs(2*l-1));H=x===r?((g-b)/d)%6:x===g?(b-r)/d+2:(r-g)/d+4;H*=60;if(H<0)H+=360}return[H,S,l]}
function hex(H,S,l){var c=(1-Math.abs(2*l-1))*S,X=c*(1-Math.abs((H/60)%2-1)),m=l-c/2,v=H<60?[c,X,0]:H<120?[X,c,0]:H<180?[0,c,X]:H<240?[0,X,c]:H<300?[X,0,c]:[c,0,X];return'#'+v.map(function(z){return Math.round((z+m)*255).toString(16).padStart(2,'0')}).join('').toUpperCase()}
function abwandlung(basis,i,anz){var q=hsl(basis),t=anz>1?i/(anz-1):.5,S=Math.min(1,Math.max(q[1],.45)+.15);return hex((q[0]+(t-.5)*24+360)%360,S,.38+t*.42)}
var MAP={},F={},G={};Object.keys(L).forEach(function(k){(G[L[k]]=G[L[k]]||[]).push(k)});
Object.keys(G).forEach(function(m){G[m].forEach(function(k,i){F[k]=abwandlung(M[m],i,G[m].length);MAP[n(k)]=F[k]})});
Object.keys(A).forEach(function(k){MAP[n(k)]=F[A[k]]});
var S1={};Object.keys(A).concat(['Marketing & Management','Digital Marketing & Data Visualisation','Markt- und Konsument*innenforschung','Methoden der quantitativen Markt- und Konsument*innenforschung','Methoden der qualitativen Markt- und Konsument*innenforschung','Current Issues and Trends','Consumer Psychology & Consumer Behaviour','Neuropsychologie','Social Skills 1: Gespr\u00e4chsf\u00fchrung und Moderation','Research Skills']).forEach(function(k){S1[k]=F[A[k]||k]});
Object.keys(L).forEach(function(k){S1[k]=F[k]});
// Schriftfarbe nach Helligkeit, damit es lesbar bleibt (dunkel -> weiss, hell -> schwarz).
function schrift(h){var r=parseInt(h.substr(1,2),16)/255,g=parseInt(h.substr(3,2),16)/255,b=parseInt(h.substr(5,2),16)/255,f=function(c){return c<=.03928?c/12.92:Math.pow((c+.055)/1.055,2.4)},l=.2126*f(r)+.7152*f(g)+.0722*f(b);return(1.05/(l+.05))>=((l+.05)/.05)?'#fff':'#000'}
var SEL='td,th,li,span,b,strong,a,p,h3,h4,option,div,summary,label,button.fach-open';
function faerben(){
  main.querySelectorAll(SEL).forEach(function(el){
    if(el.getAttribute('data-fc'))return;
    if(el.querySelector('table,div,li,td'))return;
    var c=MAP[n(el.textContent)];if(!c)return;
    el.setAttribute('data-fc','1');
    el.style.backgroundColor=c;el.style.color=schrift(c);
    if(!/^(TD|TH)$/.test(el.tagName)){el.style.padding='1px 6px';el.style.borderRadius='6px'}
  });
}
// Fach-Dropdowns in Dialogen liegen ausserhalb von main.
// Eintraege ohne Modul (z. B. Studiengangsleitung, COAF) und die Liste "Gehoert zu" bekommen die Farbe ihres Fachs.
function daten(){
  try{var pr=JSON.parse(localStorage.getItem('sp2-profile')||'[]'),ak=localStorage.getItem('sp2-aktiv'),p=pr.find(function(x){return x.id===ak})||pr[0];
    return JSON.parse(localStorage.getItem(!p||p.id==='p0'?'planer-db':'sp2-db-'+p.id)||'null')}catch(e){return null}
}
function optionen(){
  var offen=document.querySelectorAll('option:not([data-fc])');if(!offen.length)return;
  var db=daten()||{},fach={},eintrag={};
  (db.fach||[]).forEach(function(f){fach[f.id]=f});
  (db.ereignis||[]).concat(db.erledigung||[]).forEach(function(e){eintrag[e.id]=e.fach_id});
  offen.forEach(function(el){
    var f=fach[el.value]||fach[eintrag[el.value]||eintrag[el.value.replace(/^E/,'')]];
    var c=MAP[n(el.textContent)]||(f&&(MAP[n(f.name)]||f.farbe));if(!/^#[0-9a-f]{6}$/i.test(c||''))return;
    el.setAttribute('data-fc','1');el.style.backgroundColor=c;el.style.color=schrift(c);
  });
}
new MutationObserver(function(){setTimeout(faerben,0)}).observe(main,{childList:true,subtree:true});
new MutationObserver(function(){setTimeout(optionen,0)}).observe(document.body,{childList:true,subtree:true});
faerben();optionen();
// Einmalig: Abwandlungen der Modulfarben auch in den Daten setzen (Fachspalte in Tabellen).
try{var K='sp2-farben-modul-v2';if(!localStorage.getItem(K)){var pr=[],ak=localStorage.getItem('sp2-aktiv');try{pr=JSON.parse(localStorage.getItem('sp2-profile')||'[]')}catch(e){}var p0=pr.find(function(x){return x.id===ak})||pr[0],dk=!p0||p0.id==='p0'?'planer-db':'sp2-db-'+p0.id,db=JSON.parse(localStorage.getItem(dk)||'null');
  if(db&&Array.isArray(db.fach)){var geaendert=0,treffer=0;db.fach.forEach(function(f){var c=S1[f.name]||Object.keys(S1).filter(function(k){return n(k)===n(f.name)}).map(function(k){return S1[k]})[0];if(c)treffer++;if(c&&f.farbe!==c){f.farbe=c;geaendert++}});
    if(treffer)localStorage.setItem(K,'1');if(geaendert){localStorage.setItem(dk,JSON.stringify(db));if(window.SP&&SP.reloadFromStorage)SP.reloadFromStorage()}}}}catch(e){}
})();
