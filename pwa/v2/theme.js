// Aussehen: Hell/Dunkel, Farbe, Intensitaet und Kontrast per Regler.
// Rueckgaengig machen: die Zeile mit theme.js in index.html entfernen.
(function(){
var K='sp2-theme',D={d:0,h:146,i:0,k:0},R=document.documentElement;
function load(){var t=Object.assign({},D);try{Object.assign(t,JSON.parse(localStorage.getItem(K)||'{}'))}catch(e){}return t}
function save(t){try{localStorage.setItem(K,JSON.stringify(t))}catch(e){}}
function rgb(h,s,l){s/=100;l/=100;var a=s*Math.min(l,1-l);function f(n){var k=(n+h/30)%12;return l-a*Math.max(-1,Math.min(k-3,9-k,1))}return[f(0),f(8),f(4)]}
function lum(c){var x=c.map(function(v){return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)});return 0.2126*x[0]+0.7152*x[1]+0.0722*x[2]}
function cr(a,b){var p=lum(a),q=lum(b);return(Math.max(p,q)+0.05)/(Math.min(p,q)+0.05)}
function cl(v){return Math.max(0,Math.min(100,v))}
function css(h,s,l){return'hsl('+Math.round(h)+' '+Math.round(s)+'% '+Math.round(l)+'%)'}
function hex(c){return'#'+c.map(function(v){return('0'+Math.round(v*255).toString(16)).slice(-2)}).join('')}
function fit(h,s,l,dir,gegen,min){var c=rgb(h,s,l);while(l>0&&l<100&&gegen.some(function(g){return cr(c,g)<min})){l+=dir;c=rgb(h,s,l)}return l}
function apply(t){
  var h=t.h,ts=t.i*0.6,bl=100-88*t.d/100,sg=bl>50?-1:1;
  var bg=rgb(h,ts,bl),m=4.5+t.k*0.075;
  var abl=cl(bl+sg*8),acb=rgb(h,ts+20,abl),barl=cl(bl+sg*4),bar=rgb(h,ts,barl);
  var thl=cl(bl+sg*12),th=rgb(h,ts,thl),evl=cl(bl+sg*2),lnl=cl(bl+sg*14);
  var dir=lum(bg)>0.179?-1:1;
  var il=fit(h,Math.min(ts,25),dir<0?10:90,dir,[bg,acb,bar,th],m);
  var al=fit(h,55,dir<0?30:70,dir,[bg,acb,bar,th],m);
  var bdl=fit(h,10,bl+sg*30,sg,[bg],3);
  var ac=rgb(h,55,al),on=cr(ac,[1,1,1])>=cr(ac,[0,0,0])?'#fff':'#000';
  var set=function(k,v){R.style.setProperty(k,v)};
  set('--bg',css(h,ts,bl));set('--ink',css(h,Math.min(ts,25),il));set('--acc',css(h,55,al));set('--onacc',on);
  set('--accbg',css(h,ts+20,abl));set('--accbd',css(h,ts+20,cl(abl+sg*10)));set('--bar',css(h,ts,barl));
  set('--th',css(h,ts,thl));set('--even',css(h,ts,evl));set('--line',css(h,ts,lnl));set('--bd',css(h,10,bdl));
  R.style.colorScheme=bl<50?'dark':'light';
  var mt=document.querySelector('meta[name=theme-color]');if(mt)mt.content=hex(bg);
  return cr(rgb(h,Math.min(ts,25),il),bg);
}
var T=load();apply(T);
var st=document.createElement('style');
st.textContent='html .bar{background:var(--line)}html .bar i{background:var(--acc)}html .donut{background:conic-gradient(var(--acc) calc(var(--p)*1%),var(--line) 0)}html .donut b{background:var(--bg)}';
document.head.appendChild(st);
function ui(){return '<div id="th"><h2>Aussehen</h2>'
 +'<label>Hell / Dunkel</label><div style="display:flex;align-items:center;gap:6px"><span aria-hidden="true">\uD83E\uDD14</span><input type="range" id="t-d" min="0" max="100" value="'+T.d+'" style="width:auto;flex:1;margin:0" aria-label="Hell oder dunkel. Links hell, rechts dunkel"><span aria-hidden="true">\uD83C\uDF19</span></div>'
 +'<label>Farbton</label><input type="range" id="t-h" min="0" max="360" value="'+T.h+'" aria-label="Farbton">'
 +'<label>Farbintensit\u00e4t</label><input type="range" id="t-i" min="0" max="100" value="'+T.i+'" aria-label="Farbintensit\u00e4t des Hintergrunds">'
 +'<label>Kontrast</label><input type="range" id="t-k" min="0" max="100" value="'+T.k+'" aria-label="Kontrast zwischen Text und Hintergrund">'
 +'<p id="t-r" aria-live="polite"></p><button id="t-x">Zur\u00fccksetzen</button></div>'}
function show(r){var p=document.getElementById('t-r');if(p)p.textContent='Text/Hintergrund: '+r.toFixed(1)+':1'+(r>=7?' (sehr gut)':r>=4.5?' (gut)':' (zu niedrig)')}
function bind(){
  var f=function(){T={d:+document.getElementById('t-d').value,h:+document.getElementById('t-h').value,i:+document.getElementById('t-i').value,k:+document.getElementById('t-k').value};save(T);show(apply(T))};
  ['t-d','t-h','t-i','t-k'].forEach(function(id){document.getElementById(id).addEventListener('input',f)});
  document.getElementById('t-x').addEventListener('click',function(){T=Object.assign({},D);save(T);['d','h','i','k'].forEach(function(k){document.getElementById('t-'+k).value=T[k]});show(apply(T))});
  show(apply(T));
}
document.addEventListener('DOMContentLoaded',function(){
  var ov=document.getElementById('ov');if(!ov)return;
  new MutationObserver(function(){var t=ov.querySelector('.tiles');if(t&&!document.getElementById('th')){t.insertAdjacentHTML('afterend',ui());bind()}}).observe(ov,{childList:true});
});
})();
