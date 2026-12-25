// Versionsnummer unten links. Bei jeder Aenderung hier und in index.html (?v=n) hochzaehlen.
// Rueckgaengig machen: die Zeile mit version.js in index.html entfernen.
(function(){
var VERSION='2.20',STAND='25.12.2026';
function zeigen(){if(document.getElementById('sp-version'))return;
  var s=document.createElement('div');s.id='sp-version';s.textContent='v'+VERSION+' \u00b7 '+STAND;s.setAttribute('aria-label','Version '+VERSION+', Stand '+STAND);
  document.body.appendChild(s)}
document.head.insertAdjacentHTML('beforeend','<style>#sp-version{position:fixed;left:6px;bottom:calc(2px + env(safe-area-inset-bottom));z-index:5;font-size:10px;line-height:1;opacity:.55;color:var(--ink,#1b1b1b);pointer-events:none;user-select:none}</style>');
if(document.body)zeigen();else document.addEventListener('DOMContentLoaded',zeigen);
window.SP_VERSION=VERSION;
})();
