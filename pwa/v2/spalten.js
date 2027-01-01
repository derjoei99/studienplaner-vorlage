// Zusatz: Spaltenbreite in allen Tabellen per Ziehen am rechten Rand der Kopfzeile verstellen (Maus und Finger).
// Breiten werden pro Tab, Tabelle und Spalte gespeichert. Doppelklick auf den Griff setzt die Spalte zurueck.
// Rueckgaengig machen: die Zeile mit spalten.js in index.html entfernen.
(function(){
var main=document.querySelector('main');if(!main)return;
var K='sp2-spalten',MIN=40;
function lies(){try{return JSON.parse(localStorage.getItem(K)||'{}')}catch(e){return{}}}
function schreib(o){localStorage.setItem(K,JSON.stringify(o))}
function seite(){var S=window.SP&&SP.SEITEN;var k=S&&S[SP.seite];return k?k[0]:'?'}
// Ueberschrift vor der Tabelle, damit z. B. "Termine" und "Aufgaben" auf derselben Seite getrennt bleiben.
function tabName(t){var e=t.closest('.scroll,.sheet-scroll,section')||t;while(e&&e!==main){var p=e.previousElementSibling;while(p){if(/^H[1-4]$/.test(p.tagName))return p.textContent.trim();var h=p.querySelector&&p.querySelector('h2,h3');if(h&&!p.classList.contains('tnav'))return h.textContent.trim();p=p.previousElementSibling}e=e.parentElement}return''}
function schluessel(th){var t=th.closest('table');return seite()+'|'+tabName(t)+'|'+th.textContent.trim()}
function zellen(th){var t=th.closest('table'),i=Array.prototype.indexOf.call(th.parentElement.children,th),out=[];t.querySelectorAll('tr').forEach(function(r){var c=r.children[i];if(c&&c.colSpan===1)out.push(c)});return out}
function setze(th,w){zellen(th).forEach(function(c){if(w){c.style.width=c.style.minWidth=c.style.maxWidth=w+'px';c.style.overflowWrap='anywhere';c.style.whiteSpace='normal'}else{c.style.width=c.style.minWidth=c.style.maxWidth=''}})}
function einbauen(){
  var o=lies();
  main.querySelectorAll('table tr:first-child > th').forEach(function(th){
    if(!th.textContent.trim())return;
    if(!th.querySelector('.sp-griff')){th.classList.add('sp-th');th.insertAdjacentHTML('beforeend','<span class="sp-griff" role="separator" aria-label="Spaltenbreite ziehen" title="Ziehen: Breite, Doppelklick: zur\u00fccksetzen"></span>')}
    var w=o[schluessel(th)];if(w&&th.dataset.spw!==String(w)){th.dataset.spw=w;setze(th,w)}
  });
}
var zug=null;
document.addEventListener('pointerdown',function(e){var g=e.target.closest&&e.target.closest('.sp-griff');if(!g)return;e.preventDefault();e.stopPropagation();var th=g.parentElement;zug={th:th,x:e.clientX,w:th.getBoundingClientRect().width};g.setPointerCapture&&g.setPointerCapture(e.pointerId);document.body.classList.add('sp-zieht')},true);
document.addEventListener('pointermove',function(e){if(!zug)return;var w=Math.max(MIN,Math.round(zug.w+e.clientX-zug.x));zug.neu=w;setze(zug.th,w)},true);
document.addEventListener('pointerup',function(){if(!zug)return;if(zug.neu){var o=lies();o[schluessel(zug.th)]=zug.neu;schreib(o);zug.th.dataset.spw=zug.neu}zug=null;document.body.classList.remove('sp-zieht')},true);
document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('.sp-griff')){e.preventDefault();e.stopPropagation()}},true);
document.addEventListener('dblclick',function(e){var g=e.target.closest&&e.target.closest('.sp-griff');if(!g)return;e.preventDefault();var th=g.parentElement,o=lies();delete o[schluessel(th)];schreib(o);delete th.dataset.spw;setze(th,0)},true);
document.head.insertAdjacentHTML('beforeend','<style>th.sp-th{position:relative}.sp-griff{position:absolute;top:0;right:-5px;width:10px;height:100%;cursor:col-resize;touch-action:none;z-index:3}.sp-griff::after{content:"";position:absolute;top:20%;bottom:20%;left:4px;width:2px;border-radius:1px;background:var(--bd,#bbb);opacity:.6}th.sp-th:hover .sp-griff::after,body.sp-zieht .sp-griff::after{opacity:1;background:var(--acc,#217346)}body.sp-zieht{cursor:col-resize;user-select:none}@media print{.sp-griff{display:none}}</style>');
new MutationObserver(function(){setTimeout(einbauen,0)}).observe(main,{childList:true,subtree:true});
einbauen();
})();
