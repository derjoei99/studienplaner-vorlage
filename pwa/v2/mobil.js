// Zusatz: Handy zuerst. Optimiert "Erfassen", die Kompaktansicht und die Detailansicht der Tabellen fuers Handy.
// Rueckgaengig machen: die Zeile mit mobil.js in index.html entfernen.
(function(){
var main=document.querySelector('main');
if(!main)return;
var D='body.excel-mode .scroll[data-tn][data-excel="1"]';
var css='#erf{display:flex;flex-direction:column;gap:14px;max-width:560px;font-size:16px}'
 +'#erf label{display:flex;flex-direction:column;gap:5px;font-size:.95rem;font-weight:600}'
 +'#erf input,#erf select,#erf textarea{width:100%;min-height:48px;font-size:16px;padding:10px 12px;border:1px solid var(--bd,#bbb);border-radius:12px;background:var(--bg,#fff);color:var(--ink,#1b1b1b);font-family:inherit}'
 +'#erf input[type=date]{min-width:0}'
 +'#erf textarea{min-height:96px;resize:vertical;line-height:1.4}'
 +'#erf .erf-daten{display:grid;grid-template-columns:1fr 1fr;gap:10px}'
 +'@media(max-width:339px){#erf .erf-daten{grid-template-columns:1fr}}'
 +'#erf button[type=submit]{position:sticky;bottom:calc(68px + env(safe-area-inset-bottom));z-index:2;min-height:52px;font-size:1.05rem;font-weight:700;background:var(--acc,#217346);color:var(--onacc,#fff);border-color:var(--acc,#217346);box-shadow:0 -8px 10px var(--bg,#fff)}'
 +'@media(max-width:700px){'
 +'.scroll{-webkit-overflow-scrolling:touch}'
 +'.scroll td,.scroll th{padding:8px 8px}'
 +'.scroll td input[type=checkbox]{width:28px;height:28px}'
 +'.tnav button{min-height:44px;min-width:44px}'
 +'.tnav button[data-excel]{font-size:.85rem;padding:4px 10px}'
 +'.tnav span.cl{font-size:.95rem}'
 +'.status-edit{min-height:40px;max-width:140px}'
 +'.todo-tog{min-height:36px}'
 +D+':has(td[data-excel-col=titel]) td:first-child,'+D+':has(td[data-excel-col=titel]) th:first-child{position:sticky;left:0;z-index:2;min-width:44px;width:44px;background:var(--bg,#fff)}'
 +D+':has(td[data-excel-col=titel]) td[data-excel-col=titel],'+D+':has(td[data-excel-col=titel]) th:nth-child(5){position:sticky;left:44px;z-index:1;min-width:9em;max-width:11em;white-space:normal;overflow-wrap:anywhere;background:var(--bg,#fff);box-shadow:2px 0 0 var(--line,#ddd)}'
 +D+' td[contenteditable=true],'+D+' [data-excel-value][contenteditable=true]{min-height:40px}'
 +'}';
document.head.insertAdjacentHTML('beforeend','<style>'+css+'</style>');
function anpassen(){
  var f=document.getElementById('erf');
  if(!f||f.dataset.mobil)return;
  f.dataset.mobil='1';
  var t=f.elements.titel,td=f.elements.todos,b=f.elements.beginn,fr=f.elements.frist;
  if(t){t.setAttribute('enterkeyhint','next');t.setAttribute('autocapitalize','sentences')}
  if(td){td.setAttribute('autocapitalize','sentences')}
  if(b&&fr){
    var l1=b.closest('label'),l2=fr.closest('label');
    if(l1&&l2&&l1.parentNode===f){
      var w=document.createElement('div');w.className='erf-daten';
      f.insertBefore(w,l1);w.appendChild(l1);w.appendChild(l2);
    }
  }
}
new MutationObserver(anpassen).observe(main,{childList:true,subtree:true});
anpassen();
})();
