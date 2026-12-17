(function(){
var RE=/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/;
function p2(n){return String(n).padStart(2,'0')}
function gueltig(r){var a=r.split('-').map(Number),d=new Date(a[0],a[1]-1,a[2]);return d.getFullYear()===a[0]&&d.getMonth()===a[1]-1&&d.getDate()===a[2]}
function toIso(s){s=String(s||'').trim();if(/^\d{4}-\d{2}-\d{2}$/.test(s))return gueltig(s)?s:'';var m=RE.exec(s);if(!m)return'';var r=m[3]+'-'+p2(m[2])+'-'+p2(m[1]);return gueltig(r)?r:''}
function toDe(s){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s||'');return m?m[3]+'.'+m[2]+'.'+m[1]:''}
function maske(v){var d=v.replace(/\D/g,'').slice(0,8),o=d.slice(0,2);if(d.length>2)o+='.'+d.slice(2,4);if(d.length>4)o+='.'+d.slice(4);return o}
function umbauen(i){
  if(i.dataset.dd)return;
  var h=document.createElement('input');h.type='hidden';h.name=i.name;if(i.id)h.id=i.id;h.value=i.value;h.dataset.dd='1';
  var t=document.createElement('input');t.type='text';t.inputMode='numeric';t.placeholder='TT.MM.JJJJ';t.maxLength=10;t.autocomplete='off';
  t.className=i.className;t.style.cssText=i.style.cssText;t.required=i.required;t.disabled=i.disabled;
  t.setAttribute('aria-label',i.getAttribute('aria-label')||'Datum (TT.MM.JJJJ)');t.value=toDe(i.value);
  t.addEventListener('input',function(){
    var v=maske(t.value);if(v!==t.value)t.value=v;
    var iso=toIso(v);h.value=iso;
    t.setCustomValidity(v&&!iso?'Bitte Datum als TT.MM.JJJJ eingeben':'');
  });
  t.addEventListener('change',function(){h.dispatchEvent(new Event('change',{bubbles:true}))});
  i.parentNode.insertBefore(t,i);i.parentNode.replaceChild(h,i);
}
function scan(r){if(r.querySelectorAll)r.querySelectorAll('input[type=date]').forEach(umbauen)}
new MutationObserver(function(ms){ms.forEach(function(m){m.addedNodes.forEach(function(n){if(n.nodeType!==1)return;if(n.matches&&n.matches('input[type=date]'))umbauen(n);else scan(n)})})}).observe(document.body,{childList:true,subtree:true});
scan(document);
var P=window.prompt;
window.prompt=function(msg,def){
  var s=String(msg||'');
  if(s.indexOf('JJJJ-MM-TT')<0)return P.apply(window,arguments);
  var r=P.call(window,s.split('JJJJ-MM-TT').join('TT.MM.JJJJ'),toDe(def)||def||'');
  if(r===null)return r;
  return toIso(r)||r;
};
})();
