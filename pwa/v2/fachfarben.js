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
function n(s){return String(s).replace(/\u203a/g,'').replace(/\s+/g,' ').trim().toLowerCase()}
var MAP={};Object.keys(L).forEach(function(k){MAP[n(k)]=M[L[k]]});
// Eigene Farben 1. Semester (gehen vor den Modulfarben). Kurz- und Langnamen.
var S1={'Marketing & Management':'#2F5597','Digital Marketing & Data Visualisation':'#7030A0','Markt- und Konsument*innenforschung':'#BF8F00','Markt- und Konsumentinnenforschung':'#BF8F00','Quantitative Methoden':'#2E75B6','Methoden der quantitativen Markt- und Konsument*innenforschung':'#2E75B6','Qualitative Methoden':'#833C0B','Methoden der qualitativen Markt- und Konsument*innenforschung':'#833C0B','Current Issues and Trends':'#375623','Consumer Psychology':'#7B7B7B','Consumer Psychology & Consumer Behaviour':'#7B7B7B','Neuropsychologie':'#C55A11','Social Skills 1':'#C00000','Social Skills 1: Gespr\u00e4chsf\u00fchrung und Moderation':'#C00000','Research Skills':'#008080'};
Object.keys(S1).forEach(function(k){MAP[n(k)]=S1[k]});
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
new MutationObserver(function(){setTimeout(faerben,0)}).observe(main,{childList:true,subtree:true});
faerben();
// Einmalig: Farbe der Faecher aus dem 1. Semester auch in den Daten setzen (Fachspalte in Tabellen).
try{var K='sp2-farben-s1-v1';if(!localStorage.getItem(K)){var pr=[],ak=localStorage.getItem('sp2-aktiv');try{pr=JSON.parse(localStorage.getItem('sp2-profile')||'[]')}catch(e){}var p0=pr.find(function(x){return x.id===ak})||pr[0],dk=!p0||p0.id==='p0'?'planer-db':'sp2-db-'+p0.id,db=JSON.parse(localStorage.getItem(dk)||'null');
  if(db&&Array.isArray(db.fach)){var geaendert=0,treffer=0;db.fach.forEach(function(f){var c=S1[f.name]||Object.keys(S1).filter(function(k){return n(k)===n(f.name)}).map(function(k){return S1[k]})[0];if(c)treffer++;if(c&&f.farbe!==c){f.farbe=c;geaendert++}});
    if(treffer)localStorage.setItem(K,'1');if(geaendert){localStorage.setItem(dk,JSON.stringify(db));if(window.SP&&SP.reloadFromStorage)SP.reloadFromStorage()}}}}catch(e){}
})();
