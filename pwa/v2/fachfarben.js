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
function n(s){return String(s).replace(/\s+/g,' ').trim().toLowerCase()}
var MAP={};Object.keys(L).forEach(function(k){MAP[n(k)]=M[L[k]]});
var SEL='td,th,li,span,b,strong,a,p,h3,h4,option,div,summary,label';
function faerben(){
  main.querySelectorAll(SEL).forEach(function(el){
    if(el.getAttribute('data-fc'))return;
    if(el.querySelector('table,div,li,td'))return;
    var c=MAP[n(el.textContent)];if(!c)return;
    el.setAttribute('data-fc','1');
    el.style.backgroundColor=c;el.style.color='#000';
    if(!/^(TD|TH)$/.test(el.tagName)){el.style.padding='1px 6px';el.style.borderRadius='6px'}
  });
}
new MutationObserver(function(){setTimeout(faerben,0)}).observe(main,{childList:true,subtree:true});
faerben();
})();
